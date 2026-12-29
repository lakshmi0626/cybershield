"""Tests for safe anomaly scoring when the model is not trained."""
from app.model import CyberShieldAnomalyDetector
from app.schemas import LoginBehaviorFeatures


def make_features(**overrides):
    values = {
        "login_frequency_24h": 2,
        "failed_login_frequency_1h": 0,
        "hour_of_day": 13,
        "is_new_device": 0,
        "location_change_km": 5,
        "is_new_location": 0,
        "active_sessions_count": 1,
        "minutes_since_last_login": 120,
        "session_duration_avg_min": 45,
    }
    values.update(overrides)
    return LoginBehaviorFeatures(**values)


def test_untrained_model_returns_advisory_fallback():
    result = CyberShieldAnomalyDetector().predict(make_features())
    assert result["model_ready"] is False
    assert result["model_name"].endswith("-fallback")
    assert 0 <= result["normalized_risk_score"] <= 100
    assert result["risk_classification"] in {"low", "medium", "high"}
    assert "Insufficient training data" in result["data_disclaimer"]


def test_fallback_score_increases_for_multiple_risk_signals():
    detector = CyberShieldAnomalyDetector()
    normal = detector.predict(make_features())
    suspicious = detector.predict(make_features(
        failed_login_frequency_1h=8, is_new_device=1, location_change_km=1200
    ))
    assert suspicious["normalized_risk_score"] > normal["normalized_risk_score"]
    assert suspicious["is_anomaly"] is True


def test_fallback_score_is_capped_at_one_hundred():
    result = CyberShieldAnomalyDetector().predict(make_features(
        failed_login_frequency_1h=500, is_new_device=1, location_change_km=25000
    ))
    assert result["normalized_risk_score"] == 100
