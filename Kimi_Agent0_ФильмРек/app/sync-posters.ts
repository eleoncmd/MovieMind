import { Client } from 'pg'; // Если используешь библиотеку pg

const client = new Client({
  connectionString: 'postgresql://postgres:0000@localhost:5432/postgres' 
});

async function syncPosters() {
  await client.connect();
  
  // Берем все фильмы, где posterUrl пустой или короткий
  const res = await client.query('SELECT id, title FROM movies WHERE "posterUrl" IS NULL OR LENGTH("posterUrl") < 20');
  
  console.log(`Найдено ${res.rows.length} фильмов без постеров.`);

  for (const movie of res.rows) {
    // В реальном проекте здесь можно дернуть API TMDb
    // Но чтобы не мучить API, я предлагаю пропустить этот шаг 
    // и просто обновить базу, если у тебя есть файл с правильными ссылками.
    console.log(`Обновление: ${movie.title}`);
  }
  
  await client.end();
}

syncPosters();
/*
import { PrismaClient } from '@prisma/client';
import { movieData } from './seed'; // ваш файл с данными

const prisma = new PrismaClient();

async function updatePosters() {
  for (const movie of movieData) {
    await prisma.movie.updateMany({
      where: { title: movie.title }, // Ищем фильм по названию
      data: {
        posterUrl: movie.posterUrl,
        backdropUrl: movie.backdropUrl,
        imdbId: movie.imdbId
      }
    });
  }
  console.log("Все постеры успешно обновлены!");
}

updatePosters();
*/