"""FastAPI entrypoint for CyberShield AI Anomaly Detection Microservice."""

import os
from contextlib import asynccontextmanager
from typing import Dict, Any

import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.data_generator import FEATURE_COLUMNS
from app.model import CyberShieldAnomalyDetector
from app.schemas import (
    AnomalyPredictionResponse,
    BatchAnomalyRequest,
    LoginBehaviorFeatures,
    ModelStatusResponse,
    TrainRequest,
)

CONTAMINATION = float(os.getenv("AI_MODEL_CONTAMINATION", "0.12"))
detector = CyberShieldAnomalyDetector(contamination=CONTAMINATION, random_state=42)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    detector.bootstrap_synthetic(sample_size=600)
    yield


app = FastAPI(
    title="CyberShield AI Anomaly Detection Service",
    description=(
        "Scikit-learn Isolation Forest microservice for identifying unusual authentication "
        "patterns. Baseline model is trained on synthetic login activity."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "cybershield-ai-service",
        "model_ready": detector.model_ready,
        "training_samples": detector.training_samples,
    }


@app.get("/model/status", response_model=ModelStatusResponse)
def model_status() -> Dict[str, Any]:
    return detector.get_status()


@app.post("/predict", response_model=AnomalyPredictionResponse)
def predict_anomaly(payload: LoginBehaviorFeatures) -> Dict[str, Any]:
    return detector.predict(payload)


@app.post("/predict/batch")
def predict_batch(payload: BatchAnomalyRequest) -> Dict[str, Any]:
    results = [detector.predict(item) for item in payload.records]
    anomaly_count = sum(1 for item in results if item["is_anomaly"])
    return {
        "total": len(results),
        "anomalies_detected": anomaly_count,
        "results": results,
    }


@app.post("/train")
def train_model(payload: TrainRequest) -> Dict[str, Any]:
    detector.contamination = payload.contamination
    if payload.records is not None:
        if len(payload.records) < 20:
            raise HTTPException(
                status_code=400,
                detail="Insufficient training data: provide at least 20 login behavior records.",
            )
        rows = [{col: getattr(r, col) for col in FEATURE_COLUMNS} for r in payload.records]
        df = pd.DataFrame(rows, columns=FEATURE_COLUMNS)
        summary = detector.fit_dataframe(df, data_source="api_provided_records")
    else:
        summary = detector.bootstrap_synthetic(sample_size=payload.sample_size)
    return {"message": "Model training completed.", "summary": summary}
