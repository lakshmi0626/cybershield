"""Pydantic schemas for CyberShield AI Anomaly Detection API."""

from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field


class LoginBehaviorFeatures(BaseModel):
    """Numerical features representing a user login activity window."""

    login_frequency_24h: float = Field(
        ..., ge=0, le=1000, description="Number of login attempts in the past 24 hours."
    )
    failed_login_frequency_1h: float = Field(
        ..., ge=0, le=500, description="Number of failed login attempts in the past 1 hour."
    )
    hour_of_day: float = Field(
        ..., ge=0, le=23.99, description="Hour of login in 24-hour format (UTC or local)."
    )
    is_new_device: int = Field(
        ..., ge=0, le=1, description="1 if device fingerprint has not been seen before, else 0."
    )
    location_change_km: float = Field(
        0.0, ge=0, le=25000, description="Approximate distance (km) from previous login location."
    )
    is_new_location: int = Field(
        0, ge=0, le=1, description="1 if login location is new for this user, else 0."
    )
    active_sessions_count: float = Field(
        1.0, ge=0, le=100, description="Number of concurrent active sessions for the user."
    )
    minutes_since_last_login: float = Field(
        720.0, ge=0, le=525600, description="Minutes elapsed since the user's previous login."
    )
    session_duration_avg_min: float = Field(
        45.0, ge=0, le=10080, description="Average session duration in minutes."
    )
    user_id: Optional[str] = Field(None, description="Optional user identifier for tracing.")


class BatchAnomalyRequest(BaseModel):
    records: List[LoginBehaviorFeatures] = Field(..., min_length=1, max_length=200)


class AnomalyExplanation(BaseModel):
    feature: str
    value: float
    baseline_mean: float
    deviation_sigma: float
    reason: str
    contribution: Literal["low", "medium", "high"]


class AnomalyPredictionResponse(BaseModel):
    model_name: str
    model_ready: bool
    is_anomaly: bool
    anomaly_score: float = Field(
        ..., description="Raw Isolation Forest decision score (lower = more anomalous)."
    )
    normalized_risk_score: int = Field(
        ..., ge=0, le=100, description="Risk score normalized to 0-100 scale."
    )
    risk_classification: Literal["low", "medium", "high"]
    explanations: List[AnomalyExplanation]
    features_analyzed: Dict[str, float]
    data_disclaimer: str = (
        "Trained on synthetic login telemetry. Scores are advisory indicators and do not "
        "represent real-world threat certainty."
    )


class TrainRequest(BaseModel):
    records: Optional[List[LoginBehaviorFeatures]] = None
    sample_size: int = Field(default=600, ge=20, le=5000)
    contamination: float = Field(default=0.12, gt=0.01, lt=0.45)


class ModelStatusResponse(BaseModel):
    status: str
    model_name: str
    model_ready: bool
    training_samples: int
    feature_columns: List[str]
    contamination: float
    data_source: str
    disclaimer: str
    metrics_summary: Dict[str, Any]
