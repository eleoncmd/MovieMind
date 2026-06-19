#!/usr/bin/env python3
"""
Train a switching-hybrid movie recommender.
The primary model is a matrix factorization/SVD-style latent factor model.
Content and popularity data is stored with the model so the Node API can switch to SQL/content fallback for cold-start users.
"""

import argparse
import json
import math
import random
import pickle
from datetime import datetime, timezone
from typing import Dict, List, Tuple

Rating = dict[str, float]  # user_id, movie_id, rating (float)


def clamp(value: float, low: float = 0.5, high: float = 10.0) -> float:
    """Clamp a rating to the allowed range (0.5–10)."""
    return max(low, min(high, value))


def dot(left: List[float], right: List[float]) -> float:
    """Compute dot product of two vectors."""
    return sum(a * b for a, b in zip(left, right))


def predict(model: dict, user_id: str, movie_id: str) -> float:
    """Predict the rating for a given user and movie."""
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
    """Shuffle ratings and split into train / test sets (80/20)."""
    shuffled = list(ratings)
    random.Random(seed).shuffle(shuffled)
    if len(shuffled) < 10:
        return shuffled, shuffled  # not enough data
    test_size = max(1, int(len(shuffled) * 0.2))
    return shuffled[test_size:], shuffled[:test_size]


def build_svd_model(
    train: List[tuple[int, int, float]],
    factors: int,
    epochs: int,
    learning_rate: float,
    regularization: float,
    seed: int,
) -> dict:
    rng = random.Random(seed)
    user_ids = sorted({int(r["userId"]) for r in train})
    movie_ids = sorted({r["movieId"] for r in train})

    global_mean = sum(float(r["rating"]) for r in train) / max(1, len(train))

    user_bias = {uid: 0.0 for uid in user_ids}
    item_bias = {mid: 0.0 for mid in movie_ids}

    user_factors = {
        uid: [rng.uniform(-0.05, 0.05) for _ in range(factors)]
        for uid in user_ids
    }
    item_factors = {
        mid: [rng.uniform(-0.05, 0.05) for _ in range(factors)]
        for mid in movie_ids
    }

    for _ in range(epochs):
        random.shuffle(train)
        for user_id, movie_id, actual in train:
            user_key = str(user_id)
            movie_key = str(movie_id)
            
            # Compute prediction
            pred = (
                global_mean
                + user_bias.get(user_key, 0.0)
                + item_bias.get(movie_key, 0.0)
                + dot(user_factors[user_key], item_factors[movie_key])
            )
            
            # Calculate error
            error = actual - pred
            
            # Update biases
            user_bias[user_key] += learning_rate * (error - regularization * user_bias[user_key])
            item_bias[movie_key] += learning_rate * (error - regularization * item_bias[movie_key])
            
            # Update factors
            old_user_factors = list(user_factors[user_key])
            for idx in range(factors):
                user_factors[user_key][idx] += learning_rate * (error * item_factors[movie_key][idx] - regularization * old_user_factors[idx])
                item_factors[movie_key][idx] += learning_rate * (error * old_user_factors[idx] - regularization * item_factors[movie_key][idx])

    # Prepare model output
    model = {
        "globalMean": global_mean,
        "userBias": {str(k): v for k, v in user_bias.items()},
        "itemBias": {str(k): v for k, v in item_bias.items()},
        "userFactors": {str(k): v for k, v in user_factors.items()},
        "itemFactors": {str(k): v for k, v in item_factors.items()},
        "factors": factors,
        "epochs": epochs,
        "learningRate": learning_rate,
        "regularization": regularization,
        "trainedAt": datetime.now(timezone.utc).isoformat(),
    }

    return model

def evaluate_model(model: dict, test_set: List[dict], k: int = 10) -> dict:
    """Evaluate the model on the test set and compute metrics."""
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
        # Sort items by predicted rating in descending order
        items.sort(key=lambda x: x[0], reverse=True)
        
        # Consider top K recommendations
        top_k_items = items[:k]
        
        # Count relevant items (e.g., actual rating >= 7.0)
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
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--model-output", required=True)
    parser.add_argument("--runtime-output", required=True)
    parser.add_argument("--metrics-output", required=True)
    parser.add_argument("--factors", type=int, default=24)
    parser.add_argument("--epochs", type=int, default=80)
    parser.add_argument("--learning-rate", type=float, default=0.01)
    parser.add_argument("--regularization", type=float, default=0.05)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    # Load input data
    with open(args.input, "r", encoding="utf-8") as f:
        payload = json.load(f)
    ratings = payload["ratings"]

    # Split data
    train, test = split_ratings(ratings, args.seed)

    # Build model
    model = build_svd_model(
        train,
        factors=args.factors,
        epochs=args.epochs,
        learning_rate=args.learning_rate,
        regularization=args.regularization,
        seed=args.seed,
    )

    # Save model
    with open(args.model_output, "wb") as f:
        pickle.dump(model, f)

    # Save runtime data
    with open(args.runtime_output, "w", encoding="utf-8") as f:
        json.dump(model, f, ensure_ascii=False, indent=2)

    # Evaluate the model
    evaluation_metrics = evaluate_model(model, test)

    # Save metrics
    metrics = {
        "rmse": evaluation_metrics["rmse"],
        "mae": evaluation_metrics["mae"],
        "precisionAt10": evaluation_metrics["precisionAtK"],
        "trainSize": len(train),
        "testSize": len(test),
    }
    with open(args.metrics_output, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2, ensure_ascii=False)

    print(
        f"Training complete: RMSE={metrics["rmse"]:.4f}, MAE={metrics["mae"]:.4f}, "
        f"Precision@10={metrics["precisionAt10"]:.4f}, "
        f"Train={len(train)}, Test={len(test)}"
    )
