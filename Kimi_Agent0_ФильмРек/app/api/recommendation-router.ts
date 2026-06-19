import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { createRouter, authedQuery, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { ratings, movies, movieGenres } from "@db/schema";
import { eq, desc, sql, inArray, ne } from "drizzle-orm";

type RuntimeRecommender = {
  modelType: "switching_hybrid_svd";
  globalMean: number;
  minRatingsForSvd: number;
  userBias: Record<string, number>;
  itemBias: Record<string, number>;
  userFactors: Record<string, number[]>;
  itemFactors: Record<string, number[]>;
  moviePopularity: Record<string, number>;
  metrics?: Record<string, number>;
  trainedAt?: string;
};

type MovieRecommendation = typeof movies.$inferSelect & {
  reason: string;
  recommendationSource: "svd" | "content_sql" | "popular";
  predictedScore?: number;
};

let cachedModel: RuntimeRecommender | null | undefined;

function findRuntimeModelPath() {
  const candidates = [
    path.resolve(process.cwd(), "models", "movie_recommender.json"),
    path.resolve(process.cwd(), "app", "models", "movie_recommender.json"),
  ];
  return candidates.find((candidate) => existsSync(candidate));
}

function loadRuntimeModel() {
  if (cachedModel !== undefined) {
    return cachedModel;
  }

  const modelPath = findRuntimeModelPath();
  if (!modelPath) {
    cachedModel = null;
    return cachedModel;
  }

  try {
    cachedModel = JSON.parse(readFileSync(modelPath, "utf-8")) as RuntimeRecommender;
  } catch (error) {
    console.warn("Failed to load recommender model:", error);
    cachedModel = null;
  }

  return cachedModel;
}

function dot(left: number[], right: number[]) {
  return left.reduce((sum, value, index) => sum + value * (right[index] ?? 0), 0);
}

function predictSvdScore(model: RuntimeRecommender, userId: number, movieId: number) {
  const userKey = String(userId);
  const movieKey = String(movieId);
  const userFactors = model.userFactors[userKey];
  const itemFactors = model.itemFactors[movieKey];

  if (!userFactors || !itemFactors) {
    return null;
  }

  const score =
    model.globalMean +
    (model.userBias[userKey] ?? 0) +
    (model.itemBias[movieKey] ?? 0) +
    dot(userFactors, itemFactors);

  return Math.max(0.5, Math.min(10, score));
}

function orderMoviesByIds<T extends { id: number }>(movieRows: T[], orderedIds: number[]) {
  const movieMap = new Map(movieRows.map((movie) => [movie.id, movie]));
  return orderedIds.flatMap((id) => {
    const movie = movieMap.get(id);
    return movie ? [movie] : [];
  });
}

export const recommendationRouter = createRouter({
  forUser: authedQuery
    .input(z.object({ limit: z.number().min(1).max(30).default(10) }).optional())
    .query(async ({ ctx, input }) => {
      const limit = input?.limit ?? 10;
      const db = getDb();
      const userId = ctx.user.id;

      const userRatings = await db
        .select()
        .from(ratings)
        .where(eq(ratings.userId, userId));

      const ratedMovieIds = userRatings.map((rating) => rating.movieId);
      const ratedMovieIdSet = new Set(ratedMovieIds);
      const model = loadRuntimeModel();

      // Switching hybrid step 1: warm users get SVD predictions.
      if (model && userRatings.length >= model.minRatingsForSvd && model.userFactors[String(userId)]) {
        const svdCandidates = Object.keys(model.itemFactors)
          .map(Number)
          .filter((movieId) => !ratedMovieIdSet.has(movieId))
          .map((movieId) => ({
            movieId,
            predictedScore: predictSvdScore(model, userId, movieId) ?? 0,
            popularity: model.moviePopularity[String(movieId)] ?? 0,
          }))
          .sort((left, right) => {
            const scoreDiff = right.predictedScore - left.predictedScore;
            return scoreDiff !== 0 ? scoreDiff : right.popularity - left.popularity;
          })
          .slice(0, limit * 3);

        const candidateIds = svdCandidates.map((candidate) => candidate.movieId);
        if (candidateIds.length > 0) {
          const movieRows = await db.select().from(movies).where(inArray(movies.id, candidateIds));
          const ordered = orderMoviesByIds(movieRows, candidateIds);
          const scoreMap = new Map(svdCandidates.map((candidate) => [candidate.movieId, candidate.predictedScore]));

          if (ordered.length > 0) {
            return ordered.slice(0, limit).map((movie) => ({
              ...movie,
              reason: "SVD-модель предсказала высокий персональный рейтинг.",
              recommendationSource: "svd" as const,
              predictedScore: Number((scoreMap.get(movie.id) ?? 0).toFixed(2)),
            })) satisfies MovieRecommendation[];
          }
        }
      }

      // Switching hybrid step 2: cold-start/content fallback through SQL genres.
      const likedMovieIds = userRatings
        .filter((rating) => rating.score >= 7)
        .map((rating) => rating.movieId);

      if (likedMovieIds.length > 0) {
        const likedGenres = await db
          .select()
          .from(movieGenres)
          .where(inArray(movieGenres.movieId, likedMovieIds));

        const genreIds = [...new Set(likedGenres.map((genre) => genre.genreId))];

        if (genreIds.length > 0) {
          const similarMovies = await db
            .select({ movieId: movieGenres.movieId, count: sql<number>`COUNT(*)`.as("genre_count") })
            .from(movieGenres)
            .where(inArray(movieGenres.genreId, genreIds))
            .groupBy(movieGenres.movieId)
            .orderBy(desc(sql`COUNT(*)`))
            .limit(limit * 3);

          const candidateIds = similarMovies
            .map((movie) => movie.movieId)
            .filter((movieId) => !ratedMovieIdSet.has(movieId))
            .slice(0, limit * 2);

          if (candidateIds.length > 0) {
            const movieRows = await db.select().from(movies).where(inArray(movies.id, candidateIds));
            const ordered = orderMoviesByIds(movieRows, candidateIds);

            if (ordered.length > 0) {
              return ordered.slice(0, limit).map((movie) => ({
                ...movie,
                reason: "Похоже на жанры фильмов, которые вы высоко оценили.",
                recommendationSource: "content_sql" as const,
              })) satisfies MovieRecommendation[];
            }
          }
        }
      }

      // Switching hybrid step 3: popular movies reserve.
      let popularQuery = db.select().from(movies);
      if (ratedMovieIds.length > 0) {
        popularQuery = popularQuery.where(sql`${movies.id} NOT IN (${sql.join(ratedMovieIds, sql`, `)})`) as any;
      }

      const popular = await popularQuery.orderBy(desc(movies.rating)).limit(limit);
      return popular.map((movie) => ({
        ...movie,
        reason: "Популярный фильм, выбран как резервная рекомендация.",
        recommendationSource: "popular" as const,
      })) satisfies MovieRecommendation[];
    }),

  becauseYouLiked: authedQuery
    .input(z.object({ movieId: z.number(), limit: z.number().min(1).max(10).default(6) }))
    .query(async ({ input }) => {
      const db = getDb();
      const { movieId, limit } = input;

      const movieGenreRows = await db
        .select()
        .from(movieGenres)
        .where(eq(movieGenres.movieId, movieId));

      const genreIds = movieGenreRows.map((genre) => genre.genreId);
      if (genreIds.length === 0) return [];

      const similarMovies = await db
        .select({ movieId: movieGenres.movieId, count: sql<number>`COUNT(*)`.as("genre_count") })
        .from(movieGenres)
        .where(inArray(movieGenres.genreId, genreIds))
        .groupBy(movieGenres.movieId)
        .having(ne(movieGenres.movieId, movieId))
        .orderBy(desc(sql`COUNT(*)`))
        .limit(limit);

      const candidateIds = similarMovies.map((movie) => movie.movieId);
      if (candidateIds.length === 0) return [];

      return db.select().from(movies).where(inArray(movies.id, candidateIds));
    }),

  similarMovies: publicQuery
    .input(z.object({ movieId: z.number(), limit: z.number().min(1).max(10).default(6) }))
    .query(async ({ input }) => {
      const db = getDb();
      const { movieId, limit } = input;

      const movieGenreRows = await db
        .select()
        .from(movieGenres)
        .where(eq(movieGenres.movieId, movieId));

      const genreIds = movieGenreRows.map((genre) => genre.genreId);
      if (genreIds.length === 0) return [];

      const similarMovies = await db
        .select({ movieId: movieGenres.movieId, count: sql<number>`COUNT(*)`.as("genre_count") })
        .from(movieGenres)
        .where(inArray(movieGenres.genreId, genreIds))
        .groupBy(movieGenres.movieId)
        .having(ne(movieGenres.movieId, movieId))
        .orderBy(desc(sql`COUNT(*)`))
        .limit(limit);

      const candidateIds = similarMovies.map((movie) => movie.movieId);
      if (candidateIds.length === 0) return [];

      return db.select().from(movies).where(inArray(movies.id, candidateIds));
    }),
});
