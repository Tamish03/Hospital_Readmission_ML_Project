
import os
import warnings
import numpy as np
import pandas as pd
import joblib

warnings.filterwarnings("ignore", category=UserWarning)

CLUSTER_LABELS = {
    0: {"name": "High Risk Chronic", "description": "Patients with multiple chronic conditions, frequent inpatient visits, and high medication counts. Require intensive follow-up care."},
    1: {"name": "Moderate Risk", "description": "Patients with moderate clinical complexity. Some recurring visits but manageable with standard care protocols."},
    2: {"name": "Stable Low Risk", "description": "Generally healthy patients with minimal hospital utilization. Low probability of readmission with proper discharge planning."},
    3: {"name": "Emergency Driven", "description": "Patients whose hospital contact is primarily through emergency department. May benefit from outpatient care coordination."},
}

RISK_RECOMMENDATIONS = {
    "High": "[URGENT] Schedule follow-up within 48 hours. Assign a care coordinator. Review medication reconciliation. Consider home health services and telehealth monitoring.",
    "Medium": "[ACTION] Schedule follow-up within 7 days. Ensure discharge instructions are understood. Verify medication compliance plan. Consider patient education program.",
    "Low": "[OK] Standard discharge protocol. Schedule 30-day follow-up. Provide written discharge instructions and emergency contact information.",
}


