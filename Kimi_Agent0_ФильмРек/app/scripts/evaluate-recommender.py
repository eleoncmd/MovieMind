import json
import pickle
import math
import random
from datetime import datetime, timezone
from typing import Dict, List, Tuple

Rating = dict[str, float]

def clamp(value: float, low: float = 0.5, high: float = 10.0) -> float:
    return max(low, min(high, value))


def dot(left: List[float], right: List[float]) -> float:
    return sum(a * b for a, b in zip(left, right))


def predict(model: dict, user_id: str, movie_id: str) -> float:
    global_mean = model["globalMean"]
    user_bias = model["userBias"].get(user_id, 0.0)
    item_bias = model["itemBias"].get(movie_id, 0.0)
    user_factors = model["userFactors"].get(user_id, [0.0] * model["factors"])
    item_factors = model["itemFactors"].get(movie_id, [0.0] * model["factors"])
    
    prediction = (
        global_mean
        + user_bias
        + item_bias
        + dot(user_factors, item_factors)
    )
    return clamp(prediction)


def split_ratings(ratings: List[dict], seed: int) -> tuple[list, list]:
    shuffled = list(ratings)
    random.Random(seed).shuffle(shuffled)
    if len(shuffled) < 10:
        return shuffled, shuffled  # not enough data
    test_size = max(1, int(len(shuffled) * 0.2))
    return shuffled[test_size:], shuffled[:test_size]


def evaluate_model(model: dict, test_set: List[dict], k: int = 10) -> dict:
    # RMSE and MAE
    squared_errors = []
    absolute_errors = []
    predictions_and_actuals: Dict[str, List[Tuple[float, float]]] = {}

    for rating in test_set:
        user_id = str(rating["userId"])
        movie_id = str(rating["movieId"])
        actual_rating = float(rating["rating"])
        predicted_rating = predict(model, user_id, movie_id)

        squared_errors.append((actual_rating - predicted_rating) ** 2)
        absolute_errors.append(abs(actual_rating - predicted_rating))

        if user_id not in predictions_and_actuals:
            predictions_and_actuals[user_id] = []
        predictions_and_actuals[user_id].append((predicted_rating, actual_rating))

    rmse = math.sqrt(sum(squared_errors) / len(squared_errors)) if squared_errors else 0.0
    mae = sum(absolute_errors) / len(absolute_errors) if absolute_errors else 0.0

    # Precision@K
    precision_at_k_sum = 0.0
    num_users_with_recommendations = 0

    for user_id, items in predictions_and_actuals.items():
        items.sort(key=lambda x: x[0], reverse=True)
        
        top_k_items = items[:k]
        
        relevant_items_in_top_k = sum(1 for _, actual in top_k_items if actual >= 7.0)
        
        if k > 0 and len(top_k_items) > 0:
            precision_at_k_sum += relevant_items_in_top_k / k
            num_users_with_recommendations += 1

    precision_at_k = precision_at_k_sum / num_users_with_recommendations if num_users_with_recommendations > 0 else 0.0

    return {
        "rmse": rmse,
        "mae": mae,
        "precisionAtK": precision_at_k,
    }


if __name__ == "__main__":
    MODEL_PATH = "app/models/movie_recommender.pkl"
    RUNTIME_MODEL_PATH = "app/models/movie_recommender.json"
    RATINGS_INPUT_PATH = "app/models/exported-ratings.json"
    METRICS_OUTPUT_PATH = "app/models/movie_recommender_metrics.json"

    print("Загрузка модели...")
    with open(MODEL_PATH, "rb") as f:
        model = pickle.load(f)

    print("Загрузка данных о рейтингах...")
    with open(RATINGS_INPUT_PATH, "r", encoding="utf-8") as f:
        payload = json.load(f)
    ratings = payload["ratings"]

    _, test_set = split_ratings(ratings, seed=42) # Using the same seed as in train-recommender.py

    print("Оценка модели на тестовом наборе...")
    evaluation_metrics = evaluate_model(model, test_set)

    with open(RUNTIME_MODEL_PATH, "r", encoding="utf-8") as f:
        runtime_model = json.load(f)
    
    runtime_model["metrics"] = {
        "rmse": evaluation_metrics["rmse"],
        "mae": evaluation_metrics["mae"],
        "precisionAt10": evaluation_metrics["precisionAtK"],
        "trainSize": len(ratings) - len(test_set), # Approximate train size
        "testSize": len(test_set),
        "evaluatedAt": datetime.now(timezone.utc).isoformat(),
    }

    print("Обновление файла app/models/movie_recommender.json с новыми метриками...")
    with open(RUNTIME_MODEL_PATH, "w", encoding="utf-8") as f:
        json.dump(runtime_model, f, ensure_ascii=False, indent=2)

    print("Сохранение метрик в отдельный файл...")
    with open(METRICS_OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(runtime_model["metrics"], f, indent=2, ensure_ascii=False)

    print("Оценка завершена!")
    print(f"RMSE: {evaluation_metrics["rmse"]:.4f}")
    print(f"MAE: {evaluation_metrics["mae"]:.4f}")
    print(f"Precision@10: {evaluation_metrics["precisionAtK"]:.4f}")
