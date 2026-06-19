import { z } from "zod";
import { createRouter, authedQuery, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { ratings, movies } from "@db/schema";
import { eq, and, desc, count, sql } from "drizzle-orm";
import { logUserEvent } from "./analytics";

export const ratingRouter = createRouter({
  list: authedQuery
    .input(z.object({ limit: z.number().min(1).max(100).default(50) }).optional())
    .query(async ({ ctx, input }) => {
      const limit = input?.limit ?? 50;
      const db = getDb();
      const userRatings = await db
        .select()
        .from(ratings)
        .where(eq(ratings.userId, ctx.user.id))
        .orderBy(desc(ratings.createdAt))
        .limit(limit);

      const movieIds = userRatings.map((r) => r.movieId);
      if (movieIds.length === 0) return [];

      const movieList = await db.select().from(movies).where(sql`${movies.id} IN (${sql.join(movieIds, sql`, `)})`);
      const movieMap = new Map(movieList.map((m) => [m.id, m]));

      return userRatings.map((r) => ({
        ...r,
        movie: movieMap.get(r.movieId) ?? null,
      }));
    }),

  getByMovie: authedQuery
    .input(z.object({ movieId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const rating = await db
        .select()
        .from(ratings)
        .where(and(eq(ratings.userId, ctx.user.id), eq(ratings.movieId, input.movieId)))
        .limit(1);
      return rating[0] ?? null;
    }),

  createOrUpdate: authedQuery
    .input(
      z.object({
        movieId: z.number(),
        score: z.number().min(0.5).max(10),
        review: z.string().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const existing = await db
        .select()
        .from(ratings)
        .where(and(eq(ratings.userId, ctx.user.id), eq(ratings.movieId, input.movieId)))
        .limit(1);

      if (existing.length > 0) {
        await db
          .update(ratings)
          .set({ score: input.score, review: input.review ?? null, updatedAt: new Date() })
          .where(eq(ratings.id, existing[0].id));
      } else {
        await db.insert(ratings).values({
          userId: ctx.user.id,
          movieId: input.movieId,
          score: input.score,
          review: input.review ?? null,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      await logUserEvent({
        userId: ctx.user.id,
        movieId: input.movieId,
        eventType: input.score >= 7 ? "movie_liked" : input.score <= 4 ? "movie_disliked" : "movie_rated",
        eventWeight: input.score >= 8 ? 3 : input.score <= 4 ? -1.5 : 1.5,
        source: "rating_router",
        metadata: { score: input.score },
      });

      // Recalculate average rating for movie
      const avgResult = await db
        .select({ avgScore: sql<string>`AVG(${ratings.score})`, total: count() })
        .from(ratings)
        .where(eq(ratings.movieId, input.movieId));

      await db
        .update(movies)
        .set({
          rating: avgResult[0]?.avgScore ? parseFloat(parseFloat(avgResult[0].avgScore).toFixed(2)) : null,
          ratingCount: Number(avgResult[0]?.total ?? 0),
        })
        .where(eq(movies.id, input.movieId));

      return { ok: true };
    }),

  delete: authedQuery
    .input(z.object({ movieId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db
        .delete(ratings)
        .where(and(eq(ratings.userId, ctx.user.id), eq(ratings.movieId, input.movieId)));

      await logUserEvent({
        userId: ctx.user.id,
        movieId: input.movieId,
        eventType: "movie_rating_deleted",
        eventWeight: -0.5,
        source: "rating_router",
      });

      // Recalculate average
      const avgResult = await db
        .select({ avgScore: sql<string>`AVG(${ratings.score})`, total: count() })
        .from(ratings)
        .where(eq(ratings.movieId, input.movieId));

      await db
        .update(movies)
        .set({
          rating: avgResult[0]?.avgScore ? parseFloat(parseFloat(avgResult[0].avgScore).toFixed(2)) : null,
          ratingCount: Number(avgResult[0]?.total ?? 0),
        })
        .where(eq(movies.id, input.movieId));

      return { ok: true };
    }),

  stats: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const userRatings = await db
      .select()
      .from(ratings)
      .where(eq(ratings.userId, ctx.user.id));

    if (userRatings.length === 0) {
      return {
        totalRatings: 0,
        averageScore: 0,
        highestRated: null,
        lowestRated: null,
        genreDistribution: [],
      };
    }

    const scores = userRatings.map((r) => r.score);
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const highest = userRatings.reduce((a, b) => (a.score > b.score ? a : b));
    const lowest = userRatings.reduce((a, b) => (a.score < b.score ? a : b));

    const movieIds = userRatings.map((r) => r.movieId);
    const movieList = await db
      .select()
      .from(movies)
      .where(sql`${movies.id} IN (${sql.join(movieIds, sql`, `)})`);
    const movieMap = new Map(movieList.map((m) => [m.id, m]));

    return {
      totalRatings: userRatings.length,
      averageScore: parseFloat(avgScore.toFixed(2)),
      highestRated: { ...highest, movie: movieMap.get(highest.movieId) },
      lowestRated: { ...lowest, movie: movieMap.get(lowest.movieId) },
    };
  }),

  globalStats: publicQuery.query(async () => {
    const db = getDb();
    const result = await db
      .select({
        totalRatings: count(),
        avgScore: sql<string>`AVG(${ratings.score})`,
      })
      .from(ratings);

    const topMovies = await db
      .select()
      .from(movies)
      .orderBy(desc(movies.rating))
      .limit(10);

    return {
      totalRatings: Number(result[0]?.totalRatings ?? 0),
      averageScore: result[0]?.avgScore ? parseFloat(parseFloat(result[0].avgScore).toFixed(2)) : 0,
      topMovies,
    };
  }),
});
