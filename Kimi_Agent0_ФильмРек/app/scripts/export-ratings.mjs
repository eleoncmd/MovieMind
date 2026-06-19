#!/usr/bin/env node
/** 
 * Export all ratings from the database to a JSON file.
 * The output format matches the structure expected by train-recommender.py:
 * {
 *   "ratings": [{"userId": <number>, "movieId": <number>, "score": <number>}, ...],
 *   "movies": [{"id": <number>, "title": <string>, ...}, ...]
 * }
 */
import { getDb } from "../api/queries/connection.js";
import { movies, ratings, movieGenres, genres } from "../db/schema.js";
//import { writeFile } from "fs/promises";
import 'dotenv/config'; // <-- ДОБАВЬ ЭТУ СТРОКУ
import { writeFile, mkdir } from "fs/promises";
// ... остальной код ...


async function exportData() {
  const db = getDb();

  // Export ratings
  const allRatings = await db.select().from(ratings);
  const ratingRows = allRatings.map(r => ({
    userId: r.userId,
    movieId: r.movieId,
    score: r.score,
  }));

  // Export movies
  const allMovies = await db.select().from(movies);
  const movieRows = allMovies.map(m => ({
    id: m.id,
    title: m.title,
    originalTitle: m.originalTitle,
    year: m.year,
    duration: m.duration,
    rating: m.rating,
    ratingCount: m.ratingCount,
  }));

  // Export genre relationships
  const allMovieGenres = await db.select().from(movieGenres);
  const genreMapResult = await db.select().from(genres);
const genreMap = {};
  for (const g of genreMapResult) {
    genreMap[g.id] = g.name;
  }

  const moviesWithGenres = movieRows.map(movie => {
    const genreIds = allMovieGenres
      .filter(mg => mg.movieId === movie.id)
      .map(mg => mg.genreId);
    const genreNames = genreIds.map(gid => genreMap[gid] || "");
    return {
      ...movie,
      genres: genreNames,
    };
  });

  const output = {
    ratings: ratingRows,
    movies: moviesWithGenres,
  };

  //await writeFile("app/models/exported-ratings.json", JSON.stringify(output, null, 2));
  //console.log("Exported ratings to app/models/exported-ratings.json");
  
  // Указываем путь относительно текущей папки app/
  const outputPath = "models/exported-ratings.json";
  // Создаем папку models, если она еще не существует
  await mkdir("models", { recursive: true });
  
  await writeFile(outputPath, JSON.stringify(output, null, 2));
  console.log(`Exported ratings to ${outputPath}`);
  console.log("Total ratings:", ratingRows.length);
  console.log("Total movies:", moviesWithGenres.length);
}

exportData().catch(err => {
  console.error("Export failed:", err);
  process.exit(1);
});