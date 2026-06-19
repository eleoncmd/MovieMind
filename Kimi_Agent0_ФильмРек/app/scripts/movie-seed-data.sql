-- MovieMind PostgreSQL seed script
-- Run this in DBeaver after connecting to the target PostgreSQL database.
-- The script recreates demo tables, loads 150 movies, demo users, actions,
-- ratings, watch history, and recommendation-training data.

SET client_encoding = 'UTF8';

BEGIN;

DROP VIEW IF EXISTS recommendation_training_dataset;
DROP VIEW IF EXISTS analytics_user_genre_matrix;
DROP VIEW IF EXISTS analytics_movie_popularity;

DROP TABLE IF EXISTS recommendation_feedback CASCADE;
DROP TABLE IF EXISTS recommendation_logs CASCADE;
DROP TABLE IF EXISTS model_training_samples CASCADE;
DROP TABLE IF EXISTS user_movie_features CASCADE;
DROP TABLE IF EXISTS user_events CASCADE;
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS user_genre_preferences CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;
DROP TABLE IF EXISTS views CASCADE;
DROP TABLE IF EXISTS watchlist CASCADE;
DROP TABLE IF EXISTS ratings CASCADE;
DROP TABLE IF EXISTS movie_genres CASCADE;
DROP TABLE IF EXISTS movies CASCADE;
DROP TABLE IF EXISTS genres CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  "unionId" VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255),
  email VARCHAR(320) UNIQUE,
  avatar TEXT,
  "passwordHash" TEXT,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  "registrationSource" VARCHAR(50) NOT NULL DEFAULT 'local',
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "lastSignInAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE genres (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE movies (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  "originalTitle" VARCHAR(255),
  description TEXT,
  "posterUrl" VARCHAR(500),
  "backdropUrl" VARCHAR(500),
  year INTEGER,
  duration INTEGER,
  director VARCHAR(255),
  "cast" TEXT,
  rating REAL,
  "ratingCount" INTEGER NOT NULL DEFAULT 0,
  "imdbId" VARCHAR(50) UNIQUE,
  "tmdbId" INTEGER,
  country VARCHAR(100),
  language VARCHAR(20) NOT NULL DEFAULT 'en',
  "ageRating" VARCHAR(20),
  keywords TEXT[],
  popularity REAL NOT NULL DEFAULT 0,
  "releaseDate" DATE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE movie_genres (
  "movieId" INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  "genreId" INTEGER NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
  PRIMARY KEY ("movieId", "genreId")
);

CREATE TABLE ratings (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "movieId" INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  score REAL NOT NULL CHECK (score >= 0.5 AND score <= 10),
  review TEXT,
  source VARCHAR(50) NOT NULL DEFAULT 'app',
  confidence REAL NOT NULL DEFAULT 1.0,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE ("userId", "movieId")
);

CREATE TABLE watchlist (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "movieId" INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL DEFAULT 'want_to_watch',
  priority INTEGER NOT NULL DEFAULT 3,
  notes TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE ("userId", "movieId")
);

