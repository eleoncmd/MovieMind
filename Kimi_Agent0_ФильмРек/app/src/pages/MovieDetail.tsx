import { useState } from "react";
import { useParams, useNavigate } from "react-router";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { MovieArtwork } from "@/components/MovieArtwork";
import {
  Star,
  Clock,
  Calendar,
  User,
  Film,
  ArrowLeft,
  Bookmark,
  Eye,
  BookmarkCheck,
  TrendingUp,
} from "lucide-react";
import { motion } from "framer-motion";

export default function MovieDetail() {
  const { id } = useParams<{ id: string }>();
  const movieId = Number(id);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [ratingValue, setRatingValue] = useState(7);
  const [reviewText, setReviewText] = useState("");
  const [showReviewForm, setShowReviewForm] = useState(false);

  const utils = trpc.useUtils();
  const { data: movie, isLoading } = trpc.movie.byId.useQuery({ id: movieId });
  const { data: userRating } = trpc.rating.getByMovie.useQuery(
    { movieId },
    { enabled: isAuthenticated }
  );
  const { data: similar } = trpc.recommendation.similarMovies.useQuery({ movieId, limit: 6 });
  const { data: inWatchlist } = trpc.watchlist.getByMovie.useQuery(
    { movieId },
    { enabled: isAuthenticated }
  );

  const rateMutation = trpc.rating.createOrUpdate.useMutation({
    onSuccess: () => {
      utils.rating.getByMovie.invalidate({ movieId });
      utils.rating.list.invalidate();
      utils.recommendation.forUser.invalidate();
      setShowReviewForm(false);
    },
  });

  const deleteRatingMutation = trpc.rating.delete.useMutation({
    onSuccess: () => {
      utils.rating.getByMovie.invalidate({ movieId });
      utils.rating.list.invalidate();
    },
  });

  const watchlistMutation = trpc.watchlist.add.useMutation({
    onSuccess: () => utils.watchlist.getByMovie.invalidate({ movieId }),
  });
  const removeWatchlistMutation = trpc.watchlist.remove.useMutation({
    onSuccess: () => utils.watchlist.getByMovie.invalidate({ movieId }),
  });

  const viewMutation = trpc.movie.recordView.useMutation();

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-800 rounded w-1/3" />
          <div className="h-96 bg-slate-800 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <Film className="w-16 h-16 text-slate-700 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-400 mb-2">Фильм не найден</h2>
        <Button variant="outline" onClick={() => navigate("/movies")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Вернуться к каталогу
        </Button>
      </div>
    );
  }

  const handleRate = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    rateMutation.mutate({ movieId, score: ratingValue, review: reviewText || undefined });
  };

  const handleWatchlist = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (inWatchlist) {
      removeWatchlistMutation.mutate({ movieId });
    } else {
      watchlistMutation.mutate({ movieId, status: "want_to_watch" });
    }
  };

  const handleView = () => {
    if (isAuthenticated) {
      viewMutation.mutate({ movieId });
    }
  };

  return (
    <div className="pb-16">
      {/* Backdrop */}
      <div className="relative h-[50vh] md:h-[60vh] overflow-hidden">
        <MovieArtwork
          src={movie.backdropUrl}
          title={movie.title}
          variant="backdrop"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-transparent to-slate-950/80" />

        <div className="absolute top-4 left-4 sm:left-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="bg-black/40 backdrop-blur-sm text-white hover:bg-black/60"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Назад
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-32 relative z-10">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Poster */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-shrink-0 mx-auto md:mx-0"
          >
            <div className="w-48 md:w-64 aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl shadow-black/50 bg-slate-800">
              <MovieArtwork src={movie.posterUrl} title={movie.title} />
            </div>
          </motion.div>

          {/* Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex-1 min-w-0"
          >
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{movie.title}</h1>
            {movie.originalTitle && movie.originalTitle !== movie.title && (
              <p className="text-slate-500 text-sm mb-4">{movie.originalTitle}</p>
            )}

            <div className="flex flex-wrap items-center gap-4 mb-6">
              <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="text-sm font-bold text-amber-300">{movie.rating?.toFixed(1) ?? "-"}</span>
                <span className="text-xs text-slate-500">/ 10</span>
              </div>
              {movie.year && (
                <div className="flex items-center gap-1.5 text-sm text-slate-400">
                  <Calendar className="w-4 h-4" />
                  {movie.year}
                </div>
              )}
              {movie.duration && (
                <div className="flex items-center gap-1.5 text-sm text-slate-400">
                  <Clock className="w-4 h-4" />
                  {movie.duration} мин
                </div>
              )}
              {movie.director && (
                <div className="flex items-center gap-1.5 text-sm text-slate-400">
                  <User className="w-4 h-4" />
                  {movie.director}
                </div>
              )}
            </div>

            {/* Genres */}
            {movie.genreNames && movie.genreNames.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {movie.genreNames.map((g) => (
                  <span
                    key={g}
                    className="px-3 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700/50"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-3 mb-6">
              <Button
                onClick={handleWatchlist}
                variant={inWatchlist ? "default" : "outline"}
                className={inWatchlist
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/30 hover:bg-amber-500/30"
                  : "border-slate-600 text-slate-300 hover:bg-slate-800"
                }
              >
                {inWatchlist ? <BookmarkCheck className="w-4 h-4 mr-2" /> : <Bookmark className="w-4 h-4 mr-2" />}
                {inWatchlist ? "В списке" : "Буду смотреть"}
              </Button>
              <Button
                variant="outline"
                onClick={handleView}
                className="border-slate-600 text-slate-300 hover:bg-slate-800"
              >
                <Eye className="w-4 h-4 mr-2" />
                Отметить просмотренным
              </Button>
            </div>

            {/* Rating section */}
            {isAuthenticated && (
              <div className="mb-6 p-4 rounded-xl bg-slate-900/50 border border-slate-800/60">
                {userRating ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-300">Ваша оценка</span>
                      <div className="flex items-center gap-2">
                        <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                        <span className="text-lg font-bold text-amber-300">{userRating.score}</span>
                      </div>
                    </div>
                    {userRating.review && (
                      <p className="text-sm text-slate-400 italic">"{userRating.review}"</p>
                    )}
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setRatingValue(userRating.score);
                          setReviewText(userRating.review ?? "");
                          setShowReviewForm(true);
                        }}
                        className="text-slate-400 hover:text-amber-300"
                      >
                        Изменить
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteRatingMutation.mutate({ movieId })}
                        className="text-slate-400 hover:text-red-400"
                      >
                        Удалить
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-slate-300 mb-3">Оцените фильм</p>
                    {!showReviewForm ? (
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <Slider
                            value={[ratingValue]}
                            onValueChange={(v) => setRatingValue(v[0])}
                            min={1}
                            max={10}
                            step={0.5}
                            className="w-40"
                          />
                          <span className="text-lg font-bold text-amber-300 w-10">{ratingValue}</span>
                        </div>
                        <Button size="sm" onClick={() => setShowReviewForm(true)} className="bg-amber-500 hover:bg-amber-400">
                          <Star className="w-4 h-4 mr-1" />
                          Оценить
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                          <span className="text-lg font-bold text-amber-300">{ratingValue}</span>
                        </div>
                        <Textarea
                          value={reviewText}
                          onChange={(e) => setReviewText(e.target.value)}
                          placeholder="Напишите отзыв (необязательно)..."
                          className="bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 min-h-[80px]"
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleRate} className="bg-amber-500 hover:bg-amber-400">
                            Сохранить оценку
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setShowReviewForm(false)}>
                            Отмена
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Description */}
            {movie.description && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Описание</h3>
                <p className="text-slate-300 leading-relaxed">{movie.description}</p>
              </div>
            )}

            {/* Cast */}
            {movie.cast && (
              <div>
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">В ролях</h3>
                <p className="text-slate-300">{movie.cast}</p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Similar Movies */}
        {similar && similar.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-400" />
              Похожие фильмы
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {similar.map((m) => (
                <div
                  key={m.id}
                  className="group cursor-pointer"
                  onClick={() => navigate(`/movies/${m.id}`)}
                >
                  <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-slate-800 shadow-lg group-hover:shadow-amber-500/10 transition-all">
                    <MovieArtwork
                      src={m.posterUrl}
                      title={m.title}
                      className="group-hover:scale-110 transition-transform duration-500"
                    />
                  </div>
                  <h4 className="mt-2 text-sm font-medium text-slate-300 line-clamp-1 group-hover:text-amber-300 transition-colors">
                    {m.title}
                  </h4>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
