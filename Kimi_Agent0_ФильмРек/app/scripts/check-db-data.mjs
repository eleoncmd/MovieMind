// check-db.mjs
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config(); // подтянет .env из текущей папки

const { DATABASE_URL } = process.env;
console.log('DATABASE_URL =', DATABASE_URL);

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();
const res = await client.query("SELECT current_database(), current_schema(), count(*) as cnt FROM movies");
console.log(res.rows[0]); // покажет имя базы, схему и количество фильмов
await client.end();