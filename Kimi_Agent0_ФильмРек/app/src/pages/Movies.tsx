import { useState } from "react";
import { useNavigate } from "react-router";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MovieArtwork } from "@/components/MovieArtwork";
import { Film, Star, Calendar, Search, SlidersHorizontal, X } from "lucide-react";
import { motion } from "framer-motion";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const itemAnim = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function Movies() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"rating" | "year" | "title">("rating");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data, isLoading } = trpc.movie.list.useQuery({
    limit: 40,
    search: search || undefined,
    sortBy,
    order,
  });

  const { data: genreList } = trpc.movie.genres.useQuery();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Каталог фильмов</h1>
        <p className="text-slate-400">Исследуйте коллекцию лучших фильмов всех времён</p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по названию..."
            className="pl-10 bg-slate-900/50 border-slate-700/50 text-slate-200 placeholder:text-slate-500 focus:border-amber-500/50"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <Button
          variant="outline"
          onClick={() => setFiltersOpen(!filtersOpen)}
          className="border-slate-700/50 text-slate-300 hover:bg-slate-800"
        >
          <SlidersHorizontal className="w-4 h-4 mr-2" />
          Сортировка
        </Button>
      </div>

      {/* Filter bar */}
      {filtersOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="flex flex-wrap gap-2 mb-6 p-4 rounded-xl bg-slate-900/50 border border-slate-800/60"
        >
          {(["rating", "year", "title"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSortBy(s)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                sortBy === s
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  : "bg-slate-800 text-slate-400 border border-slate-700/50 hover:text-slate-200"
              }`}
            >
              {s === "rating" ? "По рейтингу" : s === "year" ? "По году" : "По названию"}
            </button>
          ))}
          <div className="w-px bg-slate-700 mx-2" />
          {(["desc", "asc"] as const).map((o) => (
            <button
              key={o}
              onClick={() => setOrder(o)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                order === o
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  : "bg-slate-800 text-slate-400 border border-slate-700/50 hover:text-slate-200"
              }`}
            >
              {o === "desc" ? "Убывание" : "Возрастание"}
            </button>
          ))}
        </motion.div>
      )}

      {/* Genre pills */}
      {genreList && genreList.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button className="px-3 py-1 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
            Все
          </button>
          {genreList.map((g) => (
            <button
              key={g.id}
              className="px-3 py-1 rounded-full text-xs font-medium bg-slate-800/80 text-slate-400 border border-slate-700/50 hover:border-slate-600 hover:text-slate-300 transition-all"
            >
              {g.name}
            </button>
          ))}
        </div>
      )}

      {/* Movies Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-[2/3] rounded-xl bg-slate-800 animate-pulse" />
              <div className="h-4 bg-slate-800 rounded animate-pulse w-3/4" />
              <div className="h-3 bg-slate-800 rounded animate-pulse w-1/2" />
            </div>
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4"
        >
          {data.map((movie) => (
            <motion.div
              key={movie.id}
              variants={itemAnim}
              className="group cursor-pointer"
              onClick={() => navigate(`/movies/${movie.id}`)}
            >
              <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-slate-800 shadow-lg group-hover:shadow-2xl group-hover:shadow-amber-500/10 transition-all duration-300">
                <MovieArtwork
                  src={movie.posterUrl}
                  title={movie.title}
                  className="group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-1 rounded-lg">
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  <span className="text-xs font-bold text-white">{movie.rating?.toFixed(1) ?? "-"}</span>
                </div>
                {movie.duration && (
                  <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-1 rounded-lg">
                    <span className="text-xs text-slate-300">{movie.duration} мин</span>
                  </div>
                )}
              </div>
              <div className="mt-2">
                <h3 className="text-sm font-semibold text-slate-200 line-clamp-1 group-hover:text-amber-300 transition-colors">
                  {movie.title}
                </h3>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Calendar className="w-3 h-3 text-slate-500" />
                  <span className="text-xs text-slate-500">{movie.year}</span>
                  {movie.genreNames && movie.genreNames.length > 0 && (
                    <span className="text-xs text-slate-600">{movie.genreNames.slice(0, 2).join(", ")}</span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <div className="text-center py-16">
          <Film className="w-16 h-16 text-slate-700 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-400 mb-2">Фильмы не найдены</h3>
          <p className="text-sm text-slate-500">Попробуйте изменить параметры поиска</p>
        </div>
      )}
    </div>
  );
}
