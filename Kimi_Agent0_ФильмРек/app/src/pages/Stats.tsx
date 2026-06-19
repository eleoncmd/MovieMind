import { useNavigate } from "react-router";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { MovieArtwork } from "@/components/MovieArtwork";
import {
  Star,
  Film,
  TrendingUp,
  BarChart3,
  Users,
  Award,
  ArrowLeft,
} from "lucide-react";
import { motion } from "framer-motion";

export default function Stats() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { data: globalStats } = trpc.rating.globalStats.useQuery();
  const { data: userStats } = trpc.rating.stats.useQuery(undefined, { enabled: isAuthenticated });
  const { data: trending } = trpc.movie.trending.useQuery({ limit: 5 });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="text-slate-400 hover:text-white">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Назад
        </Button>
        <h1 className="text-3xl font-bold text-white">Статистика</h1>
      </div>

      {/* Global Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[
          {
            label: "Всего оценок",
            value: globalStats?.totalRatings ?? 0,
            icon: Star,
            color: "text-amber-400",
            bg: "bg-amber-500/10",
          },
          {
            label: "Средняя оценка",
            value: globalStats?.averageScore?.toFixed(1) ?? "0",
            icon: TrendingUp,
            color: "text-emerald-400",
            bg: "bg-emerald-500/10",
          },
          {
            label: "Фильмов в базе",
            value: trending?.length ? "20+" : "-",
            icon: Film,
            color: "text-blue-400",
            bg: "bg-blue-500/10",
          },
          {
            label: "Пользователей",
            value: "-",
            icon: Users,
            color: "text-violet-400",
            bg: "bg-violet-500/10",
          },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800/60"
          >
            <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center mb-3`}>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <p className="text-2xl font-bold text-white mb-1">{stat.value}</p>
            <p className="text-sm text-slate-400">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {isAuthenticated && userStats && (
        <div className="mb-10">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-400" />
            Ваша статистика
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800/60">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                  <Star className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{userStats.totalRatings}</p>
                  <p className="text-sm text-slate-400">Всего оценок</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">Средняя оценка:</span>
                <span className="text-lg font-bold text-amber-300">{userStats.averageScore}</span>
              </div>
            </div>

            {userStats.highestRated?.movie && (
              <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800/60">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <Award className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Любимый фильм</p>
                  </div>
                </div>
                <p className="font-semibold text-white mb-1">{userStats.highestRated.movie.title}</p>
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span className="font-bold text-amber-300">{userStats.highestRated.score}</span>
                </div>
              </div>
            )}

            {userStats.lowestRated?.movie && (
              <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800/60">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-red-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Не понравился</p>
                  </div>
                </div>
                <p className="font-semibold text-white mb-1">{userStats.lowestRated.movie.title}</p>
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span className="font-bold text-amber-300">{userStats.lowestRated.score}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top Movies */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Film className="w-5 h-5 text-amber-400" />
          Топ-10 фильмов
        </h2>
        <div className="space-y-3">
          {globalStats?.topMovies?.map((movie, i) => (
            <motion.div
              key={movie.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="flex items-center gap-4 p-4 rounded-xl bg-slate-900/50 border border-slate-800/60 hover:border-slate-700/60 transition-all cursor-pointer"
              onClick={() => navigate(`/movies/${movie.id}`)}
            >
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold text-amber-300">#{i + 1}</span>
              </div>
              <div className="w-12 aspect-[2/3] rounded-lg overflow-hidden bg-slate-800 flex-shrink-0">
                <MovieArtwork src={movie.posterUrl} title={movie.title} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-slate-200 truncate">{movie.title}</h4>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-slate-500">{movie.year}</span>
                  <span className="text-xs text-slate-500">{movie.director}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="font-bold text-amber-300">{movie.rating?.toFixed(1)}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
