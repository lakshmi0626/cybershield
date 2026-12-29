"""Regression tests for reproducible synthetic login telemetry."""
from app.data_generator import FEATURE_COLUMNS, generate_synthetic_login_dataset


def test_generator_returns_expected_feature_schema():
    frame = generate_synthetic_login_dataset(n_samples=600, random_state=7)
    assert list(frame.columns) == FEATURE_COLUMNS
    assert frame.isna().sum().sum() == 0


def test_generator_is_reproducible_for_a_fixed_seed():
    first = generate_synthetic_login_dataset(n_samples=120, random_state=21)
    second = generate_synthetic_login_dataset(n_samples=120, random_state=21)
    assert first.equals(second)


def test_generator_changes_when_random_seed_changes():
    first = generate_synthetic_login_dataset(n_samples=120, random_state=21)
    second = generate_synthetic_login_dataset(n_samples=120, random_state=22)
    assert not first.equals(second)


def test_generated_features_stay_within_documented_ranges():
    frame = generate_synthetic_login_dataset(n_samples=600, random_state=42)
    assert frame["login_frequency_24h"].between(0, 1000).all()
    assert frame["failed_login_frequency_1h"].between(0, 500).all()
    assert frame["hour_of_day"].between(0, 23.99).all()
    assert frame["is_new_device"].isin([0, 1]).all()
    assert frame["is_new_location"].isin([0, 1]).all()
    assert frame["location_change_km"].between(0, 25000).all()
