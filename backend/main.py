from pathlib import Path
from typing import List
import json
import math

import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import csv
from datetime import datetime

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model" / "crop_model.json"
FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]

app = FastAPI(
    title="KrishiJyoti AI API",
    description="Backend API for crop recommendations and local weather.",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CropInput(BaseModel):
    n: float = Field(ge=0, le=200, description="Nitrogen (N)")
    p: float = Field(ge=0, le=200, description="Phosphorus (P)")
    k: float = Field(ge=0, le=300, description="Potassium (K)")
    temperature: float = Field(ge=-10, le=60)
    humidity: float = Field(ge=0, le=100)
    ph: float = Field(ge=0, le=14)
    rainfall: float = Field(ge=0, le=1000)


class Recommendation(BaseModel):
    crop: str
    score: float


class CropOutput(BaseModel):
    recommendations: List[Recommendation]


@app.get("/")
def home():
    return {"message": "Welcome to KrishiJyoti AI API", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    return {"status": "ok", "model_ready": MODEL_PATH.exists()}


def gaussian_log_probability(value, mean, variance):
    return -0.5 * (math.log(2 * math.pi * variance) + ((value - mean) ** 2 / variance))


@app.post("/predict", response_model=CropOutput)
def predict_crop(payload: CropInput):
    if not MODEL_PATH.exists():
        raise HTTPException(
            status_code=503,
            detail="Crop model is not trained yet. Run: python train_model.py",
        )

    try:
        model = json.loads(MODEL_PATH.read_text(encoding="utf-8"))
        values = [
            payload.n, payload.p, payload.k, payload.temperature,
            payload.humidity, payload.ph, payload.rainfall,
        ]

        log_scores = {}
        for crop, details in model["classes"].items():
            score = math.log(max(details["prior"], 1e-12))
            for value, mean, variance in zip(values, details["means"], details["variances"]):
                score += gaussian_log_probability(value, mean, variance)
            log_scores[crop] = score

        max_score = max(log_scores.values())
        exp_scores = {crop: math.exp(score - max_score) for crop, score in log_scores.items()}
        total = sum(exp_scores.values()) or 1.0
        ranked = sorted(exp_scores.items(), key=lambda item: item[1], reverse=True)[:3]

        return {
            "recommendations": [
                {
                    "crop": crop.replace("_", " ").title(),
                    "score": round(probability / total, 4),
                }
                for crop, probability in ranked
            ]
        }
    except (KeyError, ValueError, TypeError, ZeroDivisionError) as exc:
        raise HTTPException(status_code=500, detail="The crop model file is invalid.") from exc


@app.get("/weather")
def get_weather(city: str):
    city = city.strip()
    if not city:
        raise HTTPException(status_code=400, detail="City is required")
    try:
        geo_response = requests.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": city, "count": 1, "language": "en", "format": "json"},
            timeout=12,
        )
        geo_response.raise_for_status()
        locations = geo_response.json().get("results", [])
        if not locations:
            raise HTTPException(status_code=404, detail=f"No location found for '{city}'")

        location = locations[0]
        weather_response = requests.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": location["latitude"],
                "longitude": location["longitude"],
                "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
                "timezone": "auto",
            },
            timeout=12,
        )
        weather_response.raise_for_status()
        weather_data = weather_response.json()
        current = weather_data.get("current", {})
        return {
            "city": location.get("name", city),
            "temperature": current.get("temperature_2m"),
            "humidity": current.get("relative_humidity_2m"),
            "rainfall": current.get("precipitation"),
            "wind_speed": current.get("wind_speed_10m"),
            "units": weather_data.get("current_units", {}),
        }
    except HTTPException:
        raise
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail="Weather service is temporarily unavailable") from exc



@app.get("/market")
def get_market():
    """Read verified mandi prices from the downloaded AGMARKNET CSV."""

    csv_path = Path(__file__).resolve().parent / "data" / "mandi prices.csv"

    if not csv_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Mandi price dataset not found."
        )

    records = []

    try:
        with open(csv_path, "r", encoding="utf-8-sig", newline="") as file:
            reader = csv.DictReader(file)

            for row in reader:
                try:
                    date_text = row["Arrival_Date"].strip()
                    arrival_date = datetime.strptime(date_text, "%d/%m/%Y")

                    records.append({
                        "crop": row["Commodity"].strip(),
                        "market": row["Market"].strip(),
                        "state": row["State"].strip(),
                        "district": row["District"].strip(),
                        "variety": row["Variety"].strip(),
                        "date": date_text,
                        "price": float(row["Modal_x0020_Price"]),
                        "min_price": float(row["Min_x0020_Price"]),
                        "max_price": float(row["Max_x0020_Price"]),
                        "_date_sort": arrival_date
                    })

                except (ValueError, KeyError, TypeError):
                    continue

        records.sort(key=lambda item: item["_date_sort"], reverse=True)

        for record in records:
            del record["_date_sort"]

        return {
            "status": "success",
            "source": "AGMARKNET CSV",
            "total_records": len(records),
            "data": records[:10000]
        }

    except OSError as exc:
        raise HTTPException(
            status_code=500,
            detail="Unable to read mandi price dataset."
        ) from exc
