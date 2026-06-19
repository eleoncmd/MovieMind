import "dotenv/config";
import pg from "pg";

const { Client } = pg;
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";
const PLACEHOLDER_PREFIX = "https://placehold.co/";

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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

function collectCandidateTitles(item) {
  return [
    item.title,
    item.name,
    item.original_title,
    item.original_name,
  ]
    .filter(Boolean)
    .map(normalizeTitle)
    .filter(Boolean);
}

async function fetchSearchResults(term, attempts = 3) {
  for (let index = 0; index < attempts; index += 1) {
    const response = await fetch(
      `https://www.themoviedb.org/search/trending?query=${encodeURIComponent(term)}`,
    );

    if (response.ok) {
      return response.json();
    }

    if (index < attempts - 1) {
      await sleep(600 * (index + 1));
    }
  }

  return { results: [] };
}

async function findTmdbArtwork(movie) {
  const searchTerms = [...new Set([movie.originalTitle, movie.title].filter(Boolean))];
  const targetTitles = new Set(searchTerms.map(normalizeTitle).filter(Boolean));

  for (const term of searchTerms) {
    const payload = await fetchSearchResults(term);
    const movieResults = Array.isArray(payload.results)
      ? payload.results.filter((item) => item.media_type === "movie")
      : [];

    const exactMatch =
      movieResults.find((item) => {
        const titles = collectCandidateTitles(item);
        return titles.some((candidate) => targetTitles.has(candidate)) && getReleaseYear(item.release_date) === movie.year;
      }) ??
      movieResults.find((item) => {
        const titles = collectCandidateTitles(item);
        return titles.some((candidate) => targetTitles.has(candidate));
      });

    if (!exactMatch) {
      continue;
    }

    return {
      posterUrl: exactMatch.poster_path
        ? `${TMDB_IMAGE_BASE}/w500${exactMatch.poster_path}`
        : null,
      backdropUrl: exactMatch.backdrop_path
        ? `${TMDB_IMAGE_BASE}/w1280${exactMatch.backdrop_path}`
        : null,
    };
  }

  return null;
}

try {
  await client.connect();

  const rows = await client.query(`
    select "id", title, "originalTitle", year, "posterUrl", "backdropUrl"
    from "movies"
    where "posterUrl" like '${PLACEHOLDER_PREFIX}%'
    order by year asc, title asc
  `);

  let updatedCount = 0;
  const unresolved = [];

  for (const movie of rows.rows) {
    try {
      const artwork = await findTmdbArtwork(movie);

      if (!artwork?.posterUrl) {
        unresolved.push(movie.originalTitle ?? movie.title);
        await sleep(250);
        continue;
      }

      await client.query(
        `
          update "movies"
          set "posterUrl" = $1,
              "backdropUrl" = $2
          where "id" = $3
        `,
        [
          artwork.posterUrl,
          artwork.backdropUrl ?? movie.backdropUrl,
          movie.id,
        ],
      );

      updatedCount += 1;
      await sleep(250);
    } catch (error) {
      unresolved.push(movie.originalTitle ?? movie.title);
      console.warn(`Failed to update "${movie.originalTitle ?? movie.title}": ${error.message}`);
      await sleep(500);
    }
  }

  console.log(`Backfill complete: ${updatedCount} movies updated.`);
  if (unresolved.length > 0) {
    console.log(`Unresolved: ${unresolved.join(", ")}`);
  }
} finally {
  await client.end();
}
