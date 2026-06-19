// app/scripts/export-full-data.mjs
import pg from 'pg';
import fs from 'fs/promises';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
console.log('Подключено к PostgreSQL');

await client.query('SET search_path TO moviemind, public;');

const dbInfo = await client.query("SELECT current_database() AS db, current_schema() AS schema");
console.log('База данных:', dbInfo.rows[0].db, '| Схема:', dbInfo.rows[0].schema);

const cntMovies = await client.query('SELECT count(*) AS cnt FROM movies');
const cntRatings = await client.query('SELECT count(*) AS cnt FROM ratings');
console.log('Фильмов в movies:', cntMovies.rows[0].cnt, '| Рейтингов в ratings:', cntRatings.rows[0].cnt);
 
try {
  // Экспорт оценок – используем точные названия столбцов из твоей БД
  const { rows: ratings } = await client.query(`
    SELECT "userId", "movieId", "score" AS rating
    FROM ratings
  `);
  console.log(`Рейтинги: ${ratings.length}`);

  // Экспорт фильмов с жанрами
  const { rows: movies } = await client.query(`
    SELECT 
      m."id",
      m."title",
      m."originalTitle",
      m."year",
      m."duration",
      m."rating",
      m."ratingCount",
      COALESCE(array_agg(DISTINCT g."name") FILTER (WHERE g."name" IS NOT NULL), '{}') AS genres
    FROM movies m
    LEFT JOIN "movie_genres" mg ON m."id" = mg."movieId"
    LEFT JOIN genres g ON mg."genreId" = g."id"
    GROUP BY m."id"
    ORDER BY m."id"
  `);
  console.log(`Фильмы: ${movies.length}`);

  const output = { ratings, movies };
  await fs.writeFile(
    path.resolve(__dirname, '../models/exported-ratings.json'),
    JSON.stringify(output, null, 2)
  );
  console.log('Готово: app/models/exported-ratings.json');
} finally {
  await client.end();
}