import { authRouter } from "./auth-router";
import { movieRouter } from "./movie-router";
import { ratingRouter } from "./rating-router";
import { watchlistRouter } from "./watchlist-router";
import { recommendationRouter } from "./recommendation-router";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  movie: movieRouter,
  rating: ratingRouter,
  watchlist: watchlistRouter,
  recommendation: recommendationRouter,
});

export type AppRouter = typeof appRouter;
