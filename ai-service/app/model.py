"""Isolation Forest anomaly detection engine for CyberShield."""

from typing import Dict, Any, List, Optional, Tuple
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

from app.data_generator import FEATURE_COLUMNS, generate_synthetic_login_dataset
from app.schemas import AnomalyExplanation, LoginBehaviorFeatures

MIN_TRAINING_SAMPLES = 20

FEATURE_LABELS: Dict[str, str] = {
    "login_frequency_24h": "24h login frequency",
    "failed_login_frequency_1h": "1h failed login attempts",
    "hour_of_day": "login hour (24h)",
    "is_new_device": "new device indicator",
    "location_change_km": "location distance change (km)",
    "is_new_location": "new location indicator",
    "active_sessions_count": "concurrent active sessions",
    "minutes_since_last_login": "minutes since last login",
    "session_duration_avg_min": "average session duration (min)",
}

DISCLAIMER = (
    "Baseline Isolation Forest model trained on synthetic login activity data. "
    "Predictions are advisory anomaly indicators and do not guarantee real-world threat certainty."
)


class CyberShieldAnomalyDetector:
    """Encapsulates preprocessing, training, scoring, and explainability."""

    def __init__(self, contamination: float = 0.12, random_state: int = 42):
        self.model_name = "IsolationForest-v1"
        self.contamination = float(contamination)
        self.random_state = random_state
        self.scaler: Optional[StandardScaler] = None
        self.model: Optional[IsolationForest] = None
        self.feature_means: Dict[str, float] = {}
        self.feature_stds: Dict[str, float] = {}
        self.score_min: float = -0.25
        self.score_max: float = 0.25
        self.training_samples: int = 0
        self.data_source: str = "untrained"
        self.model_ready: bool = False

    def fit_dataframe(self, df: pd.DataFrame, data_source: str = "synthetic") -> Dict[str, Any]:
        """Validate, preprocess, and fit the Isolation Forest model."""
        if df is None or len(df) < MIN_TRAINING_SAMPLES:
            self.model_ready = False
            self.training_samples = 0 if df is None else int(len(df))
            self.data_source = "insufficient_data"
            return {
                "model_ready": False,
                "reason": f"At least {MIN_TRAINING_SAMPLES} training records are required; received {self.training_samples}.",
                "training_samples": self.training_samples,
            }

        clean_df = df[FEATURE_COLUMNS].copy()
        clean_df = clean_df.apply(pd.to_numeric, errors="coerce").fillna(0.0)

        self.scaler = StandardScaler()
        scaled = self.scaler.fit_transform(clean_df.values)

        self.model = IsolationForest(
            n_estimators=200,
            contamination=self.contamination,
            max_samples="auto",
            random_state=self.random_state,
        )
        self.model.fit(scaled)

        # Store baseline statistics for human-readable explanations
        for col in FEATURE_COLUMNS:
            mean_val = float(clean_df[col].mean())
            std_val = float(clean_df[col].std(ddof=0))
            self.feature_means[col] = round(mean_val, 3)
            self.feature_stds[col] = round(std_val if std_val > 1e-6 else 1.0, 3)

        raw_scores = self.model.decision_function(scaled)
        self.score_min = float(np.percentile(raw_scores, 1))
        self.score_max = float(np.percentile(raw_scores, 99))
        if self.score_max - self.score_min < 1e-6:
            self.score_max = self.score_min + 0.5

        preds = self.model.predict(scaled)
        flagged_count = int(np.sum(preds == -1))

        self.training_samples = int(len(clean_df))
        self.data_source = data_source
        self.model_ready = True

        return {
            "model_ready": True,
            "training_samples": self.training_samples,
            "flagged_in_training": flagged_count,
            "contamination": self.contamination,
            "score_range": {"min": round(self.score_min, 4), "max": round(self.score_max, 4)},
            "data_source": data_source,
        }

    def bootstrap_synthetic(self, sample_size: int = 600) -> Dict[str, Any]:
        """Train initial baseline using synthetic login telemetry."""
        df = generate_synthetic_login_dataset(n_samples=sample_size, random_state=self.random_state)
        return self.fit_dataframe(df, data_source="synthetic_baseline")

    def _classify_risk(self, normalized_score: int) -> str:
        if normalized_score >= 70:
            return "high"
        if normalized_score >= 30:
            return "medium"
        return "low"

    def _explain_record(self, values: Dict[str, float]) -> List[AnomalyExplanation]:
        explanations: List[Tuple[float, AnomalyExplanation]] = []

        for col in FEATURE_COLUMNS:
            val = float(values[col])
            mean = self.feature_means.get(col, 0.0)
            std = self.feature_stds.get(col, 1.0)
            z_score = abs(val - mean) / std if std > 1e-6 else 0.0
            label = FEATURE_LABELS[col]

            reason = None
            severity_score = z_score

            if col == "failed_login_frequency_1h" and val >= 3:
                reason = f"Elevated failed attempts ({int(val)} in 1h vs baseline avg {mean:.1f})."
                severity_score = max(severity_score, 2.6 if val >= 5 else 1.8)
            elif col == "login_frequency_24h" and val >= 10:
                reason = f"High login velocity ({val:.1f} logins in 24h vs baseline avg {mean:.1f})."
                severity_score = max(severity_score, 2.3 if val >= 18 else 1.6)
            elif col == "is_new_device" and val >= 1:
                reason = "Authentication attempted from an unrecognized device fingerprint."
                severity_score = max(severity_score, 1.7)
            elif col == "is_new_location" and val >= 1:
                reason = "Login originates from a location not previously associated with this account."
                severity_score = max(severity_score, 1.7)
            elif col == "location_change_km" and val >= 400:
                reason = f"Large location shift ({val:.0f} km from previous login vs baseline {mean:.0f} km)."
                severity_score = max(severity_score, 2.8 if val >= 1500 else 1.9)
            elif col == "active_sessions_count" and val >= 4:
                reason = f"Multiple concurrent active sessions ({int(val)} vs baseline avg {mean:.1f})."
                severity_score = max(severity_score, 2.0)
            elif col == "hour_of_day" and (val < 5.5 or val >= 22.0):
                reason = f"Off-hours authentication ({int(val):02d}:{int((val % 1) * 60):02d} vs normal daytime baseline)."
                severity_score = max(severity_score, 1.6)
            elif col == "minutes_since_last_login" and val <= 15:
                reason = f"Very short interval since previous login ({val:.1f} min)."
                severity_score = max(severity_score, 1.5)
            elif z_score >= 1.75:
                direction = "above" if val > mean else "below"
                reason = f"Unusual {label} ({val:.2f}, {z_score:.1f} sigma {direction} baseline mean {mean:.2f})."

            if reason:
                if severity_score >= 2.5:
                    contribution = "high"
                elif severity_score >= 1.6:
                    contribution = "medium"
                else:
                    contribution = "low"

                explanations.append(
                    (
                        severity_score,
                        AnomalyExplanation(
                            feature=col,
                            value=round(val, 2),
                            baseline_mean=round(mean, 2),
                            deviation_sigma=round(z_score, 2),
                            reason=reason,
                            contribution=contribution,
                        ),
                    )
                )

        explanations.sort(key=lambda pair: pair[0], reverse=True)
        return [item for _, item in explanations[:5]]

    def _safe_fallback_score(self, values: Dict[str, float]) -> Dict[str, Any]:
        """Conservative rule fallback when training data is insufficient."""
        risk = 10
        explanations: List[AnomalyExplanation] = []
        if values["failed_login_frequency_1h"] >= 3:
            risk += 35
            explanations.append(
                AnomalyExplanation(
                    feature="failed_login_frequency_1h",
                    value=values["failed_login_frequency_1h"],
                    baseline_mean=0.0,
                    deviation_sigma=0.0,
                    reason="Fallback check: elevated failed login frequency.",
                    contribution="high",
                )
            )
        if values["is_new_device"] >= 1:
            risk += 20
        if values["location_change_km"] >= 500:
            risk += 25
        risk = int(min(100, max(0, risk)))
        return {
            "model_name": f"{self.model_name}-fallback",
            "model_ready": False,
            "is_anomaly": risk >= 55,
            "anomaly_score": 0.0,
            "normalized_risk_score": risk,
            "risk_classification": self._classify_risk(risk),
            "explanations": explanations,
            "features_analyzed": values,
            "data_disclaimer": (
                "Insufficient training data for Isolation Forest; returning conservative fallback estimate."
            ),
        }

    def predict(self, record: LoginBehaviorFeatures) -> Dict[str, Any]:
        """Score a single login behavior feature vector."""
        values = {col: float(getattr(record, col)) for col in FEATURE_COLUMNS}

        if not self.model_ready or self.model is None or self.scaler is None:
            return self._safe_fallback_score(values)

        row_df = pd.DataFrame([values], columns=FEATURE_COLUMNS)
        scaled = self.scaler.transform(row_df.values)

        raw_pred = int(self.model.predict(scaled)[0])
        raw_score = float(self.model.decision_function(scaled)[0])

        # Lower decision_function values correspond to more anomalous points.
        # Map [score_min, score_max] inverted to [100, 0] with gentle calibration.
        denom = max(self.score_max - self.score_min, 1e-6)
        normalized = (self.score_max - raw_score) / denom * 100.0
        normalized_score = int(round(float(np.clip(normalized, 0, 100))))

        explanations = self._explain_record(values)

        # Ensure strongly flagged anomalies reflect appropriate risk band
        is_anomaly = raw_pred == -1 or normalized_score >= 68
        if raw_pred == -1 and normalized_score < 58:
            normalized_score = 58

        return {
            "model_name": self.model_name,
            "model_ready": True,
            "is_anomaly": is_anomaly,
            "anomaly_score": round(raw_score, 5),
            "normalized_risk_score": normalized_score,
            "risk_classification": self._classify_risk(normalized_score),
            "explanations": [exp.model_dump() for exp in explanations],
            "features_analyzed": values,
            "data_disclaimer": DISCLAIMER,
        }

    def get_status(self) -> Dict[str, Any]:
        return {
            "status": "ready" if self.model_ready else "insufficient_data",
            "model_name": self.model_name,
            "model_ready": self.model_ready,
            "training_samples": self.training_samples,
            "feature_columns": FEATURE_COLUMNS,
            "contamination": self.contamination,
            "data_source": self.data_source,
            "disclaimer": DISCLAIMER,
            "metrics_summary": {
                "score_min": round(self.score_min, 4),
                "score_max": round(self.score_max, 4),
                "feature_means": self.feature_means,
                "feature_stds": self.feature_stds,
            },
        }
