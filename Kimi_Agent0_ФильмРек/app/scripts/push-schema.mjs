import "dotenv/config";
import pg from "pg";

const { Client } = pg;

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

const statements = [
  `create table if not exists "users" (
    "id" serial primary key,
    "unionId" varchar(255) not null unique,
    "name" varchar(255),
    "email" varchar(320) unique,
    "avatar" text,
    "passwordHash" text,
    "role" varchar(20) not null default 'user',
    "createdAt" timestamp not null default now(),
    "updatedAt" timestamp not null default now(),
    "lastSignInAt" timestamp not null default now()
  )`,
  `alter table "users" add column if not exists "passwordHash" text`,
  `create table if not exists "genres" (
    "id" serial primary key,
    "name" varchar(100) not null unique
  )`,
  `create table if not exists "movies" (
    "id" serial primary key,
    "title" varchar(255) not null,
    "originalTitle" varchar(255),
    "description" text,
    "posterUrl" varchar(500),
    "backdropUrl" varchar(500),
    "year" integer,
    "duration" integer,
    "director" varchar(255),
    "cast" text,
    "rating" real,
    "ratingCount" integer default 0,
    "imdbId" varchar(50) unique,
    "tmdbId" integer,
    "createdAt" timestamp not null default now()
  )`,
  `create table if not exists "movie_genres" (
    "movieId" bigint not null,
    "genreId" bigint not null,
    primary key ("movieId", "genreId")
  )`,
  `create table if not exists "ratings" (
    "id" serial primary key,
    "userId" bigint not null,
    "movieId" bigint not null,
    "score" real not null,
    "review" text,
    "createdAt" timestamp not null default now(),
    "updatedAt" timestamp not null default now()
  )`,
  `create table if not exists "watchlist" (
    "id" serial primary key,
    "userId" bigint not null,
    "movieId" bigint not null,
    "status" varchar(50) not null default 'want_to_watch',
    "createdAt" timestamp not null default now()
  )`,
  `create table if not exists "views" (
    "id" serial primary key,
    "userId" bigint not null,
    "movieId" bigint not null,
    "viewedAt" timestamp not null default now()
  )`,
  `create table if not exists "user_events" (
    "id" bigserial primary key,
    "eventKey" varchar(160) unique,
    "userId" bigint,
    "sessionId" bigint,
    "movieId" bigint,
    "eventType" varchar(50) not null,
    "eventWeight" real not null default 1,
    "source" varchar(80),
    "searchQuery" text,
    "position" integer,
    "dwellSeconds" integer,
    "metadata" jsonb not null default '{}'::jsonb,
    "createdAt" timestamp not null default now()
  )`,
  `create index if not exists "year_idx" on "movies" ("year")`,
  `create index if not exists "title_idx" on "movies" ("title")`,
  `create unique index if not exists "movies_imdbId_unique" on "movies" ("imdbId")`,
  `create index if not exists "user_idx" on "ratings" ("userId")`,
  `create index if not exists "movie_idx" on "ratings" ("movieId")`,
  `create unique index if not exists "user_movie_idx" on "ratings" ("userId", "movieId")`,
  `create unique index if not exists "wl_user_movie_idx" on "watchlist" ("userId", "movieId")`,
  `create index if not exists "views_user_idx" on "views" ("userId")`,
  `create index if not exists "user_events_user_created_idx" on "user_events" ("userId", "createdAt")`,
  `create index if not exists "user_events_movie_type_idx" on "user_events" ("movieId", "eventType")`,
  `do $$ begin
      alter table "movie_genres"
        add constraint "movie_genres_movie_fk"
        foreign key ("movieId") references "movies"("id") on delete cascade;
    exception when duplicate_object then null; end $$`,
  `do $$ begin
      alter table "movie_genres"
        add constraint "movie_genres_genre_fk"
        foreign key ("genreId") references "genres"("id") on delete cascade;
    exception when duplicate_object then null; end $$`,
  `do $$ begin
      alter table "ratings"
        add constraint "ratings_user_fk"
        foreign key ("userId") references "users"("id") on delete cascade;
    exception when duplicate_object then null; end $$`,
  `do $$ begin
      alter table "ratings"
        add constraint "ratings_movie_fk"
        foreign key ("movieId") references "movies"("id") on delete cascade;
    exception when duplicate_object then null; end $$`,
  `do $$ begin
      alter table "watchlist"
        add constraint "watchlist_user_fk"
        foreign key ("userId") references "users"("id") on delete cascade;
    exception when duplicate_object then null; end $$`,
  `do $$ begin
      alter table "watchlist"
        add constraint "watchlist_movie_fk"
        foreign key ("movieId") references "movies"("id") on delete cascade;
    exception when duplicate_object then null; end $$`,
  `do $$ begin
      alter table "views"
        add constraint "views_user_fk"
        foreign key ("userId") references "users"("id") on delete cascade;
    exception when duplicate_object then null; end $$`,
  `do $$ begin
      alter table "views"
        add constraint "views_movie_fk"
        foreign key ("movieId") references "movies"("id") on delete cascade;
    exception when duplicate_object then null; end $$`,
  `do $$ begin
      alter table "user_events"
        add constraint "user_events_user_fk"
        foreign key ("userId") references "users"("id") on delete set null;
    exception when duplicate_object then null; end $$`,
  `do $$ begin
      alter table "user_events"
        add constraint "user_events_movie_fk"
        foreign key ("movieId") references "movies"("id") on delete set null;
    exception when duplicate_object then null; end $$`,
];

try {
  await client.connect();
  for (const statement of statements) {
    await client.query(statement);
  }
  console.log("Database schema is ready.");
} finally {
  await client.end();
}
