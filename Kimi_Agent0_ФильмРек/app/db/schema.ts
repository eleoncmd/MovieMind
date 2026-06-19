/*import {

  mysqlTable,
  serial,
  varchar,
  text,
  timestamp,
  int,
  float,
  bigint,
  index,
  primaryKey,
} from "drizzle-orm/mysql-core";

// Users table (auth feature)
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }).unique(),
  avatar: text("avatar"),
  role: varchar("role", { length: 20 }).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Genres table
export const genres = mysqlTable("genres", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
});

export type Genre = typeof genres.$inferSelect;

// Movies table
export const movies = mysqlTable(
  "movies",
  {
    id: serial("id").primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    originalTitle: varchar("originalTitle", { length: 255 }),
    description: text("description"),
    posterUrl: varchar("posterUrl", { length: 500 }),
    backdropUrl: varchar("backdropUrl", { length: 500 }),
    year: int("year"),
    duration: int("duration"), // in minutes
    director: varchar("director", { length: 255 }),
    cast: text("cast"),
    rating: float("rating"), // average rating
    ratingCount: int("ratingCount").default(0),
    imdbId: varchar("imdbId", { length: 50 }),
    tmdbId: int("tmdbId"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    yearIdx: index("year_idx").on(table.year),
    titleIdx: index("title_idx").on(table.title),
  })
);

export type Movie = typeof movies.$inferSelect;

// Movie-Genre junction table
export const movieGenres = mysqlTable(
  "movie_genres",
  {
    movieId: bigint("movieId", { mode: "number", unsigned: true }).notNull(),
    genreId: bigint("genreId", { mode: "number", unsigned: true }).notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.movieId, table.genreId] }),
  })
);

// User ratings
export const ratings = mysqlTable(
  "ratings",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    movieId: bigint("movieId", { mode: "number", unsigned: true }).notNull(),
    score: float("score").notNull(), // 0.5 - 10
    review: text("review"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("user_idx").on(table.userId),
    movieIdx: index("movie_idx").on(table.movieId),
    uniqueUserMovie: index("user_movie_idx").on(table.userId, table.movieId),
  })
);

export type Rating = typeof ratings.$inferSelect;

// Watchlist / bookmarks
export const watchlist = mysqlTable(
  "watchlist",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    movieId: bigint("movieId", { mode: "number", unsigned: true }).notNull(),
    status: varchar("status", { length: 50 }).default("want_to_watch").notNull(), // want_to_watch, watching, watched
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    uniqueUserMovie: index("wl_user_movie_idx").on(table.userId, table.movieId),
  })
);

export type WatchlistItem = typeof watchlist.$inferSelect;

// User movie views history
export const views = mysqlTable(
  "views",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    movieId: bigint("movieId", { mode: "number", unsigned: true }).notNull(),
    viewedAt: timestamp("viewedAt").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("views_user_idx").on(table.userId),
  })
);
*/

import { jsonb, pgTable, serial, varchar, text, timestamp, integer, real, bigint, index, primaryKey } from "drizzle-orm/pg-core";

// Users
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }).unique(),
  avatar: text("avatar"),
  passwordHash: text("passwordHash"),
  role: varchar("role", { length: 20 }).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Genres
export const genres = pgTable("genres", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
});

// Movies
export const movies = pgTable("movies", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  originalTitle: varchar("originalTitle", { length: 255 }),
  description: text("description"),
  posterUrl: varchar("posterUrl", { length: 500 }),
  backdropUrl: varchar("backdropUrl", { length: 500 }),
  year: integer("year"),
  duration: integer("duration"),
  director: varchar("director", { length: 255 }),
  cast: text("cast"),
  rating: real("rating"),
  ratingCount: integer("ratingCount").default(0),
  imdbId: varchar("imdbId", { length: 50 }).unique(),
  tmdbId: integer("tmdbId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  yearIdx: index("year_idx").on(table.year),
  titleIdx: index("title_idx").on(table.title),
}));

// Movie-Genre junction
export const movieGenres = pgTable("movie_genres", {
  movieId: bigint("movieId", { mode: "number" }).notNull(),
  genreId: bigint("genreId", { mode: "number" }).notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.movieId, table.genreId] }),
}));

// Ratings
export const ratings = pgTable("ratings", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number" }).notNull(),
  movieId: bigint("movieId", { mode: "number" }).notNull(),
  score: real("score").notNull(),
  review: text("review"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, (table) => ({
  userIdx: index("user_idx").on(table.userId),
  movieIdx: index("movie_idx").on(table.movieId),
  uniqueUserMovie: index("user_movie_idx").on(table.userId, table.movieId),
}));

// Watchlist
export const watchlist = pgTable("watchlist", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number" }).notNull(),
  movieId: bigint("movieId", { mode: "number" }).notNull(),
  status: varchar("status", { length: 50 }).default("want_to_watch").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  uniqueUserMovie: index("wl_user_movie_idx").on(table.userId, table.movieId),
}));

// Views
export const views = pgTable("views", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number" }).notNull(),
  movieId: bigint("movieId", { mode: "number" }).notNull(),
  viewedAt: timestamp("viewedAt").defaultNow().notNull(),
}, (table) => ({
  userIdx: index("views_user_idx").on(table.userId),
}));

// Cross-feature user action history for analytics and model training.
export const userEvents = pgTable("user_events", {
  id: serial("id").primaryKey(),
  eventKey: varchar("eventKey", { length: 160 }).unique(),
  userId: bigint("userId", { mode: "number" }),
  sessionId: bigint("sessionId", { mode: "number" }),
  movieId: bigint("movieId", { mode: "number" }),
  eventType: varchar("eventType", { length: 50 }).notNull(),
  eventWeight: real("eventWeight").default(1).notNull(),
  source: varchar("source", { length: 80 }),
  searchQuery: text("searchQuery"),
  position: integer("position"),
  dwellSeconds: integer("dwellSeconds"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userCreatedIdx: index("user_events_user_created_idx").on(table.userId, table.createdAt),
  movieTypeIdx: index("user_events_movie_type_idx").on(table.movieId, table.eventType),
}));

export type Genre = typeof genres.$inferSelect;
export type Movie = typeof movies.$inferSelect;
export type Rating = typeof ratings.$inferSelect;
export type WatchlistItem = typeof watchlist.$inferSelect;
