import React from 'react';

export interface MovieCardProps {
  movieId: number;
  title: string;
  posterUrl?: string | null;
  predictedRating: number;
  matchPercentage: number;
  method: string;
}

export const MovieCard: React.FC<MovieCardProps> = ({ 
  title, 
  posterUrl, 
  predictedRating, 
  matchPercentage, 
  method 
}) => {
  // Заглушка, если в базе нет ссылки или картинка не загрузилась (404)
  const fallbackImage = 'https://via.placeholder.com/300x450/1f2937/9ca3af?text=Нет+постера';
  console.log(`Фильм: ${title}, Постер: ${posterUrl}`);
  // Выбираем цвет бейджа в зависимости от точности совпадения
  const getBadgeColor = (percent: number) => {
    if (percent >= 85) return 'text-green-400 bg-green-400/10 border-green-400/20';
    if (percent >= 70) return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
    return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
  };

  return (
    <div className="flex flex-col bg-gray-800 rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer border border-gray-700">
      
      {/* Обложка фильма */}
      <div className="relative w-full aspect-[2/3] bg-gray-900">
        
        <img
          // Используем сервис для генерации красивых карточек по названию, если posterUrl пустой
          src={posterUrl && posterUrl.startsWith('http') 
            ? posterUrl 
            : `https://ui-avatars.com/api/?name=${encodeURIComponent(title)}&background=1f2937&color=6b7280&size=500&bold=true`}
          alt={`Постер фильма ${title}`}
          onError={(e) => {
            // Если реальный постер не загрузился (ошибка 404), ставим заглушку с буквами
            e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(title)}&background=1f2937&color=6b7280&size=500&bold=true`;
          }}
          className="w-full h-full object-cover"
          loading="lazy"
        />

        {/* Плашка с оценкой в правом верхнем углу постера */}
        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-sm text-white px-2 py-1 rounded-md text-sm font-bold flex items-center gap-1">
          <span className="text-yellow-500">★</span> {predictedRating}
        </div>
      </div>

      {/* Информация о фильме */}
      <div className="p-4 flex flex-col flex-grow justify-between gap-3">
        {/* Название (обрезается многоточием, если слишком длинное) */}
        <h3 className="text-white font-bold text-lg leading-tight line-clamp-2" title={title}>
          {title}
        </h3>

        <div className="flex flex-col gap-2 mt-auto">
          {/* Бейдж процента совпадения */}
          <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border w-fit ${getBadgeColor(matchPercentage)}`}>
            {matchPercentage}% совпадение
          </div>
          
          {/* Источник рекомендации (SVD / Контент / Топ) */}
          <span className="text-gray-400 text-xs truncate">
            {method}
          </span>
        </div>
      </div>

    </div>
  );
};