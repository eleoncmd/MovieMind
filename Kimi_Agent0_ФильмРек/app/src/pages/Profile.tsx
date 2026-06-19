import { useState } from "react";
import { useNavigate } from "react-router";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MovieArtwork } from "@/components/MovieArtwork";
import {
  Star,
  Film,
  Bookmark,
  Sparkles,
  Trash2,
} from "lucide-react";
import { motion } from "framer-motion";

export default function Profile() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth({ redirectOnUnauthenticated: true });
  const utils = trpc.useUtils();
  const [activeTab, setActiveTab] = useState("recommendations");

  const { data: recommendations } = trpc.recommendation.forUser.useQuery(
    { limit: 12 },
    { enabled: isAuthenticated }
  );
  const { data: ratings } = trpc.rating.list.useQuery(
    { limit: 50 },
    { enabled: isAuthenticated }
  );
  const { data: watchlist } = trpc.watchlist.list.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  const deleteRating = trpc.rating.delete.useMutation({
    onSuccess: () => {
      utils.rating.list.invalidate();
      utils.recommendation.forUser.invalidate();
    },
  });

  const removeWatchlist = trpc.watchlist.remove.useMutation({
    onSuccess: () => utils.watchlist.list.invalidate(),
  });

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="animate-pulse space-y-4">
          <div className="w-20 h-20 bg-slate-800 rounded-full mx-auto" />
          <div className="h-6 bg-slate-800 rounded w-40 mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Profile Header */}
      <div className="flex items-center gap-6 mb-10">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-2xl font-bold text-white shadow-xl shadow-amber-500/20">
          {user?.name?.charAt(0) ?? user?.email?.charAt(0) ?? "U"}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">{user?.name ?? "Пользователь"}</h1>
          <p className="text-slate-400">{user?.email ?? ""}</p>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-1 text-sm text-slate-500">
              <Star className="w-4 h-4 text-amber-400" />
              <span>{ratings?.length ?? 0} оценок</span>
            </div>
            <div className="flex items-center gap-1 text-sm text-slate-500">
              <Bookmark className="w-4 h-4 text-emerald-400" />
              <span>{watchlist?.length ?? 0} в списке</span>
            </div>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-900/50 border border-slate-800/60 mb-8">
          <TabsTrigger value="recommendations" className="data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-300">
            <Sparkles className="w-4 h-4 mr-2" />
            Рекомендации
          </TabsTrigger>
          <TabsTrigger value="ratings" className="data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-300">
            <Star className="w-4 h-4 mr-2" />
            Оценки
          </TabsTrigger>
          <TabsTrigger value="watchlist" className="data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-300">
            <Bookmark className="w-4 h-4 mr-2" />
            Список просмотра
          </TabsTrigger>
        </TabsList>

        {/* Recommendations */}
        <TabsContent value="recommendations">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-white mb-1">Персональные рекомендации</h2>
            <p className="text-sm text-slate-400">Подобрано специально для вас на основе ваших оценок</p>
          </div>
          {recommendations && recommendations.length > 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4"
            >
              {recommendations.map((movie) => (
                <div
                  key={movie.id}
                  className="group cursor-pointer"
                  onClick={() => navigate(`/movies/${movie.id}`)}
                >
                  <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-slate-800 shadow-lg group-hover:shadow-2xl group-hover:shadow-violet-500/10 transition-all duration-300">
                    <MovieArtwork
                      src={movie.posterUrl}
                      title={movie.title}
                      className="group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-xs text-violet-300 font-medium">{movie.reason}</p>
                    </div>
                  </div>
                  <div className="mt-2">
                    <h3 className="text-sm font-semibold text-slate-200 line-clamp-1 group-hover:text-amber-300 transition-colors">
                      {movie.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      <span className="text-xs text-slate-400">{movie.rating?.toFixed(1) ?? "-"}</span>
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          ) : (
            <div className="text-center py-16 bg-slate-900/30 rounded-2xl border border-slate-800/60">
              <Sparkles className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-400 mb-2">Пока нет рекомендаций</h3>
              <p className="text-sm text-slate-500 mb-4">Оцените несколько фильмов, чтобы получить персональные рекомендации</p>
              <Button onClick={() => navigate("/movies")} className="bg-amber-500 hover:bg-amber-400">
                <Film className="w-4 h-4 mr-2" />
                Найти фильмы
              </Button>
            </div>
          )}
        </TabsContent>

        {/* Ratings */}
        <TabsContent value="ratings">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-white mb-1">История оценок</h2>
            <p className="text-sm text-slate-400">Все ваши оценки и отзывы</p>
          </div>
          {ratings && ratings.length > 0 ? (
            <div className="space-y-3">
              {ratings.map((r) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-4 p-4 rounded-xl bg-slate-900/50 border border-slate-800/60 hover:border-slate-700/60 transition-all"
                >
                  <div
                    className="w-16 aspect-[2/3] rounded-lg overflow-hidden bg-slate-800 flex-shrink-0 cursor-pointer"
                    onClick={() => navigate(`/movies/${r.movieId}`)}
                  >
                    <MovieArtwork src={r.movie?.posterUrl} title={r.movie?.title ?? "Фильм"} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4
                          className="font-semibold text-slate-200 cursor-pointer hover:text-amber-300 transition-colors"
                          onClick={() => navigate(`/movies/${r.movieId}`)}
                        >
                          {r.movie?.title ?? "Фильм"}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                            <span className="font-bold text-amber-300">{r.score}</span>
                          </div>
                          <span className="text-xs text-slate-500">
                            {new Date(r.createdAt).toLocaleDateString("ru-RU")}
                          </span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteRating.mutate({ movieId: r.movieId })}
                        className="text-slate-500 hover:text-red-400 flex-shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    {r.review && (
                      <p className="text-sm text-slate-400 mt-2 italic">"{r.review}"</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-slate-900/30 rounded-2xl border border-slate-800/60">
              <Star className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-400 mb-2">Нет оценок</h3>
              <p className="text-sm text-slate-500 mb-4">Вы пока не оценили ни одного фильма</p>
              <Button onClick={() => navigate("/movies")} className="bg-amber-500 hover:bg-amber-400">
                <Film className="w-4 h-4 mr-2" />
                Найти фильмы
              </Button>
            </div>
          )}
        </TabsContent>

        {/* Watchlist */}
        <TabsContent value="watchlist">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-white mb-1">Список просмотра</h2>
            <p className="text-sm text-slate-400">Фильмы, которые вы планируете посмотреть</p>
          </div>
          {watchlist && watchlist.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {watchlist.map((w) => (
                <div key={w.id} className="group">
                  <div
                    className="relative aspect-[2/3] rounded-xl overflow-hidden bg-slate-800 shadow-lg cursor-pointer"
                    onClick={() => navigate(`/movies/${w.movieId}`)}
                  >
                    <MovieArtwork
                      src={w.movie?.posterUrl}
                      title={w.movie?.title ?? "Фильм"}
                      className="group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute top-2 left-2">
                      <span className="px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm text-xs text-white capitalize">
                        {w.status === "want_to_watch" ? "Хочу посмотреть" : w.status === "watching" ? "Смотрю" : "Просмотрено"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 flex items-start justify-between">
                    <h3
                      className="text-sm font-semibold text-slate-200 line-clamp-1 cursor-pointer hover:text-amber-300 transition-colors"
                      onClick={() => navigate(`/movies/${w.movieId}`)}
                    >
                      {w.movie?.title ?? "Фильм"}
                    </h3>
                    <button
                      onClick={() => removeWatchlist.mutate({ movieId: w.movieId })}
                      className="text-slate-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-slate-900/30 rounded-2xl border border-slate-800/60">
              <Bookmark className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-400 mb-2">Список пуст</h3>
              <p className="text-sm text-slate-500 mb-4">Добавьте фильмы в список просмотра</p>
              <Button onClick={() => navigate("/movies")} className="bg-amber-500 hover:bg-amber-400">
                <Film className="w-4 h-4 mr-2" />
                Найти фильмы
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
