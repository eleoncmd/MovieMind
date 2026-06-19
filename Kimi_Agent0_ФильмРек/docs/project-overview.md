# Описание файлов проекта

## app/.env
- Содержит переменные окружения, в том числе `DATABASE_URL` – строку подключения к PostgreSQL (host, port, database, user, password).

## app/scripts/train-recommender.py- Python‑скрипт, обучающий модель рекомендаций (SVD).  - На вход принимает JSON‑файл с данными (ремингируемые `ratings` и `movies`).  
- На выходе генерирует:  
  - `app/models/movie_recommender.pkl` – бинарный pickle‑модель.  
  - `app/models/movie_recommender.json` – JSON‑представление модели (метаданные, параметры).  
  - `app/models/metrics.json` – метрики обучения (RMSE, MAE, Precision@10 и др.).

## app/scripts/movie-seed-data.sql
- SQL‑скрипт, создающий и заполняющий тестовую PostgreSQL‑базу данными из TMDB.  
- Создаёт таблицы: `users`, `movies`, `genres`, `movie_genres`, `ratings`, `views`, `watchlist`, `model_training_samples` и др.  
- Заполняет их ~150 фильмами, 12 демо‑пользователями, рейтингами, жанрами и прочими ссылками.  
- Содержит также вспомогательные представления (`recommendation_training_dataset`, `analytics_*`) и тестовые данные для последующего обучения.

## app/api/kimi/types.ts
- TypeScript‑типы, описывающие структуры запросов и ответов API Kimi (например, `Rating`, `Recommendation`, `User`).  
- Обеспечивает типизацию, автодополнение и проверку корректности данных в клиентском и серверном коде.

---

## Текущий чек‑лист (task_progress)

- [x] Review file purposes  
- [ ] Open DBeaver  
- [ ] Create new PostgreSQL connection  
- [ ] Import `movie-seed-data.sql`  
- [ ] Verify tables  
- [ ] Create separate schema  
- [ ] Ensure `DATABASE_URL` is correct