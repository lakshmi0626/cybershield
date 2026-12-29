"""Batch prediction endpoint contract tests."""
from fastapi.testclient import TestClient
from app.main import app, detector

client = TestClient(app)


def test_batch_prediction_reports_total_and_anomaly_count(monkeypatch):
    outcomes = [
        {"is_anomaly": True, "risk_level": "high"},
        {"is_anomaly": False, "risk_level": "low"},
    ]
    iterator = iter(outcomes)
    monkeypatch.setattr(detector, "predict", lambda _record: next(iterator))
    record = {
        "login_frequency_24h": 2,
        "failed_login_frequency_1h": 0,
        "hour_of_day": 12,
        "is_new_device": 0,
        "location_change_km": 0,
        "is_new_location": 0,
        "active_sessions_count": 1,
        "minutes_since_last_login": 60,
        "session_duration_avg_min": 30,
    }
    response = client.post("/predict/batch", json={"records": [record, record]})
    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 2
    assert payload["anomalies_detected"] == 1
    assert [item["risk_level"] for item in payload["results"]] == ["high", "low"]
