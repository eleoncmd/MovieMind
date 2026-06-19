import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { watchlist, movies } from "@db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { logUserEvent } from "./analytics";

export const watchlistRouter = createRouter({
  list: authedQuery
    .input(z.object({ status: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const conditions = [eq(watchlist.userId, ctx.user.id)];
      if (input?.status) {
        conditions.push(eq(watchlist.status, input.status));
      }

      const items = await db
        .select()
        .from(watchlist)
        .where(and(...conditions))
        .orderBy(desc(watchlist.createdAt));

      const movieIds = items.map((w) => w.movieId);
      if (movieIds.length === 0) return [];

      const movieList = await db
        .select()
        .from(movies)
        .where(sql`${movies.id} IN (${sql.join(movieIds, sql`, `)})`);
      const movieMap = new Map(movieList.map((m) => [m.id, m]));

      return items.map((w) => ({
        ...w,
        movie: movieMap.get(w.movieId) ?? null,
      }));
    }),

  getByMovie: authedQuery
    .input(z.object({ movieId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const items = await db
        .select()
        .from(watchlist)
        .where(and(eq(watchlist.userId, ctx.user.id), eq(watchlist.movieId, input.movieId)))
        .limit(1);
      return items[0] ?? null;
    }),

  add: authedQuery
    .input(
      z.object({
        movieId: z.number(),
        status: z.enum(["want_to_watch", "watching", "watched"]).default("want_to_watch"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const existing = await db
        .select()
        .from(watchlist)
        .where(and(eq(watchlist.userId, ctx.user.id), eq(watchlist.movieId, input.movieId)))
        .limit(1);

      if (existing.length > 0) {
        await db
          .update(watchlist)
          .set({ status: input.status })
          .where(eq(watchlist.id, existing[0].id));
      } else {
        await db.insert(watchlist).values({
          userId: ctx.user.id,
          movieId: input.movieId,
          status: input.status,
        });
      }
      await logUserEvent({
        userId: ctx.user.id,
        movieId: input.movieId,
        eventType: "watchlist_upserted",
        eventWeight: input.status === "watched" ? 2 : 1,
        source: "watchlist_router",
        metadata: { status: input.status },
      });
      return { ok: true };
    }),

  remove: authedQuery
    .input(z.object({ movieId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db
        .delete(watchlist)
        .where(and(eq(watchlist.userId, ctx.user.id), eq(watchlist.movieId, input.movieId)));
      await logUserEvent({
        userId: ctx.user.id,
        movieId: input.movieId,
        eventType: "watchlist_removed",
        eventWeight: -0.25,
        source: "watchlist_router",
      });
      return { ok: true };
    }),
});