CREATE TABLE views (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "movieId" INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  "viewedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "watchSeconds" INTEGER NOT NULL DEFAULT 0,
  progress REAL NOT NULL DEFAULT 0,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  "deviceType" VARCHAR(50),
  source VARCHAR(50),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE user_profiles (
  "userId" INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  "birthYear" INTEGER CHECK ("birthYear" BETWEEN 1900 AND 2100),
  gender VARCHAR(30),
  country VARCHAR(100),
  city VARCHAR(100),
  language VARCHAR(20) NOT NULL DEFAULT 'ru',
  timezone VARCHAR(50) NOT NULL DEFAULT 'Europe/Moscow',
  "preferredRuntimeMin" INTEGER,
  "preferredRuntimeMax" INTEGER,
  "contentMaturity" VARCHAR(30) NOT NULL DEFAULT 'adult',
  "onboardingCompleted" BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE user_genre_preferences (
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "genreId" INTEGER NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
  weight REAL NOT NULL CHECK (weight >= 0 AND weight <= 1),
  source VARCHAR(50) NOT NULL DEFAULT 'implicit',
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY ("userId", "genreId")
);

CREATE TABLE user_sessions (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "sessionKey" VARCHAR(120) UNIQUE,
  "startedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "endedAt" TIMESTAMP,
  "ipAddress" VARCHAR(64),
  "userAgent" TEXT,
  "deviceType" VARCHAR(50),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE user_events (
  id BIGSERIAL PRIMARY KEY,
  "eventKey" VARCHAR(160) UNIQUE,
  "userId" INTEGER REFERENCES users(id) ON DELETE SET NULL,
  "sessionId" INTEGER REFERENCES user_sessions(id) ON DELETE SET NULL,
  "movieId" INTEGER REFERENCES movies(id) ON DELETE SET NULL,
  "eventType" VARCHAR(50) NOT NULL,
  "eventWeight" REAL NOT NULL DEFAULT 1,
  source VARCHAR(80),
  "searchQuery" TEXT,
  position INTEGER,
  "dwellSeconds" INTEGER,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE recommendation_logs (
  id BIGSERIAL PRIMARY KEY,
  "recommendationKey" VARCHAR(180) UNIQUE,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "movieId" INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  algorithm VARCHAR(80) NOT NULL,
  score REAL NOT NULL,
  rank INTEGER NOT NULL,
  reason TEXT,
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "clickedAt" TIMESTAMP
);

CREATE TABLE recommendation_feedback (
  id BIGSERIAL PRIMARY KEY,
  "recommendationId" BIGINT NOT NULL REFERENCES recommendation_logs(id) ON DELETE CASCADE,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "movieId" INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  "feedbackType" VARCHAR(50) NOT NULL,
  value REAL,
  comment TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE user_movie_features (
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "movieId" INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  "ratingScore" REAL,
  "viewCount" INTEGER NOT NULL DEFAULT 0,
  "watchSeconds" INTEGER NOT NULL DEFAULT 0,
  "completionRate" REAL NOT NULL DEFAULT 0,
  "isLiked" BOOLEAN NOT NULL DEFAULT FALSE,
  "isDisliked" BOOLEAN NOT NULL DEFAULT FALSE,
  "inWatchlist" BOOLEAN NOT NULL DEFAULT FALSE,
  "lastEventAt" TIMESTAMP,
  "featureVector" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY ("userId", "movieId")
);

CREATE TABLE model_training_samples (
  id BIGSERIAL PRIMARY KEY,
  "sampleKey" VARCHAR(180) UNIQUE,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "movieId" INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  label INTEGER NOT NULL CHECK (label IN (0, 1)),
  "targetScore" REAL,
  "sampleWeight" REAL NOT NULL DEFAULT 1,
  split VARCHAR(20) NOT NULL DEFAULT 'train',
  features JSONB NOT NULL DEFAULT '{}'::jsonb,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX movies_year_idx ON movies(year);
CREATE INDEX movies_title_idx ON movies(title);
CREATE INDEX movies_rating_idx ON movies(rating DESC);
CREATE INDEX ratings_user_idx ON ratings("userId");
CREATE INDEX ratings_movie_idx ON ratings("movieId");
CREATE INDEX views_user_idx ON views("userId");
CREATE INDEX user_events_user_created_idx ON user_events("userId", "createdAt" DESC);
CREATE INDEX recommendation_logs_user_created_idx ON recommendation_logs("userId", "createdAt" DESC);
CREATE INDEX model_training_samples_split_idx ON model_training_samples(split);

INSERT INTO genres(name) VALUES
  ('Драма'), ('Криминал'), ('Боевик'), ('Романтика'), ('Комедия'),
  ('Фантастика'), ('Триллер'), ('Приключения'), ('Биография'), ('История'),
  ('Фэнтези'), ('Мультфильм'), ('Ужасы'), ('Мистика'), ('Семейный'),
  ('Военный'), ('Детектив'), ('Музыка'), ('Спорт'), ('Вестерн'), ('Документальный');

CREATE TEMP TABLE tmp_seed_movies AS
WITH raw_movies(raw) AS (
  VALUES
  ('Побег из Шоушенка|The Shawshank Redemption|1994|142|Фрэнк Дарабонт|Тим Роббинс, Морган Фриман|9.3|Драма'),
  ('Крёстный отец|The Godfather|1972|175|Фрэнсис Форд Коппола|Марлон Брандо, Аль Пачино|9.2|Драма,Криминал'),
  ('Тёмный рыцарь|The Dark Knight|2008|152|Кристофер Нолан|Кристиан Бейл, Хит Леджер|9.0|Боевик,Криминал,Драма'),
  ('Начало|Inception|2010|148|Кристофер Нолан|Леонардо ДиКаприо, Джозеф Гордон-Левитт|8.8|Фантастика,Триллер,Боевик'),
  ('Интерстеллар|Interstellar|2014|169|Кристофер Нолан|Мэттью Макконахи, Энн Хэтэуэй|8.7|Фантастика,Драма,Приключения'),
  ('Форрест Гамп|Forrest Gump|1994|142|Роберт Земекис|Том Хэнкс, Робин Райт|8.8|Драма,Романтика,Комедия'),
  ('Матрица|The Matrix|1999|136|Лана Вачовски, Лилли Вачовски|Киану Ривз, Лоренс Фишбёрн|8.7|Фантастика,Боевик'),
  ('Криминальное чтиво|Pulp Fiction|1994|154|Квентин Тарантино|Джон Траволта, Сэмюэл Л. Джексон|8.9|Криминал,Драма'),
  ('Бойцовский клуб|Fight Club|1999|139|Дэвид Финчер|Брэд Питт, Эдвард Нортон|8.8|Драма,Триллер'),
  ('Славные парни|Goodfellas|1990|146|Мартин Скорсезе|Роберт Де Ниро, Рэй Лиотта|8.7|Криминал,Драма,Биография'),
  ('Список Шиндлера|Schindler''s List|1993|195|Стивен Спилберг|Лиам Нисон, Бен Кингсли|9.0|Драма,Биография,История'),
  ('Властелин колец: Братство кольца|The Lord of the Rings: The Fellowship of the Ring|2001|178|Питер Джексон|Элайджа Вуд, Иэн Маккеллен|8.8|Фэнтези,Приключения,Драма'),
  ('Властелин колец: Две крепости|The Lord of the Rings: The Two Towers|2002|179|Питер Джексон|Элайджа Вуд, Вигго Мортенсен|8.8|Фэнтези,Приключения,Драма'),
  ('Властелин колец: Возвращение короля|The Lord of the Rings: The Return of the King|2003|201|Питер Джексон|Элайджа Вуд, Вигго Мортенсен|9.0|Фэнтези,Приключения,Драма'),
  ('Звёздные войны: Новая надежда|Star Wars: A New Hope|1977|121|Джордж Лукас|Марк Хэмилл, Харрисон Форд|8.6|Фантастика,Приключения,Боевик'),
  ('Звёздные войны: Империя наносит ответный удар|Star Wars: The Empire Strikes Back|1980|124|Ирвин Кершнер|Марк Хэмилл, Харрисон Форд|8.7|Фантастика,Приключения,Боевик'),
  ('Звёздные войны: Возвращение джедая|Star Wars: Return of the Jedi|1983|131|Ричард Маркуанд|Марк Хэмилл, Кэрри Фишер|8.3|Фантастика,Приключения,Боевик'),
  ('Дюна|Dune|2021|155|Дени Вильнёв|Тимоти Шаламе, Ребекка Фергюсон|8.0|Фантастика,Приключения,Драма'),
  ('Дюна: Часть вторая|Dune: Part Two|2024|166|Дени Вильнёв|Тимоти Шаламе, Зендея|8.5|Фантастика,Приключения,Драма'),
  ('Оппенгеймер|Oppenheimer|2023|180|Кристофер Нолан|Киллиан Мёрфи, Эмили Блант|8.4|Драма,Биография,История'),
  ('Барби|Barbie|2023|114|Грета Гервиг|Марго Робби, Райан Гослинг|6.8|Комедия,Фэнтези,Приключения'),
  ('Джокер|Joker|2019|122|Тодд Филлипс|Хоакин Феникс, Роберт Де Ниро|8.4|Драма,Криминал,Триллер'),
  ('Гладиатор|Gladiator|2000|155|Ридли Скотт|Рассел Кроу, Хоакин Феникс|8.5|Боевик,Драма,Приключения'),
  ('Титаник|Titanic|1997|194|Джеймс Кэмерон|Леонардо ДиКаприо, Кейт Уинслет|7.9|Драма,Романтика'),
  ('Аватар|Avatar|2009|162|Джеймс Кэмерон|Сэм Уортингтон, Зои Салдана|7.9|Фантастика,Приключения,Боевик'),
  ('Аватар: Путь воды|Avatar: The Way of Water|2022|192|Джеймс Кэмерон|Сэм Уортингтон, Зои Салдана|7.6|Фантастика,Приключения,Боевик'),
  ('Мстители: Финал|Avengers: Endgame|2019|181|Энтони Руссо, Джо Руссо|Роберт Дауни мл., Крис Эванс|8.4|Боевик,Фантастика,Приключения'),
  ('Мстители: Война бесконечности|Avengers: Infinity War|2018|149|Энтони Руссо, Джо Руссо|Роберт Дауни мл., Крис Хемсворт|8.4|Боевик,Фантастика,Приключения'),
  ('Железный человек|Iron Man|2008|126|Джон Фавро|Роберт Дауни мл., Гвинет Пэлтроу|7.9|Боевик,Фантастика'),
  ('Человек-паук: Через вселенные|Spider-Man: Into the Spider-Verse|2018|117|Боб Персичетти, Питер Рэмзи|Шамик Мур, Джейк Джонсон|8.4|Мультфильм,Боевик,Фантастика'),
  ('Человек-паук: Паутина вселенных|Spider-Man: Across the Spider-Verse|2023|140|Жоаким Душ Сантуш, Кемп Пауэрс|Шамик Мур, Хейли Стайнфелд|8.6|Мультфильм,Боевик,Фантастика'),
  ('Король Лев|The Lion King|1994|88|Роджер Аллерс, Роб Минкофф|Мэттью Бродерик, Джеймс Эрл Джонс|8.5|Мультфильм,Драма,Семейный'),
  ('Тайна Коко|Coco|2017|105|Ли Анкрич|Энтони Гонсалес, Гаэль Гарсия Берналь|8.4|Мультфильм,Семейный,Фэнтези'),
  ('Унесённые призраками|Spirited Away|2001|125|Хаяо Миядзаки|Руми Хиираги, Мию Ирино|8.6|Мультфильм,Фэнтези,Приключения'),
  ('Твоё имя|Your Name|2016|106|Макото Синкай|Рюносукэ Камики, Монэ Камисираиси|8.4|Мультфильм,Романтика,Фэнтези'),
  ('ВАЛЛ-И|WALL-E|2008|98|Эндрю Стэнтон|Бен Бёртт, Элиза Найт|8.4|Мультфильм,Фантастика,Семейный'),
  ('Вверх|Up|2009|96|Пит Доктер|Эдвард Эснер, Джордан Нагаи|8.3|Мультфильм,Семейный,Приключения'),
  ('История игрушек|Toy Story|1995|81|Джон Лассетер|Том Хэнкс, Тим Аллен|8.3|Мультфильм,Комедия,Семейный'),
  ('В поисках Немо|Finding Nemo|2003|100|Эндрю Стэнтон|Альберт Брукс, Эллен Дедженерес|8.2|Мультфильм,Приключения,Семейный'),
  ('Рататуй|Ratatouille|2007|111|Брэд Бёрд|Пэттон Освальт, Иэн Холм|8.1|Мультфильм,Комедия,Семейный'),
  ('Головоломка|Inside Out|2015|95|Пит Доктер|Эми Полер, Филлис Смит|8.1|Мультфильм,Комедия,Семейный'),
  ('Душа|Soul|2020|100|Пит Доктер, Кемп Пауэрс|Джейми Фокс, Тина Фей|8.0|Мультфильм,Комедия,Семейный,Музыка'),
  ('Шрек|Shrek|2001|90|Эндрю Адамсон, Вики Дженсон|Майк Майерс, Эдди Мёрфи|7.9|Мультфильм,Комедия,Фэнтези'),
  ('Корпорация монстров|Monsters, Inc.|2001|92|Пит Доктер, Дэвид Силверман|Джон Гудман, Билли Кристал|8.1|Мультфильм,Комедия,Семейный'),
  ('Суперсемейка|The Incredibles|2004|115|Брэд Бёрд|Крейг Т. Нельсон, Холли Хантер|8.0|Мультфильм,Боевик,Семейный'),
  ('Парк Юрского периода|Jurassic Park|1993|127|Стивен Спилберг|Сэм Нилл, Лора Дерн|8.2|Приключения,Фантастика,Триллер'),
  ('Назад в будущее|Back to the Future|1985|116|Роберт Земекис|Майкл Дж. Фокс, Кристофер Ллойд|8.5|Фантастика,Комедия,Приключения'),
  ('Терминатор 2: Судный день|Terminator 2: Judgment Day|1991|137|Джеймс Кэмерон|Арнольд Шварценеггер, Линда Хэмилтон|8.6|Фантастика,Боевик,Триллер'),
  ('Чужой|Alien|1979|117|Ридли Скотт|Сигурни Уивер, Том Скеррит|8.5|Ужасы,Фантастика,Триллер'),
  ('Чужие|Aliens|1986|137|Джеймс Кэмерон|Сигурни Уивер, Майкл Бин|8.4|Боевик,Фантастика,Ужасы'),
  ('Бегущий по лезвию|Blade Runner|1982|117|Ридли Скотт|Харрисон Форд, Рутгер Хауэр|8.1|Фантастика,Триллер,Драма'),
  ('Бегущий по лезвию 2049|Blade Runner 2049|2017|164|Дени Вильнёв|Райан Гослинг, Харрисон Форд|8.0|Фантастика,Триллер,Драма'),
  ('Прибытие|Arrival|2016|116|Дени Вильнёв|Эми Адамс, Джереми Реннер|7.9|Фантастика,Драма,Мистика'),
  ('Марсианин|The Martian|2015|144|Ридли Скотт|Мэтт Дэймон, Джессика Честейн|8.0|Фантастика,Приключения,Драма'),
  ('Гравитация|Gravity|2013|91|Альфонсо Куарон|Сандра Буллок, Джордж Клуни|7.7|Фантастика,Триллер,Драма'),
  ('Безумный Макс: Дорога ярости|Mad Max: Fury Road|2015|120|Джордж Миллер|Том Харди, Шарлиз Терон|8.1|Боевик,Фантастика,Приключения'),
  ('Грань будущего|Edge of Tomorrow|2014|113|Даг Лайман|Том Круз, Эмили Блант|7.9|Фантастика,Боевик,Приключения'),
  ('Шоу Трумана|The Truman Show|1998|103|Питер Уир|Джим Керри, Лора Линни|8.2|Драма,Комедия,Фантастика'),
  ('Вечное сияние чистого разума|Eternal Sunshine of the Spotless Mind|2004|108|Мишель Гондри|Джим Керри, Кейт Уинслет|8.3|Драма,Романтика,Фантастика'),
  ('Ла-Ла Ленд|La La Land|2016|128|Дэмьен Шазелл|Райан Гослинг, Эмма Стоун|8.0|Романтика,Драма,Музыка'),
  ('Амели|Amelie|2001|122|Жан-Пьер Жёне|Одри Тоту, Матьё Кассовиц|8.3|Комедия,Романтика'),
  ('1+1|Intouchables|2011|112|Оливье Накаш, Эрик Толедано|Франсуа Клюзе, Омар Си|8.5|Драма,Комедия,Биография'),
  ('Паразиты|Parasite|2019|132|Пон Джун-хо|Сон Кан-хо, Чхве У-щик|8.5|Триллер,Драма,Комедия'),
  ('Отступники|The Departed|2006|151|Мартин Скорсезе|Леонардо ДиКаприо, Мэтт Дэймон|8.5|Криминал,Триллер,Драма'),
  ('Одержимость|Whiplash|2014|106|Дэмьен Шазелл|Майлз Теллер, Дж. К. Симмонс|8.5|Драма,Музыка'),
  ('Престиж|The Prestige|2006|130|Кристофер Нолан|Хью Джекман, Кристиан Бейл|8.5|Драма,Триллер,Мистика'),
  ('Помни|Memento|2000|113|Кристофер Нолан|Гай Пирс, Кэрри-Энн Мосс|8.4|Триллер,Мистика,Драма'),
  ('Семь|Se7en|1995|127|Дэвид Финчер|Брэд Питт, Морган Фриман|8.6|Триллер,Криминал,Мистика'),
  ('Молчание ягнят|The Silence of the Lambs|1991|118|Джонатан Демми|Джоди Фостер, Энтони Хопкинс|8.6|Триллер,Криминал,Драма'),
  ('Остров проклятых|Shutter Island|2010|138|Мартин Скорсезе|Леонардо ДиКаприо, Марк Руффало|8.2|Триллер,Мистика,Драма'),
  ('Исчезнувшая|Gone Girl|2014|149|Дэвид Финчер|Бен Аффлек, Розамунд Пайк|8.1|Триллер,Драма,Криминал'),
  ('Пленницы|Prisoners|2013|153|Дени Вильнёв|Хью Джекман, Джейк Джилленхол|8.2|Триллер,Криминал,Драма'),
  ('Старикам тут не место|No Country for Old Men|2007|122|Итан Коэн, Джоэл Коэн|Томми Ли Джонс, Хавьер Бардем|8.2|Криминал,Триллер,Драма'),
  ('Нефть|There Will Be Blood|2007|158|Пол Томас Андерсон|Дэниел Дэй-Льюис, Пол Дано|8.2|Драма,История'),
  ('Джанго освобождённый|Django Unchained|2012|165|Квентин Тарантино|Джейми Фокс, Кристоф Вальц|8.5|Драма,Вестерн,Криминал'),
  ('Бесславные ублюдки|Inglourious Basterds|2009|153|Квентин Тарантино|Брэд Питт, Кристоф Вальц|8.4|Приключения,Драма,Военный'),
  ('Однажды в... Голливуде|Once Upon a Time in Hollywood|2019|161|Квентин Тарантино|Леонардо ДиКаприо, Брэд Питт|7.6|Комедия,Драма,История'),
  ('Зелёная миля|The Green Mile|1999|189|Фрэнк Дарабонт|Том Хэнкс, Майкл Кларк Дункан|8.6|Драма,Криминал,Фэнтези'),
  ('Спасти рядового Райана|Saving Private Ryan|1998|169|Стивен Спилберг|Том Хэнкс, Мэтт Дэймон|8.6|Драма,Военный,Боевик'),
  ('1917|1917|2019|119|Сэм Мендес|Джордж Маккей, Дин-Чарльз Чепмен|8.2|Драма,Военный,История'),
  ('Пианист|The Pianist|2002|150|Роман Полански|Эдриан Броуди, Томас Кречман|8.5|Драма,Биография,Военный'),
  ('Храброе сердце|Braveheart|1995|178|Мэл Гибсон|Мэл Гибсон, Софи Марсо|8.3|Драма,История,Военный'),
  ('Выживший|The Revenant|2015|156|Алехандро Гонсалес Иньярриту|Леонардо ДиКаприо, Том Харди|8.0|Приключения,Драма,История'),
  ('Социальная сеть|The Social Network|2010|120|Дэвид Финчер|Джесси Айзенберг, Эндрю Гарфилд|7.8|Драма,Биография'),
  ('Игра в имитацию|The Imitation Game|2014|114|Мортен Тильдум|Бенедикт Камбербэтч, Кира Найтли|8.0|Биография,Драма,История'),
  ('Игры разума|A Beautiful Mind|2001|135|Рон Ховард|Рассел Кроу, Дженнифер Коннелли|8.2|Биография,Драма'),
  ('Поймай меня, если сможешь|Catch Me If You Can|2002|141|Стивен Спилберг|Леонардо ДиКаприо, Том Хэнкс|8.1|Криминал,Биография,Драма'),
  ('Она|Her|2013|126|Спайк Джонз|Хоакин Феникс, Скарлетт Йоханссон|8.0|Романтика,Драма,Фантастика'),
  ('Из машины|Ex Machina|2014|108|Алекс Гарленд|Алисия Викандер, Донал Глисон|7.7|Фантастика,Триллер,Драма'),
  ('Отель Гранд Будапешт|The Grand Budapest Hotel|2014|99|Уэс Андерсон|Рэйф Файнс, Тони Револори|8.1|Комедия,Приключения,Драма'),
  ('Королевство полной луны|Moonrise Kingdom|2012|94|Уэс Андерсон|Джаред Гилман, Кара Хэйуорд|7.8|Комедия,Романтика,Приключения'),
  ('Большой Лебовски|The Big Lebowski|1998|117|Джоэл Коэн, Итан Коэн|Джефф Бриджес, Джон Гудман|8.1|Комедия,Криминал'),
  ('Фарго|Fargo|1996|98|Джоэл Коэн, Итан Коэн|Фрэнсис Макдорманд, Уильям Х. Мэйси|8.1|Криминал,Драма,Комедия'),
  ('Подозрительные лица|The Usual Suspects|1995|106|Брайан Сингер|Кевин Спейси, Гэбриел Бирн|8.5|Криминал,Триллер,Мистика'),
  ('Леон|Leon: The Professional|1994|110|Люк Бессон|Жан Рено, Натали Портман|8.5|Криминал,Драма,Боевик'),
  ('Олдбой|Oldboy|2003|120|Пак Чхан-ук|Чхве Мин-сик, Ю Джи-тхэ|8.3|Триллер,Драма,Мистика'),
  ('Город Бога|City of God|2002|130|Фернанду Мейреллиш, Катя Лунд|Александри Родригис, Леандру Фирмину|8.6|Криминал,Драма'),
  ('Реквием по мечте|Requiem for a Dream|2000|102|Даррен Аронофски|Эллен Бёрстин, Джаред Лето|8.3|Драма,Мистика'),
  ('Чёрный лебедь|Black Swan|2010|108|Даррен Аронофски|Натали Портман, Мила Кунис|8.0|Драма,Триллер,Мистика'),
  ('Лабиринт Фавна|Pan''s Labyrinth|2006|118|Гильермо дель Торо|Ивана Бакеро, Серхи Лопес|8.2|Фэнтези,Драма,История'),
  ('Гарри Поттер и узник Азкабана|Harry Potter and the Prisoner of Azkaban|2004|142|Альфонсо Куарон|Дэниел Рэдклифф, Эмма Уотсон|7.9|Фэнтези,Приключения,Семейный'),
  ('Пираты Карибского моря: Проклятие Чёрной жемчужины|Pirates of the Caribbean: The Curse of the Black Pearl|2003|143|Гор Вербински|Джонни Депп, Орландо Блум|8.1|Приключения,Фэнтези,Боевик'),
  ('Шестое чувство|The Sixth Sense|1999|107|М. Найт Шьямалан|Брюс Уиллис, Хэйли Джоэл Осмент|8.2|Мистика,Триллер,Драма'),
  ('Нечто|The Thing|1982|109|Джон Карпентер|Курт Рассел, Кит Дэвид|8.2|Ужасы,Мистика,Фантастика'),
  ('Прочь|Get Out|2017|104|Джордан Пил|Дэниэл Калуя, Эллисон Уильямс|7.8|Ужасы,Триллер,Мистика'),
  ('Тихое место|A Quiet Place|2018|90|Джон Красински|Эмили Блант, Миллисент Симмондс|7.5|Ужасы,Триллер,Драма'),
  ('Заклятие|The Conjuring|2013|112|Джеймс Ван|Вера Фармига, Патрик Уилсон|7.5|Ужасы,Мистика,Триллер'),
  ('Оно|It|2017|135|Андрес Мускетти|Билл Скарсгард, Джейден Мартелл|7.3|Ужасы,Мистика,Драма'),
  ('Сияние|The Shining|1980|146|Стэнли Кубрик|Джек Николсон, Шелли Дювалл|8.4|Ужасы,Триллер,Драма'),
  ('Изгоняющий дьявола|The Exorcist|1973|122|Уильям Фридкин|Эллен Бёрстин, Макс фон Сюдов|8.1|Ужасы,Мистика'),
  ('Психо|Psycho|1960|109|Альфред Хичкок|Энтони Перкинс, Джанет Ли|8.5|Ужасы,Триллер,Мистика'),
  ('Челюсти|Jaws|1975|124|Стивен Спилберг|Рой Шайдер, Роберт Шоу|8.1|Триллер,Ужасы,Приключения'),
  ('Дневник памяти|The Notebook|2004|123|Ник Кассаветис|Райан Гослинг, Рэйчел Макадамс|7.8|Романтика,Драма'),
  ('Гордость и предубеждение|Pride & Prejudice|2005|129|Джо Райт|Кира Найтли, Мэттью Макфэдьен|7.8|Романтика,Драма'),
  ('Перед рассветом|Before Sunrise|1995|101|Ричард Линклейтер|Итан Хоук, Жюли Дельпи|8.1|Романтика,Драма'),
  ('Перед закатом|Before Sunset|2004|80|Ричард Линклейтер|Итан Хоук, Жюли Дельпи|8.1|Романтика,Драма'),
  ('Касабланка|Casablanca|1942|102|Майкл Кёртиц|Хамфри Богарт, Ингрид Бергман|8.5|Романтика,Драма,Военный'),
  ('Римские каникулы|Roman Holiday|1953|118|Уильям Уайлер|Одри Хепбёрн, Грегори Пек|8.0|Романтика,Комедия'),
  ('День сурка|Groundhog Day|1993|101|Гарольд Рэмис|Билл Мюррей, Энди Макдауэлл|8.0|Комедия,Романтика,Фантастика'),
  ('Мальчишник в Вегасе|The Hangover|2009|100|Тодд Филлипс|Брэдли Купер, Зак Галифианакис|7.7|Комедия'),
  ('SuperПерцы|Superbad|2007|113|Грег Моттола|Джона Хилл, Майкл Сера|7.6|Комедия'),
  ('Волк с Уолл-стрит|The Wolf of Wall Street|2013|180|Мартин Скорсезе|Леонардо ДиКаприо, Джона Хилл|8.2|Биография,Комедия,Криминал'),
  ('Игра на понижение|The Big Short|2015|130|Адам Маккей|Кристиан Бейл, Стив Карелл|7.8|Биография,Комедия,Драма'),
  ('Человек, который изменил всё|Moneyball|2011|133|Беннетт Миллер|Брэд Питт, Джона Хилл|7.6|Биография,Драма,Спорт'),
  ('Ford против Ferrari|Ford v Ferrari|2019|152|Джеймс Мэнголд|Мэтт Дэймон, Кристиан Бейл|8.1|Биография,Драма,Спорт'),
  ('Король говорит!|The King''s Speech|2010|118|Том Хупер|Колин Фёрт, Джеффри Раш|8.0|Биография,Драма,История'),
  ('Миллионер из трущоб|Slumdog Millionaire|2008|120|Дэнни Бойл|Дев Патель, Фрида Пинто|8.0|Драма,Романтика'),
  ('Жизнь Пи|Life of Pi|2012|127|Энг Ли|Сурадж Шарма, Ирфан Хан|7.9|Приключения,Драма,Фэнтези'),
  ('Загадочная история Бенджамина Баттона|The Curious Case of Benjamin Button|2008|166|Дэвид Финчер|Брэд Питт, Кейт Бланшетт|7.8|Драма,Романтика,Фэнтези'),
  ('Драйв|Drive|2011|100|Николас Виндинг Рефн|Райан Гослинг, Кэри Маллиган|7.8|Криминал,Драма,Боевик'),
  ('Стрингер|Nightcrawler|2014|117|Дэн Гилрой|Джейк Джилленхол, Рене Руссо|7.8|Триллер,Криминал,Драма'),
  ('Схватка|Heat|1995|170|Майкл Манн|Аль Пачино, Роберт Де Ниро|8.3|Криминал,Драма,Боевик'),
  ('Ирландец|The Irishman|2019|209|Мартин Скорсезе|Роберт Де Ниро, Аль Пачино|7.8|Криминал,Драма,Биография'),
  ('Казино|Casino|1995|178|Мартин Скорсезе|Роберт Де Ниро, Шэрон Стоун|8.2|Криминал,Драма'),
  ('Лицо со шрамом|Scarface|1983|170|Брайан Де Пальма|Аль Пачино, Мишель Пфайффер|8.3|Криминал,Драма'),
  ('Бешеные псы|Reservoir Dogs|1992|99|Квентин Тарантино|Харви Кейтель, Тим Рот|8.3|Криминал,Триллер'),
  ('Убить Билла. Фильм 1|Kill Bill: Vol. 1|2003|111|Квентин Тарантино|Ума Турман, Люси Лью|8.2|Боевик,Криминал,Триллер'),
  ('Убить Билла. Фильм 2|Kill Bill: Vol. 2|2004|137|Квентин Тарантино|Ума Турман, Дэвид Кэррадайн|8.0|Боевик,Криминал,Триллер'),
  ('Омерзительная восьмёрка|The Hateful Eight|2015|168|Квентин Тарантино|Сэмюэл Л. Джексон, Курт Рассел|7.8|Криминал,Драма,Вестерн'),
  ('Миссия невыполнима: Последствия|Mission: Impossible - Fallout|2018|147|Кристофер Маккуорри|Том Круз, Генри Кавилл|7.7|Боевик,Приключения,Триллер'),
  ('Топ Ган: Мэверик|Top Gun: Maverick|2022|130|Джозеф Косински|Том Круз, Майлз Теллер|8.2|Боевик,Драма'),
  ('Джон Уик|John Wick|2014|101|Чад Стахелски|Киану Ривз, Майкл Нюквист|7.4|Боевик,Криминал,Триллер'),
  ('Джон Уик 4|John Wick: Chapter 4|2023|169|Чад Стахелски|Киану Ривз, Донни Йен|7.7|Боевик,Криминал,Триллер'),
  ('Идентификация Борна|The Bourne Identity|2002|119|Даг Лайман|Мэтт Дэймон, Франка Потенте|7.9|Боевик,Триллер,Мистика'),
  ('Казино Рояль|Casino Royale|2006|144|Мартин Кэмпбелл|Дэниэл Крейг, Ева Грин|8.0|Боевик,Приключения,Триллер'),
  ('007: Координаты Скайфолл|Skyfall|2012|143|Сэм Мендес|Дэниэл Крейг, Хавьер Бардем|7.8|Боевик,Приключения,Триллер'),
  ('Достать ножи|Knives Out|2019|130|Райан Джонсон|Дэниэл Крейг, Ана де Армас|7.9|Детектив,Криминал,Комедия'),
  ('Достать ножи: Стеклянная луковица|Glass Onion|2022|139|Райан Джонсон|Дэниэл Крейг, Эдвард Нортон|7.1|Детектив,Криминал,Комедия'),
  ('Всё везде и сразу|Everything Everywhere All at Once|2022|139|Дэниел Кван, Дэниел Шайнерт|Мишель Йео, Ке Хюи Куан|7.8|Фантастика,Комедия,Приключения'),
  ('Анатомия падения|Anatomy of a Fall|2023|151|Жюстин Трие|Сандра Хюллер, Сванн Арло|7.7|Драма,Криминал,Детектив')
),
parsed AS (
  SELECT
    ROW_NUMBER() OVER () AS n,
    string_to_array(raw, '|') AS p
  FROM raw_movies
)
SELECT
  n,
  p[1] AS title,
  p[2] AS original_title,
  p[3]::INTEGER AS release_year,
  p[4]::INTEGER AS duration,
  p[5] AS director,
  p[6] AS main_cast,
  p[7]::REAL AS rating,
  p[8] AS genres
FROM parsed;

INSERT INTO movies (
  title, "originalTitle", description, "posterUrl", "backdropUrl",
  year, duration, director, "cast", rating, "ratingCount", "imdbId",
  "tmdbId", country, language, "ageRating", keywords, popularity,
  "releaseDate", metadata
)
SELECT
  title,
  original_title,
  format('%s (%s) — фильм режиссёра %s. Жанры: %s. В главных ролях: %s.', title, release_year, director, genres, main_cast),
  'https://placehold.co/500x750/1f2937/f9fafb?text=movie-' || LPAD(n::TEXT, 3, '0'),
  'https://placehold.co/1280x720/111827/f9fafb?text=movie-' || LPAD(n::TEXT, 3, '0'),
  release_year,
  duration,
  director,
  main_cast,
  rating,
  10000 + n * 17321,
  'seed' || LPAD(n::TEXT, 4, '0'),
  NULL,
  CASE WHEN original_title IN ('Parasite', 'Oldboy', 'City of God', 'Spirited Away', 'Your Name') THEN 'International' ELSE 'USA / Europe' END,
  CASE
    WHEN original_title IN ('Parasite', 'Oldboy') THEN 'ko'
    WHEN original_title IN ('Spirited Away', 'Your Name') THEN 'ja'
    WHEN original_title = 'City of God' THEN 'pt'
    ELSE 'en'
  END,
  CASE
    WHEN genres LIKE '%Ужасы%' OR genres LIKE '%Триллер%' OR genres LIKE '%Криминал%' THEN '18+'
    WHEN genres LIKE '%Семейный%' OR genres LIKE '%Мультфильм%' THEN '6+'
    ELSE '12+'
  END,
  string_to_array(genres, ','),
  ROUND((rating * LN((10000 + n * 17321) + 10))::numeric, 2)::REAL,
  MAKE_DATE(release_year, 1, 1),
  jsonb_build_object('seedSource', 'movie-seed-data.sql', 'genres', string_to_array(genres, ','))
FROM tmp_seed_movies;

INSERT INTO movie_genres ("movieId", "genreId")
SELECT m.id, g.id
FROM tmp_seed_movies s
JOIN movies m ON m."imdbId" = 'seed' || LPAD(s.n::TEXT, 4, '0')
CROSS JOIN LATERAL unnest(string_to_array(s.genres, ',')) AS genre_name(name)
JOIN genres g ON g.name = btrim(genre_name.name);

INSERT INTO users ("unionId", name, email, avatar, role, "registrationSource", metadata, "createdAt", "updatedAt", "lastSignInAt")
SELECT
  'seed:user:' || LPAD(n::TEXT, 2, '0'),
  (ARRAY['Анна','Максим','София','Илья','Мария','Даниил','Екатерина','Артём','Полина','Никита','Виктория','Алексей'])[n],
  'demo' || LPAD(n::TEXT, 2, '0') || '@moviemind.local',
  'https://placehold.co/128x128/f59e0b/111827?text=U' || n,
  'user',
  'seed',
  jsonb_build_object('persona', 'demo_user', 'seedNumber', n),
  TIMESTAMP '2026-03-01 10:00:00' + (n * INTERVAL '2 days'),
  TIMESTAMP '2026-05-20 12:00:00' - (n * INTERVAL '1 hour'),
  TIMESTAMP '2026-05-20 12:00:00' - (n * INTERVAL '1 hour')
FROM generate_series(1, 12) AS gs(n);

INSERT INTO user_profiles ("userId", "birthYear", gender, country, city, "preferredRuntimeMin", "preferredRuntimeMax", "onboardingCompleted", metadata)
SELECT
  u.id,
  1986 + (ROW_NUMBER() OVER (ORDER BY u.id)::INTEGER % 18),
  CASE ROW_NUMBER() OVER (ORDER BY u.id) % 3 WHEN 0 THEN 'female' WHEN 1 THEN 'male' ELSE 'not_specified' END,
  'Россия',
  CASE ROW_NUMBER() OVER (ORDER BY u.id) % 4 WHEN 0 THEN 'Москва' WHEN 1 THEN 'Санкт-Петербург' WHEN 2 THEN 'Казань' ELSE 'Екатеринбург' END,
  85,
  180,
  TRUE,
  jsonb_build_object('favoriteDecade', 1990 + (ROW_NUMBER() OVER (ORDER BY u.id)::INTEGER % 4) * 10)
FROM users u;

INSERT INTO user_genre_preferences ("userId", "genreId", weight, source)
SELECT
  u.id,
  g.id,
  ROUND((0.35 + (((u.id * 17 + g.id * 11) % 60) / 100.0))::numeric, 2)::REAL,
  'seed'
FROM users u
JOIN genres g ON ((u.id + g.id) % 4 = 0 OR (u.id * g.id) % 13 = 0);

INSERT INTO ratings ("userId", "movieId", score, review, source, confidence, "createdAt", "updatedAt")
SELECT
  u.id,
  m.id,
  (1 + (((u.id * 13 + m.id * 7) % 19) * 0.5))::REAL AS score,
  CASE
    WHEN (1 + (((u.id * 13 + m.id * 7) % 19) * 0.5)) >= 8 THEN 'Очень понравилось: сильное попадание во вкус пользователя.'
    WHEN (1 + (((u.id * 13 + m.id * 7) % 19) * 0.5)) <= 4 THEN 'Не совсем мой фильм, полезно как отрицательный пример.'
    ELSE NULL
  END,
  'seed',
  0.95,
  TIMESTAMP '2026-05-20 21:00:00' - (((u.id + m.id) % 120) * INTERVAL '1 day'),
  TIMESTAMP '2026-05-20 21:00:00' - (((u.id + m.id) % 120) * INTERVAL '1 day')
FROM users u
JOIN movies m ON ((u.id + m.id) % 5 = 0 OR (u.id * m.id) % 23 = 0);

INSERT INTO watchlist ("userId", "movieId", status, priority, notes, "createdAt", "updatedAt")
SELECT
  u.id,
  m.id,
  CASE m.id % 3 WHEN 0 THEN 'watched' WHEN 1 THEN 'watching' ELSE 'want_to_watch' END,
  1 + (m.id % 5),
  CASE WHEN m.id % 7 = 0 THEN 'Демо-сигнал интереса для аналитики.' ELSE NULL END,
  TIMESTAMP '2026-05-19 20:00:00' - (((u.id * 3 + m.id) % 60) * INTERVAL '1 day'),
  TIMESTAMP '2026-05-19 20:00:00' - (((u.id * 3 + m.id) % 60) * INTERVAL '1 day')
FROM users u
JOIN movies m ON ((u.id * 3 + m.id) % 11 = 0);

INSERT INTO views ("userId", "movieId", "viewedAt", "watchSeconds", progress, completed, "deviceType", source, metadata)
SELECT
  u.id,
  m.id,
  TIMESTAMP '2026-05-18 21:30:00' - (((u.id * 5 + m.id) % 90) * INTERVAL '12 hours'),
  300 + (((u.id * 37 + m.id * 19) % 7200)),
  ROUND(((20 + ((u.id * 9 + m.id * 5) % 81)) / 100.0)::numeric, 2)::REAL,
  ROUND(((20 + ((u.id * 9 + m.id * 5) % 81)) / 100.0)::numeric, 2)::REAL >= 0.85,
  CASE u.id % 3 WHEN 0 THEN 'desktop' WHEN 1 THEN 'mobile' ELSE 'tablet' END,
  CASE m.id % 4 WHEN 0 THEN 'recommendations' WHEN 1 THEN 'search' WHEN 2 THEN 'movie_page' ELSE 'watchlist' END,
  jsonb_build_object('seed', true)
FROM users u
JOIN movies m ON ((u.id + m.id) % 4 = 0);

INSERT INTO user_sessions ("userId", "sessionKey", "startedAt", "endedAt", "ipAddress", "userAgent", "deviceType", metadata)
SELECT
  u.id,
  'seed-session-' || LPAD(u.id::TEXT, 2, '0') || '-' || gs.n,
  TIMESTAMP '2026-05-18 18:00:00' + ((u.id + gs.n) * INTERVAL '2 hours'),
  TIMESTAMP '2026-05-18 18:45:00' + ((u.id + gs.n) * INTERVAL '2 hours'),
  '127.0.0.' || (10 + u.id),
  'MovieMind seed browser',
  CASE (u.id + gs.n) % 3 WHEN 0 THEN 'desktop' WHEN 1 THEN 'mobile' ELSE 'tablet' END,
  jsonb_build_object('seed', true, 'sessionNo', gs.n)
FROM users u
CROSS JOIN generate_series(1, 2) AS gs(n);

INSERT INTO user_events ("eventKey", "userId", "movieId", "eventType", "eventWeight", source, position, "dwellSeconds", metadata, "createdAt")
SELECT
  'seed-view-event-' || v.id,
  v."userId",
  v."movieId",
  CASE WHEN v.progress >= 0.85 THEN 'movie_completed' ELSE 'movie_viewed' END,
  CASE WHEN v.progress >= 0.85 THEN 2.5 ELSE 1.0 END,
  'seed_views',
  ROW_NUMBER() OVER (PARTITION BY v."userId" ORDER BY v."viewedAt"),
  v."watchSeconds",
  jsonb_build_object('progress', v.progress, 'seed', true),
  v."viewedAt"
FROM views v;

INSERT INTO user_events ("eventKey", "userId", "movieId", "eventType", "eventWeight", source, position, metadata, "createdAt")
SELECT
  'seed-rating-event-' || r.id,
  r."userId",
  r."movieId",
  CASE WHEN r.score >= 7 THEN 'movie_liked' WHEN r.score <= 4 THEN 'movie_disliked' ELSE 'movie_rated' END,
  CASE WHEN r.score >= 8 THEN 3.0 WHEN r.score <= 4 THEN -1.5 ELSE 1.5 END,
  'seed_ratings',
  ROW_NUMBER() OVER (PARTITION BY r."userId" ORDER BY r."createdAt"),
  jsonb_build_object('score', r.score, 'seed', true),
  r."createdAt"
FROM ratings r;

WITH candidates AS (
  SELECT
    u.id AS user_id,
    m.id AS movie_id,
    ROW_NUMBER() OVER (PARTITION BY u.id ORDER BY m.rating DESC, m.id) AS rec_rank
  FROM users u
  JOIN movies m ON TRUE
  LEFT JOIN ratings r ON r."userId" = u.id AND r."movieId" = m.id
  WHERE r.id IS NULL
)
INSERT INTO recommendation_logs ("recommendationKey", "userId", "movieId", algorithm, score, rank, reason, context, "createdAt", "clickedAt")
SELECT
  'seed-rec-' || user_id || '-' || movie_id,
  user_id,
  movie_id,
  CASE user_id % 3 WHEN 0 THEN 'content_based' WHEN 1 THEN 'collaborative_filtering' ELSE 'hybrid_ranker' END,
  ROUND((0.55 + ((100 - rec_rank) / 200.0))::numeric, 3)::REAL,
  rec_rank,
  'Демо-рекомендация на основе жанров, оценок и истории просмотров.',
  jsonb_build_object('seed', true, 'experiment', 'baseline_v1'),
  TIMESTAMP '2026-05-21 10:00:00' + (rec_rank * INTERVAL '3 minutes'),
  CASE WHEN rec_rank <= 3 THEN TIMESTAMP '2026-05-21 10:00:00' + ((rec_rank * 3 + 1) * INTERVAL '1 minute') ELSE NULL END
FROM candidates
WHERE rec_rank <= 10;

INSERT INTO recommendation_feedback ("recommendationId", "userId", "movieId", "feedbackType", value, "createdAt")
SELECT
  id,
  "userId",
  "movieId",
  CASE WHEN "clickedAt" IS NOT NULL THEN 'clicked' ELSE 'shown' END,
  CASE WHEN "clickedAt" IS NOT NULL THEN 1 ELSE 0 END,
  "createdAt" + INTERVAL '10 minutes'
FROM recommendation_logs;

INSERT INTO user_movie_features (
  "userId", "movieId", "ratingScore", "viewCount", "watchSeconds",
  "completionRate", "isLiked", "isDisliked", "inWatchlist", "lastEventAt",
  "featureVector", "updatedAt"
)
SELECT
  base."userId",
  base."movieId",
  MAX(r.score),
  COUNT(v.id)::INTEGER,
  COALESCE(SUM(v."watchSeconds"), 0)::INTEGER,
  COALESCE(MAX(v.progress), 0)::REAL,
  COALESCE(MAX(r.score), 0) >= 7,
  COALESCE(MAX(r.score), 10) <= 4,
  BOOL_OR(w.id IS NOT NULL),
  MAX(GREATEST(
    COALESCE(r."updatedAt", TIMESTAMP '1970-01-01'),
    COALESCE(v."viewedAt", TIMESTAMP '1970-01-01'),
    COALESCE(w."updatedAt", TIMESTAMP '1970-01-01')
  )),
  jsonb_build_object(
    'ratingScore', MAX(r.score),
    'viewCount', COUNT(v.id),
    'watchSeconds', COALESCE(SUM(v."watchSeconds"), 0),
    'inWatchlist', BOOL_OR(w.id IS NOT NULL)
  ),
  TIMESTAMP '2026-05-21 12:00:00'
FROM (
  SELECT "userId", "movieId" FROM ratings
  UNION
  SELECT "userId", "movieId" FROM views
  UNION
  SELECT "userId", "movieId" FROM watchlist
) base
LEFT JOIN ratings r ON r."userId" = base."userId" AND r."movieId" = base."movieId"
LEFT JOIN views v ON v."userId" = base."userId" AND v."movieId" = base."movieId"
LEFT JOIN watchlist w ON w."userId" = base."userId" AND w."movieId" = base."movieId"
GROUP BY base."userId", base."movieId";

INSERT INTO model_training_samples ("sampleKey", "userId", "movieId", label, "targetScore", "sampleWeight", split, features, "createdAt")
SELECT
  'seed-train-' || "userId" || '-' || "movieId",
  "userId",
  "movieId",
  CASE WHEN COALESCE("ratingScore", 0) >= 7 OR "completionRate" >= 0.85 THEN 1 ELSE 0 END,
  "ratingScore",
  CASE WHEN "ratingScore" IS NOT NULL THEN 1.0 ELSE 0.6 END,
  CASE WHEN ("userId" + "movieId") % 10 = 0 THEN 'test' WHEN ("userId" + "movieId") % 10 = 1 THEN 'valid' ELSE 'train' END,
  "featureVector",
  TIMESTAMP '2026-05-21 12:30:00'
FROM user_movie_features;

CREATE OR REPLACE VIEW analytics_movie_popularity AS
SELECT
  m.id AS movie_id,
  m.title,
  m.year,
  m.rating AS public_rating,
  COUNT(DISTINCT v.id) AS view_count,
  COUNT(DISTINCT r.id) AS rating_count,
  ROUND(AVG(r.score)::numeric, 2) AS avg_user_rating,
  COUNT(DISTINCT w.id) AS watchlist_count
FROM movies m
LEFT JOIN views v ON v."movieId" = m.id
LEFT JOIN ratings r ON r."movieId" = m.id
LEFT JOIN watchlist w ON w."movieId" = m.id
GROUP BY m.id, m.title, m.year, m.rating;

CREATE OR REPLACE VIEW analytics_user_genre_matrix AS
SELECT
  u.id AS user_id,
  u.email,
  g.name AS genre,
  COUNT(DISTINCT r.id) AS ratings_count,
  ROUND(AVG(r.score)::numeric, 2) AS avg_score,
  COUNT(DISTINCT v.id) AS views_count,
  COALESCE(ROUND(AVG(ugp.weight)::numeric, 2), 0) AS preference_weight
FROM users u
JOIN movie_genres mg ON TRUE
JOIN genres g ON g.id = mg."genreId"
LEFT JOIN ratings r ON r."userId" = u.id AND r."movieId" = mg."movieId"
LEFT JOIN views v ON v."userId" = u.id AND v."movieId" = mg."movieId"
LEFT JOIN user_genre_preferences ugp ON ugp."userId" = u.id AND ugp."genreId" = g.id
GROUP BY u.id, u.email, g.name;

CREATE OR REPLACE VIEW recommendation_training_dataset AS
SELECT
  mts.id AS sample_id,
  mts.split,
  mts.label,
  mts."targetScore",
  u.id AS user_id,
  m.id AS movie_id,
  m.year,
  m.duration,
  m.rating AS public_rating,
  mts.features
FROM model_training_samples mts
JOIN users u ON u.id = mts."userId"
JOIN movies m ON m.id = mts."movieId";

COMMIT;

SELECT COUNT(*) AS movies_count FROM movies;
SELECT COUNT(*) AS users_count FROM users;
SELECT COUNT(*) AS ratings_count FROM ratings;
SELECT COUNT(*) AS views_count FROM views;
SELECT COUNT(*) AS user_events_count FROM user_events;
SELECT COUNT(*) AS training_samples_count FROM model_training_samples;
