"""Synthetic login telemetry generator for CyberShield Isolation Forest training.

All generated records represent simulated behavioral profiles strictly for baseline
model training and demonstration.
"""

from typing import List
import numpy as np
import pandas as pd

FEATURE_COLUMNS: List[str] = [
    "login_frequency_24h",
    "failed_login_frequency_1h",
    "hour_of_day",
    "is_new_device",
    "location_change_km",
    "is_new_location",
    "active_sessions_count",
    "minutes_since_last_login",
    "session_duration_avg_min",
]


def generate_synthetic_login_dataset(n_samples: int = 600, random_state: int = 42) -> pd.DataFrame:
    """Generate a synthetic dataset combining normal office logins and anomalous patterns."""
    rng = np.random.default_rng(random_state)

    n_anomalies = max(5, int(round(n_samples * 0.12)))
    n_normal = max(10, n_samples - n_anomalies)

    # Normal corporate user authentication behavior
    normal_hours = np.clip(rng.normal(loc=13.5, scale=3.2, size=n_normal), 6.0, 21.5)
    normal = pd.DataFrame(
        {
            "login_frequency_24h": np.clip(rng.normal(loc=3.2, scale=1.6, size=n_normal), 1, 10).round(1),
            "failed_login_frequency_1h": rng.choice([0, 0, 0, 0, 1], size=n_normal, p=[0.78, 0.10, 0.05, 0.04, 0.03]),
            "hour_of_day": normal_hours.round(2),
            "is_new_device": rng.choice([0, 1], size=n_normal, p=[0.94, 0.06]),
            "location_change_km": np.clip(rng.exponential(scale=18.0, size=n_normal), 0, 140).round(1),
            "is_new_location": rng.choice([0, 1], size=n_normal, p=[0.95, 0.05]),
            "active_sessions_count": np.clip(rng.poisson(lam=1.4, size=n_normal) + 1, 1, 3),
            "minutes_since_last_login": np.clip(rng.normal(loc=780, scale=360, size=n_normal), 30, 4320).round(1),
            "session_duration_avg_min": np.clip(rng.normal(loc=55, scale=22, size=n_normal), 10, 240).round(1),
        }
    )

    # Simulated anomalous authentication behavior
    anomaly_hours = np.concatenate(
        [
            rng.uniform(0.0, 5.0, size=n_anomalies // 2),
            rng.uniform(22.0, 23.9, size=n_anomalies - n_anomalies // 2),
        ]
    )
    rng.shuffle(anomaly_hours)

    anomalies = pd.DataFrame(
        {
            "login_frequency_24h": np.clip(rng.normal(loc=24.0, scale=9.5, size=n_anomalies), 10, 80).round(1),
            "failed_login_frequency_1h": np.clip(rng.poisson(lam=6.5, size=n_anomalies) + 2, 2, 35),
            "hour_of_day": anomaly_hours.round(2),
            "is_new_device": rng.choice([0, 1], size=n_anomalies, p=[0.18, 0.82]),
            "location_change_km": np.clip(rng.normal(loc=3200, scale=1800, size=n_anomalies), 450, 12500).round(1),
            "is_new_location": rng.choice([0, 1], size=n_anomalies, p=[0.15, 0.85]),
            "active_sessions_count": np.clip(rng.integers(4, 11, size=n_anomalies), 4, 15),
            "minutes_since_last_login": np.clip(rng.uniform(0.5, 18.0, size=n_anomalies), 0.2, 45.0).round(1),
            "session_duration_avg_min": np.clip(rng.uniform(1.0, 14.0, size=n_anomalies), 0.5, 30.0).round(1),
        }
    )

    combined = pd.concat([normal, anomalies], ignore_index=True)
    combined = combined.sample(frac=1.0, random_state=random_state).reset_index(drop=True)
    return combined[FEATURE_COLUMNS]
