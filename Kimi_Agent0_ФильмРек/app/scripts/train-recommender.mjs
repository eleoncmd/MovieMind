import "dotenv/config";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Client } = pg;

const rootDir = process.cwd();
const modelsDir = path.join(rootDir, "models");
const trainingDataPath = path.join(modelsDir, "training-data.json");
const modelPath = path.join(modelsDir, "movie_recommender.pkl");
const runtimeModelPath = path.join(modelsDir, "movie_recommender.json");
const metricsPath = path.join(modelsDir, "metrics.json");

function runPython(args) {
  return new Promise((resolve, reject) => {
    const child = spawn("python", args, {
      cwd: rootDir,
      stdio: "inherit",
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Python trainer exited with code ${code}`));
      }
    });
  });
}

async function loadTrainingData() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required. Put your PostgreSQL moviemind connection string into app/.env.");
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    const moviesResult = await client.query(`
      select
        m."id",
        m."title",
        m."originalTitle",
        m."year",
        m."duration",
        m."rating",
        coalesce(array_remove(array_agg(g."name" order by g."name"), null), '{}') as "genres"
      from "movies" m
      left join "movie_genres" mg on mg."movieId" = m."id"
      left join "genres" g on g."id" = mg."genreId"
      group by m."id"
      order by m."id"
    `);
    const ratingsResult = await client.query(`
      select
        "id",
        "userId",
        "movieId",
        "score",
        "createdAt"
      from "ratings"
      where "score" is not null
      order by "createdAt", "id"
    `);
    const viewsResult = await client.query(`
      select
        "userId",
        "movieId",
        count(*)::int as "viewCount",
        max("viewedAt") as "lastViewedAt"
      from "views"
      group by "userId", "movieId"
    `);
    const watchlistResult = await client.query(`
      select
        "userId",
        "movieId",
        "status",
        "createdAt"
      from "watchlist"
    `);

    const explicitRatings = ratingsResult.rows.map((row) => ({
      id: Number(row.id),
      userId: Number(row.userId),
      movieId: Number(row.movieId),
      score: Number(row.score),
      source: "explicit_rating",
      createdAt: row.createdAt,
    }));
    const explicitPairs = new Set(explicitRatings.map((rating) => `${rating.userId}:${rating.movieId}`));

    const implicitFromViews = viewsResult.rows
      .filter((row) => !explicitPairs.has(`${Number(row.userId)}:${Number(row.movieId)}`))
      .map((row) => ({
        id: `view:${row.userId}:${row.movieId}`,
        userId: Number(row.userId),
        movieId: Number(row.movieId),
        score: Math.min(7.5, 5.5 + Number(row.viewCount) * 0.5),
        source: "implicit_view",
        createdAt: row.lastViewedAt,
      }));

    const implicitFromWatchlist = watchlistResult.rows
      .filter((row) => !explicitPairs.has(`${Number(row.userId)}:${Number(row.movieId)}`))
      .map((row) => ({
        id: `watchlist:${row.userId}:${row.movieId}`,
        userId: Number(row.userId),
        movieId: Number(row.movieId),
        score: row.status === "watched" ? 7.5 : row.status === "watching" ? 7 : 6.5,
        source: "implicit_watchlist",
        createdAt: row.createdAt,
      }));

    const ratingsForTraining =
      explicitRatings.length >= 5
        ? explicitRatings
        : [...explicitRatings, ...implicitFromViews, ...implicitFromWatchlist];

    return {
      exportedAt: new Date().toISOString(),
      source: "postgresql",
      movies: moviesResult.rows.map((row) => ({
        id: Number(row.id),
        title: row.title,
        originalTitle: row.originalTitle,
        year: row.year === null ? null : Number(row.year),
        duration: row.duration === null ? null : Number(row.duration),
        rating: row.rating === null ? null : Number(row.rating),
        genres: row.genres ?? [],
      })),
      ratings: ratingsForTraining,
      ratingSourceCounts: {
        explicit: explicitRatings.length,
        implicitViews: implicitFromViews.length,
        implicitWatchlist: implicitFromWatchlist.length,
        usedForTraining: ratingsForTraining.length,
      },
      implicitSignals: {
        views: viewsResult.rows.map((row) => ({
          userId: Number(row.userId),
          movieId: Number(row.movieId),
          viewCount: Number(row.viewCount),
          lastViewedAt: row.lastViewedAt,
        })),
        watchlist: watchlistResult.rows.map((row) => ({
          userId: Number(row.userId),
          movieId: Number(row.movieId),
          status: row.status,
          createdAt: row.createdAt,
        })),
      },
    };
  } finally {
    await client.end();
  }
}

const data = await loadTrainingData();

if (data.ratings.length < 3) {
  throw new Error(`Need at least 3 rating or implicit signals to train SVD. Current signals: ${data.ratings.length}`);
}

await mkdir(modelsDir, { recursive: true });
await writeFile(trainingDataPath, JSON.stringify(data, null, 2), "utf-8");

await runPython([
  path.join("scripts", "train-recommender.py"),
  "--input",
  trainingDataPath,
  "--model-output",
  modelPath,
  "--runtime-output",
  runtimeModelPath,
  "--metrics-output",
  metricsPath,
]);

console.log(`Model saved to ${modelPath}`);
console.log(`Runtime model saved to ${runtimeModelPath}`);
console.log(`Metrics saved to ${metricsPath}`);
