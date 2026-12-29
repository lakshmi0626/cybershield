"""Unit and API tests for CyberShield AI Anomaly Detection Microservice."""

import pandas as pd
from fastapi.testclient import TestClient

from app.main import app
from app.model import CyberShieldAnomalyDetector
from app.data_generator import FEATURE_COLUMNS, generate_synthetic_login_dataset


def test_synthetic_dataset_shape():
    df = generate_synthetic_login_dataset(n_samples=200)
    assert len(df) == 200
    assert list(df.columns) == FEATURE_COLUMNS
    assert not df.isna().any().any()


def test_detector_handles_insufficient_data_safely():
    det = CyberShieldAnomalyDetector()
    small_df = generate_synthetic_login_dataset(n_samples=50).head(5)
    summary = det.fit_dataframe(small_df)
    assert summary["model_ready"] is False
    assert det.model_ready is False


def test_health_and_model_status():
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        assert res.json()["model_ready"] is True

        status_res = client.get("/model/status")
        assert status_res.status_code == 200
        assert status_res.json()["training_samples"] >= 20


def test_predict_normal_vs_anomalous():
    with TestClient(app) as client:
        normal_payload = {
            "login_frequency_24h": 3,
            "failed_login_frequency_1h": 0,
            "hour_of_day": 14.0,
            "is_new_device": 0,
            "location_change_km": 10,
            "is_new_location": 0,
            "active_sessions_count": 1,
            "minutes_since_last_login": 720,
            "session_duration_avg_min": 55,
        }
        anomaly_payload = {
            "login_frequency_24h": 42,
            "failed_login_frequency_1h": 11,
            "hour_of_day": 2.5,
            "is_new_device": 1,
            "location_change_km": 5800,
            "is_new_location": 1,
            "active_sessions_count": 7,
            "minutes_since_last_login": 2,
            "session_duration_avg_min": 4,
        }

        normal_res = client.post("/predict", json=normal_payload).json()
        anomaly_res = client.post("/predict", json=anomaly_payload).json()

        assert anomaly_res["normalized_risk_score"] > normal_res["normalized_risk_score"]
        assert anomaly_res["is_anomaly"] is True
        assert anomaly_res["risk_classification"] == "high"
        assert len(anomaly_res["explanations"]) > 0
        assert "synthetic" in anomaly_res["data_disclaimer"].lower()


def test_train_rejects_insufficient_records():
    with TestClient(app) as client:
        res = client.post(
            "/train",
            json={
                "records": [
                    {
                        "login_frequency_24h": 2,
                        "failed_login_frequency_1h": 0,
                        "hour_of_day": 10,
                        "is_new_device": 0,
                    }
                ]
            },
        )
        assert res.status_code == 400
