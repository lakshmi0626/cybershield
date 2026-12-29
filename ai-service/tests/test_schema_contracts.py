import pytest
from pydantic import ValidationError
from app.schemas import (
    LoginBehaviorFeatures, BatchAnomalyRequest, TrainRequest,
    AnomalyExplanation, AnomalyPredictionResponse,
)

VALID_FEATURES = {
    "login_frequency_24h": 5,
    "failed_login_frequency_1h": 1,
    "hour_of_day": 13,
    "is_new_device": 0,
    "location_change_km": 2,
    "is_new_location": 0,
    "active_sessions_count": 1,
    "minutes_since_last_login": 60,
    "session_duration_avg_min": 40,
}


def test_login_features_accept_valid_values_and_defaults():
    model = LoginBehaviorFeatures(**VALID_FEATURES)
    assert model.location_change_km == 2
    assert model.active_sessions_count == 1
    assert model.user_id is None


@pytest.mark.parametrize("field,value", [
    ("login_frequency_24h", -1),
    ("failed_login_frequency_1h", 501),
    ("hour_of_day", 24),
    ("is_new_device", 2),
    ("location_change_km", 25001),
])
def test_login_features_reject_out_of_range_values(field, value):
    with pytest.raises(ValidationError):
        LoginBehaviorFeatures(**{**VALID_FEATURES, field: value})


def test_batch_request_enforces_record_count_limits():
    with pytest.raises(ValidationError):
        BatchAnomalyRequest(records=[])
    with pytest.raises(ValidationError):
        BatchAnomalyRequest(records=[VALID_FEATURES] * 201)


def test_training_request_bounds_contamination_and_sample_size():
    assert TrainRequest().sample_size == 600
    with pytest.raises(ValidationError):
        TrainRequest(contamination=0.5)
    with pytest.raises(ValidationError):
        TrainRequest(sample_size=10)


def test_explanation_rejects_unknown_contribution_level():
    with pytest.raises(ValidationError):
        AnomalyExplanation(feature="hour", value=2, baseline_mean=12,
                           deviation_sigma=1, reason="odd hour", contribution="urgent")
