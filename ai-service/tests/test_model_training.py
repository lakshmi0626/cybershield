"""Model lifecycle and prediction contract regression tests."""
from app.data_generator import generate_synthetic_login_dataset
from app.model import CyberShieldAnomalyDetector
from app.schemas import LoginBehaviorFeatures


def test_training_rejects_insufficient_records_without_marking_model_ready():
    detector = CyberShieldAnomalyDetector()
    result = detector.fit_dataframe(generate_synthetic_login_dataset(10))
    assert result["model_ready"] is False
    assert detector.model_ready is False
    assert result["training_samples"] == 10


def test_training_and_prediction_return_bounded_risk_contract():
    detector = CyberShieldAnomalyDetector(random_state=5)
    training = detector.fit_dataframe(generate_synthetic_login_dataset(100, random_state=5))
    assert training["model_ready"] is True
    assert training["training_samples"] >= 20

    record = LoginBehaviorFeatures(
        login_frequency_24h=30, failed_login_frequency_1h=8, hour_of_day=2,
        is_new_device=1, location_change_km=2500, is_new_location=1,
        active_sessions_count=5, minutes_since_last_login=3,
        session_duration_avg_min=10,
    )
    prediction = detector.predict(record)
    assert prediction["model_ready"] is True
    assert 0 <= prediction["normalized_risk_score"] <= 100
    assert prediction["risk_classification"] in {"low", "medium", "high"}
    assert isinstance(prediction["explanations"], list)


def test_model_status_reports_training_metadata():
    detector = CyberShieldAnomalyDetector()
    detector.bootstrap_synthetic(sample_size=80)
    status = detector.get_status()
    assert status["status"] == "ready"
    assert status["training_samples"] >= 20
    assert status["data_source"] == "synthetic_baseline"
