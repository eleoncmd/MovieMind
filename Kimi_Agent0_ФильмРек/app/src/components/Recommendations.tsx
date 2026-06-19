import React from 'react';
import { trpc } from '../providers/trpc'; // Fixed import path

interface MovieRecommendation {
  id: number;
  title: string;
  reason?: string;
  recommendationSource?: string;
  predictedScore?: number;
}

interface RecommendationsProps {
  limit?: number;
  className?: string;
}

export function Recommendations({ limit = 10, className = '' }: RecommendationsProps) {
  const { data: recommendations, isLoading, error } = trpc.recommendation.forUser.useQuery({
    limit,
  });

  if (isLoading) {
    return <div className="p-4">Подбираем фильмы</div>;
  }

  if (error) {
    return <div className="p-4 text-red-500">Ошибка: {error.message}</div>;
  }

  if (!recommendations || recommendations.length === 0) {
    return <div className="p-4">Пока нет рекомендаций</div>;
  }

  return (
    <div className={`recommendations-container ${className}`}>
      <h2 className="text-2xl font-bold mb-4" id="rec-heading">Рекомендуем вам</h2>
      <div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
        aria-labelledby="rec-heading"
      >
        {recommendations.map((movie: MovieRecommendation) => (
          <div key={movie.id} className="border rounded-lg p-4 shadow-sm flex flex-col">
            <h3 className="text-lg font-semibold">{movie.title}</h3>
            {movie.reason && (
              <p className="text-sm text-gray-600 mt-2 flex-grow">{movie.reason}</p>
            )}
            <div className="mt-4 flex justify-between items-center">
              {movie.recommendationSource && (
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                  {movie.recommendationSource}
                </span>
              )}
              {movie.predictedScore !== undefined && (
                <span className="font-bold text-green-600">
                  {movie.predictedScore.toFixed(1)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}