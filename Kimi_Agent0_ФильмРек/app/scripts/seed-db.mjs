import "dotenv/config";
import pg from "pg";
import { genres, movies } from "./movie-seed-data.mjs";

const { Client } = pg;
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

function normalizeTitle(value) {
  return (value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function getReleaseYear(value) {
  if (!value) return null;
  const year = Number(String(value).slice(0, 4));
  return Number.isFinite(year) ? year : null;
}

function isPlaceholderUrl(value) {
  return typeof value === "string" && value.includes("placehold.co");
}

async function findTmdbArtwork(movie) {
  const searchTerms = [...new Set([movie.originalTitle, movie.title].filter(Boolean))];
  const targetTitles = new Set(searchTerms.map(normalizeTitle));

  for (const term of searchTerms) {
    const response = await fetch(
      `https://www.themoviedb.org/search/trending?query=${encodeURIComponent(term)}`,
    );

    if (!response.ok) {
      continue;
    }

    const payload = await response.json();
    const movieResults = Array.isArray(payload.results)
      ? payload.results.filter((item) => item.media_type === "movie")
      : [];

    const exactMatch =
      movieResults.find((item) => {
        const candidateTitle = normalizeTitle(
          item.title ?? item.name ?? item.original_title ?? item.original_name,
        );
        return targetTitles.has(candidateTitle) && getReleaseYear(item.release_date) === movie.year;
      }) ??
      movieResults.find((item) => {
        const candidateTitle = normalizeTitle(
          item.title ?? item.name ?? item.original_title ?? item.original_name,
        );
        return targetTitles.has(candidateTitle);
      });

    if (!exactMatch) {
      continue;
    }

    return {
      posterUrl: exactMatch.poster_path
        ? `${TMDB_IMAGE_BASE}/w500${exactMatch.poster_path}`
        : movie.posterUrl,
      backdropUrl: exactMatch.backdrop_path
        ? `${TMDB_IMAGE_BASE}/w1280${exactMatch.backdrop_path}`
        : movie.backdropUrl,
    };
  }

  return null;
}

async function enrichMoviesWithTmdbArtwork(list) {
  const enriched = [];
  let updatedCount = 0;

  for (const movie of list) {
    const needsPoster = isPlaceholderUrl(movie.posterUrl);
    const needsBackdrop = isPlaceholderUrl(movie.backdropUrl);

    if (!needsPoster && !needsBackdrop) {
      enriched.push(movie);
      continue;
    }

    try {
      const artwork = await findTmdbArtwork(movie);
      if (artwork?.posterUrl || artwork?.backdropUrl) {
        enriched.push({
          ...movie,
          posterUrl: artwork.posterUrl ?? movie.posterUrl,
          backdropUrl: artwork.backdropUrl ?? movie.backdropUrl,
        });
        updatedCount += 1;
        continue;
      }
    } catch (error) {
      console.warn(`TMDB lookup failed for "${movie.originalTitle}": ${error.message}`);
    }

    enriched.push(movie);
  }

  console.log(`TMDB artwork updated for ${updatedCount} movies.`);
  return enriched;
}

try {
  await client.connect();
  await client.query("begin");

  const seededMovies = await enrichMoviesWithTmdbArtwork(movies);

  for (const genre of genres) {
    await client.query(
      `insert into "genres" ("name") values ($1) on conflict ("name") do nothing`,
      [genre],
    );
  }

  for (const movie of seededMovies) {
    const insertedMovie = await client.query(
      `insert into "movies" (
        "title", "originalTitle", "description", "posterUrl", "backdropUrl",
        "year", "duration", "director", "cast", "rating", "ratingCount", "imdbId"
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      on conflict ("imdbId") do update set
        "title" = excluded."title",
        "originalTitle" = excluded."originalTitle",
        "description" = excluded."description",
        "posterUrl" = excluded."posterUrl",
        "backdropUrl" = excluded."backdropUrl",
        "year" = excluded."year",
        "duration" = excluded."duration",
        "director" = excluded."director",
        "cast" = excluded."cast",
        "rating" = excluded."rating",
        "ratingCount" = excluded."ratingCount"
      returning "id"`,
      [
        movie.title,
        movie.originalTitle,
        movie.description,
        movie.posterUrl,
        movie.backdropUrl,
        movie.year,
        movie.duration,
        movie.director,
        movie.cast,
        movie.rating,
        movie.ratingCount,
        movie.imdbId,
      ],
    );

    const movieId = insertedMovie.rows[0].id;
    for (const genreName of movie.genres) {
      const genreRow = await client.query(
        `select "id" from "genres" where "name" = $1 limit 1`,
        [genreName],
      );
      const genreId = genreRow.rows[0]?.id;
      if (!genreId) continue;

      await client.query(
        `insert into "movie_genres" ("movieId", "genreId")
         values ($1, $2)
         on conflict ("movieId", "genreId") do nothing`,
        [movieId, genreId],
      );
    }
  }

  await client.query("commit");
  console.log(`Seed complete: ${seededMovies.length} movies inserted or updated.`);
} catch (error) {
  await client.query("rollback").catch(() => {});
  throw error;
} finally {
  await client.end();
}
