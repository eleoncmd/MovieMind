import { z } from "zod";
import { createRouter, publicQuery, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { movies, genres, movieGenres, ratings, views } from "@db/schema";
import { eq, desc, asc, sql, like, and, inArray } from "drizzle-orm";
import { logUserEvent } from "./analytics";

export const movieRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        limit: z.number().min(1).max(50).default(20),
        offset: z.number().min(0).default(0),
        sortBy: z.enum(["rating", "year", "title"]).default("rating"),
        order: z.enum(["asc", "desc"]).default("desc"),
        genre: z.string().optional(),
        search: z.string().optional(),
        yearFrom: z.number().optional(),
        yearTo: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      const opts = input;
      const limit = opts.limit ?? 20;
      const offset = opts.offset ?? 0;
      const sortBy = opts.sortBy ?? "rating";
      const order = opts.order ?? "desc";

      const db = getDb();

      let query = db.select().from(movies);
      const conditions = [];

      if (opts.search) {
        conditions.push(like(movies.title, `%${opts.search}%`));
      }
      if (opts.yearFrom) {
        conditions.push(sql`${movies.year} >= ${opts.yearFrom}`);
      }
      if (opts.yearTo) {
        conditions.push(sql`${movies.year} <= ${opts.yearTo}`);
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const orderFn = order === "desc" ? desc : asc;
      let orderColumn: any = movies.rating;
      if (sortBy === "year") orderColumn = movies.year;
      if (sortBy === "title") orderColumn = movies.title;

      const results = await query.orderBy(orderFn(orderColumn)).limit(limit).offset(offset);

      // Get genres for each movie
      const movieIds = results.map((m) => m.id);
      const mg = await db
        .select()
        .from(movieGenres)
        .where(inArray(movieGenres.movieId, movieIds));

      const genreIds = [...new Set(mg.map((g) => g.genreId))];
      const genreList = genreIds.length > 0
        ? await db.select().from(genres).where(inArray(genres.id, genreIds))
        : [];

      const genreMap = new Map(genreList.map((g) => [g.id, g.name]));
      const movieGenresMap = new Map<number, string[]>();
      for (const m of mg) {
        const list = movieGenresMap.get(m.movieId) ?? [];
        const name = genreMap.get(m.genreId);
        if (name) list.push(name);
        movieGenresMap.set(m.movieId, list);
      }

      return results.map((m) => ({
        ...m,
        genreNames: movieGenresMap.get(m.id) ?? [],
      }));
    }),

  byId: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const movie = await db.query.movies.findFirst({
        where: eq(movies.id, input.id),
      });
      if (!movie) return null;

      const mg = await db
        .select()
        .from(movieGenres)
        .where(eq(movieGenres.movieId, input.id));

      const genreIds = mg.map((g) => g.genreId);
      const genreList = genreIds.length > 0
        ? await db.select().from(genres).where(inArray(genres.id, genreIds))
        : [];

      const avgRating = await db
        .select({ avg: sql<number>`AVG(${ratings.score})` })
        .from(ratings)
        .where(eq(ratings.movieId, input.id));

      return {
        ...movie,
        genreNames: genreList.map((g) => g.name),
        avgUserRating: avgRating[0]?.avg ?? null,
      };
    }),

  genres: publicQuery.query(async () => {
    const db = getDb();
    return db.select().from(genres).orderBy(asc(genres.name));
  }),

  trending: publicQuery
    .input(z.object({ limit: z.number().min(1).max(20).default(10) }).optional())
    .query(async ({ input }) => {
      const limit = input?.limit ?? 10;
      const db = getDb();
      return db
        .select()
        .from(movies)
        .orderBy(desc(movies.rating))
        .limit(limit);
    }),

  recentlyViewed: authedQuery
    .input(z.object({ limit: z.number().min(1).max(20).default(10) }).optional())
    .query(async ({ ctx, input }) => {
      const limit = input?.limit ?? 10;
      const db = getDb();
      const viewList = await db
        .select()
        .from(views)
        .where(eq(views.userId, ctx.user.id))
        .orderBy(desc(views.viewedAt))
        .limit(limit);

      const movieIds = viewList.map((v) => v.movieId);
      if (movieIds.length === 0) return [];

      const movieList = await db
        .select()
        .from(movies)
        .where(inArray(movies.id, movieIds));

      return movieList;
    }),

  recordView: authedQuery
    .input(z.object({ movieId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db.insert(views).values({
        userId: ctx.user.id,
        movieId: input.movieId,
        viewedAt: new Date(),
      });
      await logUserEvent({
        userId: ctx.user.id,
        movieId: input.movieId,
        eventType: "movie_viewed",
        eventWeight: 1,
        source: "movie_page",
      });
      return { ok: true };
    }),
});
