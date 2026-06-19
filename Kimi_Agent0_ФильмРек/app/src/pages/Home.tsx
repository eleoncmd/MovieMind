import { useNavigate } from "react-router";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { MovieArtwork } from "@/components/MovieArtwork";
import { Star, TrendingUp, Sparkles, ChevronRight, Play, Calendar, BarChart3 } from "lucide-react";
import { motion } from "framer-motion";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function Home() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { data: trending } = trpc.movie.trending.useQuery({ limit: 8 });
  const { data: recommendations } = trpc.recommendation.forUser.useQuery(
    { limit: 6 },
    { enabled: isAuthenticated }
  );

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/hero-bg.jpg"
            alt="Cinema"
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-transparent to-slate-950/80" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-2xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              Интеллектуальная рекомендательная система
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
              Найдите фильмы{" "}
              <span className="bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent">
                по душе
              </span>
            </h1>
            <p className="text-lg text-slate-400 mb-8 leading-relaxed">
              MovieMind анализирует ваши предпочтения и рекомендует лучшие фильмы.
              Оценивайте, составляйте списки просмотра и открывайте новые кинематографические шедевры.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button
                size="lg"
                onClick={() => navigate("/movies")}
                className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-xl shadow-amber-500/25"
              >
                <Play className="w-5 h-5 mr-2" />
                Исследовать фильмы
              </Button>
              {!isAuthenticated && (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => navigate("/login")}
                  className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  Начать
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Recommendations Section */}
      {isAuthenticated && recommendations && recommendations.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Рекомендации для вас</h2>
                <p className="text-sm text-slate-400">На основе ваших оценок</p>
              </div>
            </div>
            <Button
              variant="ghost"
              onClick={() => navigate("/profile")}
              className="text-slate-400 hover:text-amber-300"
            >
              Все рекомендации
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            {recommendations.map((movie) => (
              <motion.div
                key={movie.id}
                variants={item}
                className="group cursor-pointer"
                onClick={() => navigate(`/movies/${movie.id}`)}
              >
                <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-slate-800 shadow-lg group-hover:shadow-2xl group-hover:shadow-amber-500/10 transition-all duration-300">
                  <MovieArtwork
                    src={movie.posterUrl}
                    title={movie.title}
                    className="group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <p className="text-xs text-amber-300 font-medium">{movie.reason}</p>
                  </div>
                </div>
                <div className="mt-2">
                  <h3 className="text-sm font-semibold text-slate-200 line-clamp-1 group-hover:text-amber-300 transition-colors">
                    {movie.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    <span className="text-xs text-slate-400">{movie.rating?.toFixed(1) ?? "-"}</span>
                    <span className="text-xs text-slate-500">({movie.year})</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </section>
      )}

      {/* Trending Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Топ фильмы</h2>
              <p className="text-sm text-slate-400">По рейтингу пользователей</p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={() => navigate("/movies")}
            className="text-slate-400 hover:text-amber-300"
          >
            Все фильмы
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4"
        >
          {trending?.map((movie) => (
            <motion.div
              key={movie.id}
              variants={item}
              className="group cursor-pointer"
              onClick={() => navigate(`/movies/${movie.id}`)}
            >
              <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-slate-800 shadow-lg group-hover:shadow-2xl group-hover:shadow-amber-500/10 transition-all duration-300">
                <MovieArtwork
                  src={movie.posterUrl}
                  title={movie.title}
                  className="group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-1 rounded-lg">
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  <span className="text-xs font-bold text-white">{movie.rating?.toFixed(1)}</span>
                </div>
              </div>
              <div className="mt-2">
                <h3 className="text-sm font-semibold text-slate-200 line-clamp-1 group-hover:text-amber-300 transition-colors">
                  {movie.title}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <Calendar className="w-3 h-3 text-slate-500" />
                  <span className="text-xs text-slate-500">{movie.year}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Sparkles,
              title: "ИИ-рекомендации",
              desc: "Алгоритмы анализируют ваши оценки и предлагают фильмы, которые точно понравятся",
              color: "from-violet-500 to-fuchsia-500",
              shadow: "shadow-violet-500/20",
            },
            {
              icon: Star,
              title: "История оценок",
              desc: "Сохраняйте все свои оценки и отзывы. Система учитывает каждую вашу реакцию",
              color: "from-amber-500 to-orange-500",
              shadow: "shadow-amber-500/20",
            },
            {
              icon: BarChart3,
              title: "Детальная статистика",
              desc: "Наглядные графики и аналитика ваших кинопредпочтений по жанрам и годам",
              color: "from-emerald-500 to-teal-500",
              shadow: "shadow-emerald-500/20",
            },
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="relative p-6 rounded-2xl border border-slate-800/60 bg-slate-900/50 backdrop-blur-sm hover:border-slate-700/60 transition-all group"
            >
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center shadow-lg ${feature.shadow} mb-4 group-hover:scale-110 transition-transform`}
              >
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{feature.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-white mb-3">Как это работает</h2>
          <p className="text-slate-400">Три простых шага к персональным рекомендациям</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              step: "01",
              title: "Оценивайте фильмы",
              desc: "Ставьте оценки фильмам, которые вы смотрели. Чем больше оценок — тем точнее рекомендации.",
              icon: Star,
            },
            {
              step: "02",
              title: "Анализ предпочтений",
              desc: "Наша система анализирует жанры, актёров, режиссёров и находит закономерности в ваших вкусах.",
              icon: TrendingUp,
            },
            {
              step: "03",
              title: "Персональные рекомендации",
              desc: "Получайте список фильмов, подобранных специально для вас на основе сложных алгоритмов.",
              icon: Sparkles,
            },
          ].map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.2 }}
              className="relative text-center"
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/20 flex items-center justify-center mb-4">
                <s.icon className="w-8 h-8 text-amber-400" />
              </div>
              <span className="text-4xl font-black text-slate-800 absolute top-0 left-1/2 -translate-x-1/2 -z-10">
                {s.step}
              </span>
              <h3 className="text-lg font-bold text-white mb-2">{s.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-2xl overflow-hidden">
          <img
            src="/about-bg.jpg"
            alt="Movies"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/80" />
          <div className="relative py-16 px-8 md:px-16 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-8">
            <div>
              <h2 className="text-3xl font-bold text-white mb-3">
                Готовы найти свой следующий любимый фильм?
              </h2>
              <p className="text-slate-400 max-w-lg">
                Присоединяйтесь к MovieMind и откройте для себя мир кино, который идеально подходит именно вам.
              </p>
            </div>
            <Button
              size="lg"
              onClick={() => navigate(isAuthenticated ? "/movies" : "/login")}
              className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-xl shadow-amber-500/25 whitespace-nowrap"
            >
              {isAuthenticated ? "Исследовать" : "Начать бесплатно"}
              <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
