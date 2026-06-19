import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import {
  Brain,
  Database,
  Shield,
  Zap,
  Layers,
  GitBranch,
  ChevronRight,
  Cpu,
  BarChart3,
  Users,
} from "lucide-react";
import { motion } from "framer-motion";

export default function About() {
  const navigate = useNavigate();

  const features = [
    {
      icon: Brain,
      title: "Гибридный алгоритм",
      desc: "Система комбинирует контентный анализ (по жанрам, актёрам, режиссёрам) и коллаборативную фильтрацию (по поведению похожих пользователей) для максимально точных рекомендаций.",
      color: "from-violet-500 to-fuchsia-500",
    },
    {
      icon: Database,
      title: "База данных фильмов",
      desc: "Обширная коллекция фильмов с метаданными: постеры, описания, актёры, режиссёры, жанры, год выпуска и рейтинги.",
      color: "from-blue-500 to-cyan-500",
    },
    {
      icon: Shield,
      title: "Безопасность",
      desc: "Аутентификация через OAuth 2.0, JWT-сессии, защищённое хранение данных пользователей.",
      color: "from-emerald-500 to-teal-500",
    },
    {
      icon: Zap,
      title: "Быстрый отклик",
      desc: "Оптимизированные SQL-запросы, индексы, кэширование — система мгновенно возвращает результаты даже при большом объёме данных.",
      color: "from-amber-500 to-orange-500",
    },
  ];

  const stack = [
    { name: "React 19", role: "Frontend", icon: Layers },
    { name: "TypeScript", role: "Типизация", icon: Code2 },
    { name: "Tailwind CSS", role: "Стили", icon: Palette },
    { name: "tRPC", role: "API", icon: GitBranch },
    { name: "Drizzle ORM", role: "База данных", icon: Database },
    { name: "PostgreSQL", role: "Хранилище", icon: HardDrive },
    { name: "Hono", role: "Сервер", icon: Zap },
    { name: "Zod", role: "Валидация", icon: Shield },
  ];

  return (
    <div className="pb-16">
      {/* Hero */}
      <div className="relative h-[40vh] overflow-hidden">
        <img src="/about-bg.jpg" alt="Cinema" className="w-full h-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center px-4"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              MovieMind
            </h1>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Интеллектуальная система формирования рекомендаций фильмов на основе пользовательских предпочтений
            </p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-10">
        {/* Main Description */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-8 rounded-2xl bg-slate-900/80 backdrop-blur-sm border border-slate-800/60 mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-4">О проекте</h2>
          <p className="text-slate-300 leading-relaxed mb-4">
            MovieMind — это дипломный проект, представляющий собой полноценную интеллектуальную систему
            рекомендации фильмов. Система анализирует предпочтения пользователей и предлагает персонализированные
            рекомендации на основе сложных алгоритмов машинного обучения.
          </p>
          <p className="text-slate-300 leading-relaxed">
            Архитектура системы построена на современном стеке технологий: React 19 + TypeScript на фронтенде,
            tRPC + Hono + Drizzle ORM на бэкенде, MySQL в качестве реляционной базы данных.
            Это обеспечивает полную типобезопасность API от клиента до базы данных.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {features.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * i }}
              className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800/60 hover:border-slate-700/60 transition-all"
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center shadow-lg mb-4`}>
                <f.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* How Algorithm Works */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-white mb-6">Как работает алгоритм</h2>
          <div className="space-y-4">
            {[
              {
                icon: Cpu,
                title: "1. Контентный анализ",
                desc: "Система анализирует жанры, режиссёров и актёров фильмов, которые пользователь оценил высоко. Затем находит фильмы с похожими характеристиками.",
              },
              {
                icon: Users,
                title: "2. Коллаборативная фильтрация",
                desc: "Система находит пользователей со схожими вкусами и рекомендует фильмы, которые понравились этим пользователям.",
              },
              {
                icon: BarChart3,
                title: "3. Гибридная выборка",
                desc: "Результаты двух подходов объединяются и ранжируются. Если данных недостаточно, система предлагает популярные фильмы.",
              },
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 * i }}
                className="flex gap-4 p-5 rounded-xl bg-slate-900/50 border border-slate-800/60"
              >
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                  <step.icon className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">{step.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Tech Stack */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-white mb-6">Технический стек</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stack.map((tech, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.05 * i }}
                className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/60 text-center hover:border-amber-500/30 transition-all"
              >
                <tech.icon className="w-6 h-6 text-amber-400 mx-auto mb-2" />
                <p className="font-semibold text-white text-sm">{tech.name}</p>
                <p className="text-xs text-slate-500">{tech.role}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <Button
            size="lg"
            onClick={() => navigate("/movies")}
            className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-xl shadow-amber-500/25"
          >
            Попробовать систему
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// Icons for tech stack
function Code2(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
  );
}

function Palette(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>
  );
}

function HardDrive(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/></svg>
  );
}
