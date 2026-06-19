import fs from 'node:fs';
import path from 'node:path';
import { db } from './connection'; 
import { ratings } from '../../db/schema'; 
import { eq } from 'drizzle-orm';

const MODEL_PATH = path.join(process.cwd(), 'models', 'movie_recommender.json');
const modelData = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf-8'));

export class RecommenderService {
  // limit по умолчанию равен 10, что гарантирует топ-10 фильмов
  static async getRecommendations(userId: number, limit: number = 10) {
    const userHistory = await db
      .select({ movieId: ratings.movieId, score: ratings.score })
      .from(ratings)
      .where(eq(ratings.userId, userId));
    
    const seenMovieIds = new Set(userHistory.map(h => h.movieId));

    // ПУТЬ 1: Матричная факторизация (SVD)
    if (modelData.userFactors && modelData.userFactors[userId.toString()]) {
      return this.getSvdRecommendations(userId, seenMovieIds, limit);
    }

    // ПУТЬ 2: Контентная фильтрация (Content-Based)
    const likedMovies = userHistory.filter(h => h.score >= 7);
    if (likedMovies.length > 0) {
      return this.getContentBasedRecommendations(likedMovies.map(m => m.movieId), seenMovieIds, limit);
    }

    // ПУТЬ 3: Популярные фильмы (Холодный старт)
    return this.getPopularRecommendations(seenMovieIds, limit);
  }

  private static getSvdRecommendations(userId: number, seenMovieIds: Set<number>, limit: number) {
    const userIdStr = userId.toString();
    const userVector = modelData.userFactors[userIdStr];
    const userBias = modelData.userBias[userIdStr] || 0;
    const globalMean = modelData.globalMean;

    const predictions = [];

    for (const [movieIdStr, itemVector] of Object.entries(modelData.itemFactors)) {
      const movieId = Number(movieIdStr);
      if (seenMovieIds.has(movieId)) continue;

      const itemBias = modelData.itemBias[movieIdStr] || 0;
      
      const dotProduct = userVector.reduce((sum: number, val: number, i: number) => 
        sum + val * (itemVector as number[])[i], 0
      );
      
      let predictedScore = globalMean + userBias + itemBias + dotProduct;
      predictedScore = Math.max(0.5, Math.min(10.0, predictedScore)); 

      // Вычисляем процент совпадения (точность для пользователя)
      const matchPercentage = Math.round((predictedScore / 10) * 100);

      predictions.push({
        movieId,
        title: modelData.movies[movieIdStr]?.title || 'Unknown',
        predictedRating: Number(predictedScore.toFixed(1)), // Округляем до 1 знака (например, 8.4)
        matchPercentage, // В процентах (например, 84)
        method: 'SVD-персонализация'
      });
    }

    return predictions.sort((a, b) => b.predictedRating - a.predictedRating).slice(0, limit);
  }

  private static getContentBasedRecommendations(likedMovieIds: number[], seenMovieIds: Set<number>, limit: number) {
    const genreProfiles = new Map<string, number>();

    for (const movieId of likedMovieIds) {
      const movie = modelData.movies[movieId.toString()];
      if (movie && movie.genres) {
        for (const genre of movie.genres) {
          genreProfiles.set(genre, (genreProfiles.get(genre) || 0) + 1);
        }
      }
    }

    const predictions = [];
    // Находим максимальный возможный скор для нормализации процентов
    const maxPossibleScore = Array.from(genreProfiles.values()).reduce((a, b) => a + b, 0);

    for (const [movieIdStr, movie] of Object.entries(modelData.movies)) {
      const movieId = Number(movieIdStr);
      if (seenMovieIds.has(movieId)) continue;

      let matchScore = 0;
      const m = movie as any;
      
      if (m.genres) {
        for (const genre of m.genres) {
          if (genreProfiles.has(genre)) {
            matchScore += genreProfiles.get(genre)!;
          }
        }
      }

      if (matchScore > 0) {
        const popularityBonus = (modelData.moviePopularity[movieIdStr] || 0) * 0.1;
        const totalScore = matchScore + popularityBonus;
        
        // Синтетический процент совпадения по жанрам
        const basePercent = (matchScore / maxPossibleScore) * 100;
        const matchPercentage = Math.min(99, Math.round(basePercent + popularityBonus));

        predictions.push({
          movieId,
          title: m.title,
          predictedRating: Number(totalScore.toFixed(1)),
          matchPercentage,
          method: 'Контентная фильтрация'
        });
      }
    }

    return predictions.sort((a, b) => b.predictedRating - a.predictedRating).slice(0, limit);
  }

  private static getPopularRecommendations(seenMovieIds: Set<number>, limit: number) {
    const predictions = [];

    for (const [movieIdStr, popScore] of Object.entries(modelData.moviePopularity)) {
      const movieId = Number(movieIdStr);
      if (seenMovieIds.has(movieId)) continue;
      
      const score = popScore as number;
      // Для популярных фильмов точность можно считать относительно максимального рейтинга популярности
      const matchPercentage = Math.min(95, Math.round((score / 10) * 100));

      predictions.push({
        movieId,
        title: modelData.movies[movieIdStr]?.title || 'Unknown',
        predictedRating: Number(score.toFixed(1)),
        matchPercentage,
        method: 'Глобальный топ'
      });
    }

    return predictions.sort((a, b) => b.predictedRating - a.predictedRating).slice(0, limit);
  }
}
