"""Boundary and validation tests for the AI service request schemas."""
import pytest
from pydantic import ValidationError
from app.schemas import BatchAnomalyRequest, LoginBehaviorFeatures, TrainRequest


def valid_features():
    return {
        "login_frequency_24h": 3,
        "failed_login_frequency_1h": 0,
        "hour_of_day": 14,
        "is_new_device": 0,
        "location_change_km": 12,
        "is_new_location": 0,
        "active_sessions_count": 1,
        "minutes_since_last_login": 120,
        "session_duration_avg_min": 45,
    }


def test_login_features_accept_valid_boundary_values():
    payload = valid_features()
    payload.update({"hour_of_day": 23.99, "location_change_km": 25000})
    model = LoginBehaviorFeatures(**payload)
    assert model.hour_of_day == 23.99
    assert model.location_change_km == 25000


@pytest.mark.parametrize("field,value", [
    ("login_frequency_24h", -1),
    ("failed_login_frequency_1h", 501),
    ("hour_of_day", 24),
    ("is_new_device", 2),
    ("location_change_km", -0.1),
])
def test_login_features_reject_out_of_range_values(field, value):
    payload = valid_features()
    payload[field] = value
    with pytest.raises(ValidationError):
        LoginBehaviorFeatures(**payload)


def test_batch_request_requires_records_and_caps_batch_size():
    with pytest.raises(ValidationError):
        BatchAnomalyRequest(records=[])
    with pytest.raises(ValidationError):
        BatchAnomalyRequest(records=[valid_features()] * 201)


def test_training_request_enforces_sample_and_contamination_bounds():
    with pytest.raises(ValidationError):
        TrainRequest(sample_size=10)
    with pytest.raises(ValidationError):
        TrainRequest(contamination=0.5)
