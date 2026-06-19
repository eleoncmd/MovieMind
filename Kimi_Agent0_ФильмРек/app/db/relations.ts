import { relations } from "drizzle-orm";
import { users, movies, genres, movieGenres, ratings, watchlist, views } from "./schema";

export const usersRelations = relations(users, ({ many }) => ({
  ratings: many(ratings),
  watchlist: many(watchlist),
  views: many(views),
}));

export const moviesRelations = relations(movies, ({ many }) => ({
  genres: many(movieGenres),
  ratings: many(ratings),
  watchlist: many(watchlist),
  views: many(views),
}));

export const genresRelations = relations(genres, ({ many }) => ({
  movies: many(movieGenres),
}));

export const movieGenresRelations = relations(movieGenres, ({ one }) => ({
  movie: one(movies, { fields: [movieGenres.movieId], references: [movies.id] }),
  genre: one(genres, { fields: [movieGenres.genreId], references: [genres.id] }),
}));

export const ratingsRelations = relations(ratings, ({ one }) => ({
  user: one(users, { fields: [ratings.userId], references: [users.id] }),
  movie: one(movies, { fields: [ratings.movieId], references: [movies.id] }),
}));

export const watchlistRelations = relations(watchlist, ({ one }) => ({
  user: one(users, { fields: [watchlist.userId], references: [users.id] }),
  movie: one(movies, { fields: [watchlist.movieId], references: [movies.id] }),
}));

export const viewsRelations = relations(views, ({ one }) => ({
  user: one(users, { fields: [views.userId], references: [users.id] }),
  movie: one(movies, { fields: [views.movieId], references: [movies.id] }),
}));
