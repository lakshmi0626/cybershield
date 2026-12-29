import pandas as pd

from app.data_generator import FEATURE_COLUMNS, generate_synthetic_login_dataset


def test_generated_dataset_has_expected_feature_schema_and_sample_count():
    dataset = generate_synthetic_login_dataset(n_samples=250, random_state=17)
    assert list(dataset.columns) == FEATURE_COLUMNS
    assert len(dataset) == 250
    assert dataset.index.equals(pd.RangeIndex(250))


def test_generation_is_reproducible_for_the_same_seed():
    first = generate_synthetic_login_dataset(n_samples=120, random_state=9)
    second = generate_synthetic_login_dataset(n_samples=120, random_state=9)
    pd.testing.assert_frame_equal(first, second)


def test_generated_feature_values_stay_within_documented_domains():
    dataset = generate_synthetic_login_dataset(n_samples=300, random_state=21)
    assert dataset['login_frequency_24h'].between(1, 80).all()
    assert dataset['failed_login_frequency_1h'].between(0, 35).all()
    assert dataset['hour_of_day'].between(0, 23.9).all()
    assert dataset['is_new_device'].isin([0, 1]).all()
    assert dataset['is_new_location'].isin([0, 1]).all()
    assert dataset['location_change_km'].between(0, 12500).all()
    assert dataset['active_sessions_count'].between(1, 15).all()
    assert dataset['minutes_since_last_login'].between(0.2, 4320).all()
    assert dataset['session_duration_avg_min'].between(0.5, 240).all()