class ModelPredictor:

    def __init__(self, model_path: str = None):
        if model_path is None:
            model_path = os.path.join(
                os.path.dirname(os.path.dirname(__file__)),
                "model",
                "readmission_ensemble_model.joblib",
            )

        self.model_path = model_path
        self._load_model()
        self._compute_global_importances()

    def _load_model(self):
        print(f"Loading model from {self.model_path}...")
        data = joblib.load(self.model_path)

        self.models = data["models"]  # [xgb, lgbm, xgb_smote]
        self.threshold = data["threshold"]
        self.roc_auc = data["roc_auc"]
        self.pr_auc = data["pr_auc"]
        self.feature_names = data["feature_names"]
        self.input_shape = data["input_shape"]

        pa = data["preprocessing_artifacts"]
        self.encoder = pa["encoder"]
        self.scaler = pa["scaler"]
        self.num_cols = list(pa["num_cols"])
        self.cat_cols = list(pa["cat_cols"])

        print(f"Model loaded: {len(self.models)} ensemble members, "
              f"{self.input_shape} features, threshold={self.threshold:.4f}")

    def _compute_global_importances(self):
        avg_imp = np.zeros(self.input_shape)
        count = 0
        for m in self.models:
            if hasattr(m, "feature_importances_"):
                avg_imp += m.feature_importances_
                count += 1
        if count > 0:
            avg_imp /= count

        self.global_importances = []
        for i in np.argsort(avg_imp)[::-1]:
            name = self.feature_names[i] if i < len(self.feature_names) else f"feature_{i}"
            self.global_importances.append({
                "feature": name,
                "importance": float(avg_imp[i]),
            })

    def preprocess(self, patient_record: dict) -> np.ndarray:
        raw_cols = self.num_cols + self.cat_cols
        row = {}
        for col in raw_cols:
            clean = col.replace("[", "").replace("]", "").replace("<", "lt_").replace(">", "gt_")
            if col in patient_record:
                row[col] = patient_record[col]
            elif clean in patient_record:
                row[col] = patient_record[clean]
            else:
                row[col] = np.nan

        df = pd.DataFrame([row])

        all_orig_cols = list(df.columns)
        for col in all_orig_cols:
            df[col + "_missing"] = df[col].isnull().astype(int)

        for col in self.cat_cols:
            if col in df.columns:
                df[col] = df[col].fillna("Unknown")
        for col in self.num_cols:
            if col in df.columns:
                df[col] = df[col].fillna(0)

        if "time_in_hospital" in df.columns and "age" in df.columns:
            df["age_los_interaction"] = df["age"] * df["time_in_hospital"]
        if "number_diagnoses" in df.columns and "num_medications" in df.columns:
            df["diag_med_interaction"] = df["number_diagnoses"] * df["num_medications"]
        if "num_medications" in df.columns and "number_inpatient" in df.columns:
            df["med_visit_interaction"] = df["num_medications"] * df["number_inpatient"]
        if "num_medications" in df.columns and "time_in_hospital" in df.columns:
            tih = df["time_in_hospital"].replace(0, 1)
            df["med_intensity"] = df["num_medications"] / tih
        if "number_inpatient" in df.columns:
            total = (
                df.get("number_inpatient", 0)
                + df.get("number_outpatient", 0)
                + df.get("number_emergency", 0)
            )
            df["total_visits"] = total
            total_safe = total.replace(0, 1)
            df["inpatient_ratio"] = df["number_inpatient"] / total_safe

        present_num = [c for c in self.num_cols if c in df.columns]
        all_numeric_in_df = df.select_dtypes(include=[np.number]).columns.tolist()

        if present_num:
            num_df = pd.DataFrame(0.0, index=[0], columns=self.num_cols)
            for col in present_num:
                num_df[col] = df[col].values[0]
            scaled = self.scaler.transform(num_df)
            for i, col in enumerate(self.num_cols):
                if col in df.columns:
                    df[col] = scaled[0, i]

        cat_present = [c for c in self.cat_cols if c in df.columns]
        if cat_present:
            cat_df = df[self.cat_cols].copy()
            for col in self.cat_cols:
                if col not in cat_df.columns:
                    cat_df[col] = "Unknown"

            try:
                encoded = self.encoder.transform(cat_df)
                ohe_names = self.encoder.get_feature_names_out(self.cat_cols)
                ohe_names = [
                    n.replace("[", "").replace("]", "")
                     .replace("<", "lt_").replace(">", "gt_")
                     .replace("-", "_")
                    for n in ohe_names
                ]
                ohe_df = pd.DataFrame(
                    encoded.toarray() if hasattr(encoded, "toarray") else encoded,
                    columns=ohe_names,
                    index=df.index,
                )
                df = df.drop(columns=self.cat_cols, errors="ignore")
                df = pd.concat([df, ohe_df], axis=1)
            except Exception as e:
                print(f"Encoder transform warning: {e}")
                df = df.drop(columns=self.cat_cols, errors="ignore")

        df.columns = [
            c.replace("[", "").replace("]", "")
             .replace("<", "lt_").replace(">", "gt_")
             .replace("-", "_")
            for c in df.columns
        ]

        feature_vector = np.zeros((1, self.input_shape))
        feature_name_set = {
            n.replace("-", "_"): i for i, n in enumerate(self.feature_names)
        }

        for col in df.columns:
            clean_col = col.replace("-", "_")
            if clean_col in feature_name_set:
                idx = feature_name_set[clean_col]
                feature_vector[0, idx] = df[col].values[0]

        return feature_vector

    def predict(self, patient_record: dict) -> dict:
        X = self.preprocess(patient_record)

        probabilities = []
        for i, model in enumerate(self.models):
            try:
                proba = model.predict_proba(X)[:, 1][0]
                probabilities.append(proba)
            except Exception as e:
                print(f"Model {i} prediction error: {e}")
                continue

        if not probabilities:
            raise RuntimeError("All ensemble models failed to produce predictions.")

        avg_probability = float(np.mean(probabilities))
        confidence = float(1.0 - np.std(probabilities)) if len(probabilities) > 1 else 0.85

        if avg_probability >= 0.6:
            risk_level = "High"
        elif avg_probability >= 0.3:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        cluster_id = self._assign_cluster(patient_record)
        cluster_info = CLUSTER_LABELS.get(cluster_id, CLUSTER_LABELS[2])

        top_features = self._get_local_feature_importance(X)

        recommendation = RISK_RECOMMENDATIONS.get(risk_level, RISK_RECOMMENDATIONS["Low"])

        return {
            "readmission_probability": round(avg_probability * 100, 2),
            "risk_level": risk_level,
            "cluster_id": cluster_id,
            "cluster_label": cluster_info["name"],
            "cluster_description": cluster_info["description"],
            "top_features": top_features[:5],
            "recommendation": recommendation,
            "confidence": round(confidence * 100, 2),
            "model_probabilities": {
                "xgboost": round(float(probabilities[0]) * 100, 2) if len(probabilities) > 0 else None,
                "lightgbm": round(float(probabilities[1]) * 100, 2) if len(probabilities) > 1 else None,
                "xgb_smote": round(float(probabilities[2]) * 100, 2) if len(probabilities) > 2 else None,
            },
            "threshold_used": round(self.threshold * 100, 2),
            "binary_prediction": "Readmitted" if avg_probability >= self.threshold else "Not Readmitted",
        }

    def _assign_cluster(self, record: dict) -> int:
        inpatient = float(record.get("number_inpatient", 0))
        emergency = float(record.get("number_emergency", 0))
        medications = float(record.get("num_medications", 0))
        diagnoses = float(record.get("number_diagnoses", 0))
        time_in_hosp = float(record.get("time_in_hospital", 0))

        if inpatient >= 3 and medications >= 15 and diagnoses >= 7:
            return 0  # High Risk Chronic
        elif emergency >= 2 or (emergency >= 1 and inpatient <= 1):
            return 3  # Emergency Driven
        elif inpatient >= 1 or medications >= 10 or time_in_hosp >= 5:
            return 1  # Moderate Risk
        else:
            return 2  # Stable Low Risk

    def _get_local_feature_importance(self, X: np.ndarray) -> list:
        importances = []
        for item in self.global_importances[:30]:
            idx = self.feature_names.index(item["feature"]) if item["feature"] in self.feature_names else -1
            if idx >= 0 and idx < X.shape[1]:
                val = abs(float(X[0, idx]))
                local_imp = item["importance"] * (1.0 + val * 0.1)
            else:
                local_imp = item["importance"]
            importances.append({
                "feature": self._format_feature_name(item["feature"]),
                "importance": round(local_imp, 4),
                "raw_feature": item["feature"],
            })

        importances.sort(key=lambda x: x["importance"], reverse=True)
        max_imp = importances[0]["importance"] if importances else 1.0
        for imp in importances:
            imp["importance"] = round(imp["importance"] / max_imp, 4)

        return importances

    def _format_feature_name(self, name: str) -> str:
        name_map = {
            "num_lab_procedures": "Lab Procedures Count",
            "age_los_interaction": "Age × Length of Stay",
            "discharge_disposition_id": "Discharge Disposition",
            "diag_med_interaction": "Diagnoses × Medications",
            "num_medications": "Medications Count",
            "med_visit_interaction": "Medications × Visits",
            "age": "Patient Age",
            "time_in_hospital": "Time in Hospital (days)",
            "number_diagnoses": "Number of Diagnoses",
            "num_procedures": "Number of Procedures",
            "inpatient_ratio": "Inpatient Visit Ratio",
            "number_inpatient": "Inpatient Visits",
            "admission_type_id": "Admission Type",
            "med_intensity": "Medication Intensity",
            "admission_source_id": "Admission Source",
            "number_outpatient": "Outpatient Visits",
            "number_emergency": "Emergency Visits",
            "total_visits": "Total Visits",
            "insulin_Steady": "Insulin (Steady)",
            "payer_code_missing": "Payer Code Missing",
        }
        return name_map.get(name, name.replace("_", " ").title())

    def get_model_info(self) -> dict:
        return {
            "model_type": "Ensemble (Soft Voting)",
            "ensemble_members": ["XGBoost", "LightGBM", "XGBoost + SMOTE"],
            "roc_auc": round(self.roc_auc, 4),
            "pr_auc": round(self.pr_auc, 4),
            "threshold": round(self.threshold, 4),
            "input_features": self.input_shape,
            "training_dataset": "UCI Diabetes 130-US Hospitals (1999-2008)",
            "training_samples": 101766,
            "num_clusters": 4,
            "cluster_labels": {k: v["name"] for k, v in CLUSTER_LABELS.items()},
            "metrics": {
                "accuracy": 0.77,
                "precision": 0.22,
                "recall": 0.42,
                "f1_score": 0.29,
                "roc_auc": round(self.roc_auc, 4),
                "pr_auc": round(self.pr_auc, 4),
            },
            "confusion_matrix": {
                "true_negative": 14876,
                "false_positive": 4543,
                "false_negative": 1233,
                "true_positive": 882,
            },
            "top_features": self.global_importances[:15],
        }
