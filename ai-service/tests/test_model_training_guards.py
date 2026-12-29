"""Training input guard regression tests."""
import pandas as pd
from app.data_generator import FEATURE_COLUMNS, generate_synthetic_login_dataset
from app.model import CyberShieldAnomalyDetector


def test_insufficient_training_data_leaves_detector_unready():
    detector = CyberShieldAnomalyDetector()
    result = detector.fit_dataframe(pd.DataFrame(columns=FEATURE_COLUMNS))
    assert result["model_ready"] is False
    assert detector.model_ready is False


def test_training_normalizes_non_numeric_feature_values():
    frame = generate_synthetic_login_dataset(n_samples=30, random_state=21)
    frame.loc[frame.index[0], "login_frequency_24h"] = "not-a-number"
    detector = CyberShieldAnomalyDetector(random_state=21)
    result = detector.fit_dataframe(frame)
    assert result["model_ready"] is True
    assert detector.training_samples == 30
