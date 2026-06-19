import csv
import json
from pathlib import Path

def prepare_movielens():
    movies_path = Path("models/movies.csv")
    ratings_path = Path("models/ratings.csv")
    output_path = Path("models/exported-ratings.json") 

    if not movies_path.exists() or not ratings_path.exists():
        print(" Ошибка: Не найдены файлы movies.csv или ratings.csv в папке models/")
        return

    print("Читаем фильмы...")
    movies = []
    with open(movies_path, encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            genres = row["genres"].split('|') if row["genres"] != "(no genres listed)" else []
            movies.append({
                "id": int(row["movieId"]),
                "title": row["title"],
                "genres": genres,
                "rating": 0.0, 
                "ratingCount": 0
            })

    print(" Читаем оценки...")
    ratings = []
    with open(ratings_path, encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            ratings.append({
                "userId": int(row["userId"]),
                "movieId": int(row["movieId"]),
                "rating": float(row["rating"]) 
            })

    print(" Сохраняем в JSON...")
    payload = {
        "ratings": ratings,
        "movies": movies
    }
    
    with open(output_path, 'w', encoding='utf-8') as f:
        # Не используем indent=2, чтобы файл не получился гигантским по размеру
        json.dump(payload, f)

    print(f"Сформирован датасет для обучения:")
    print(f"Фильмов: {len(movies)}")
    print(f"Оценок: {len(ratings)}")

if __name__ == "__main__":
    prepare_movielens()