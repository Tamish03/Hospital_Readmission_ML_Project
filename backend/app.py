
import os
import time
import uuid
from datetime import datetime, timezone

from flask import Flask, jsonify, request
from flask_cors import CORS

from utils.preprocessor import validate_input, build_raw_patient_record
from utils.predictor import ModelPredictor

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

print("[*] Initializing model...")
start = time.time()
predictor = ModelPredictor()
print(f"[OK] Model loaded in {time.time() - start:.2f}s")

prediction_history = []
MAX_HISTORY = 200


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "model_loaded": predictor is not None,
        "model_type": "Ensemble (XGBoost + LightGBM + XGB-SMOTE)",
        "features": predictor.input_shape,
        "threshold": round(predictor.threshold, 4),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": "1.0.0",
    })


@app.route("/api/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json(force=True)
    except Exception:
        return jsonify({"error": "Invalid JSON in request body."}), 400

    if data is None:
        return jsonify({"error": "Request body must be valid JSON."}), 400

    is_valid, error_msg = validate_input(data)
    if not is_valid:
        return jsonify({"error": error_msg}), 422

    try:
        patient_record = build_raw_patient_record(data)

        result = predictor.predict(patient_record)

        prediction_id = str(uuid.uuid4())[:8]
        result["prediction_id"] = prediction_id
        result["timestamp"] = datetime.now(timezone.utc).isoformat()

        history_entry = {
            "id": prediction_id,
            "timestamp": result["timestamp"],
            "probability": result["readmission_probability"],
            "risk_level": result["risk_level"],
            "cluster_label": result["cluster_label"],
            "age": data.get("age"),
            "gender": data.get("gender"),
            "time_in_hospital": data.get("time_in_hospital"),
            "num_medications": data.get("num_medications"),
            "number_diagnoses": data.get("number_diagnoses"),
        }
        prediction_history.append(history_entry)
        if len(prediction_history) > MAX_HISTORY:
            prediction_history.pop(0)

        return jsonify(result)

    except Exception as e:
        print(f"Prediction error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "error": "An internal error occurred during prediction.",
            "detail": str(e),
        }), 500


@app.route("/api/analytics", methods=["GET"])
def analytics():
    total_predictions = len(prediction_history)

    if total_predictions > 0:
        probs = [p["probability"] for p in prediction_history]
        risk_counts = {"High": 0, "Medium": 0, "Low": 0}
        cluster_counts = {}
        for p in prediction_history:
            risk_counts[p["risk_level"]] = risk_counts.get(p["risk_level"], 0) + 1
            cl = p["cluster_label"]
            cluster_counts[cl] = cluster_counts.get(cl, 0) + 1

        avg_probability = round(sum(probs) / len(probs), 2)
        high_risk_count = risk_counts.get("High", 0)
    else:
        avg_probability = 0
        high_risk_count = 0
        risk_counts = {"High": 0, "Medium": 0, "Low": 0}
        cluster_counts = {}

    timeline = []
    for p in prediction_history[-30:]:
        timeline.append({
            "timestamp": p["timestamp"],
            "probability": p["probability"],
            "risk_level": p["risk_level"],
        })

    model_info = predictor.get_model_info()

    return jsonify({
        "total_predictions": total_predictions,
        "high_risk_count": high_risk_count,
        "avg_probability": avg_probability,
        "model_accuracy": model_info["metrics"]["accuracy"],
        "risk_distribution": risk_counts,
        "cluster_distribution": cluster_counts,
        "prediction_timeline": timeline,
        "recent_predictions": prediction_history[-10:][::-1],
        "top_readmission_factors": [
            {"factor": "Discharge to Skilled Nursing", "count": 3245},
            {"factor": "Diabetes with Complications", "count": 2891},
            {"factor": "Heart Failure", "count": 2456},
            {"factor": "COPD", "count": 1823},
            {"factor": "Pneumonia", "count": 1567},
            {"factor": "Renal Failure", "count": 1234},
            {"factor": "Septicemia", "count": 987},
        ],
        "model_metrics": model_info["metrics"],
    })


@app.route("/api/model-info", methods=["GET"])
def model_info():
    return jsonify(predictor.get_model_info())


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "true").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug)
