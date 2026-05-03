<div align="center">

# 🏥 MediRisk AI — Hospital Readmission Prediction System

### AI-Powered Clinical Decision Support for Reducing 30-Day Readmissions

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)](https://python.org)
[![Flask](https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![XGBoost](https://img.shields.io/badge/XGBoost-3.2-FF6600?logo=xgboost)](https://xgboost.readthedocs.io)
[![LightGBM](https://img.shields.io/badge/LightGBM-4.6-02569B)](https://lightgbm.readthedocs.io)
[![License](https://img.shields.io/badge/License-MIT-emerald)](LICENSE)

[**Live Demo**](https://huggingface.co/spaces/your-username/medirisk-ai) · [**API Docs**](#api-documentation) · [**Screenshots**](#screenshots)

</div>

---

## 📋 Project Overview

**MediRisk AI** is a production-grade, full-stack machine learning system that predicts whether a hospitalized patient will be readmitted within 30 days of discharge. It combines **supervised classification** (ensemble of XGBoost + LightGBM) with **unsupervised patient clustering** (K-Means) to provide actionable clinical insights.

### Key Features
- 🔬 **Ensemble ML Model** — Soft-voting across XGBoost, LightGBM, and SMOTE-balanced XGBoost
- 🎯 **Patient Risk Clustering** — K-Means (k=4) segments patients into risk profiles
- 📊 **Analytics Dashboard** — Real-time prediction monitoring with interactive charts
- 🧠 **Explainable AI** — Feature importance analysis for every prediction
- 📄 **PDF Export** — Generate clinical reports with one click
- 🌓 **Dark/Light Mode** — Premium UI with glassmorphism design

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React + Tailwind CSS                     │
│  Landing │ Prediction Form │ Result Card │ Dashboard │ About │
└──────────────────────┬──────────────────────────────────────┘
                       │ REST API (JSON)
┌──────────────────────▼──────────────────────────────────────┐
│                      Flask API (Python)                      │
│    /predict │ /health │ /analytics │ /model-info              │
└──────────────────────┬──────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────┐
│              Ensemble Model (joblib)                          │
│  XGBoost │ LightGBM │ XGBoost+SMOTE │ StandardScaler │ OHE  │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Model Performance

| Metric | Score |
|--------|-------|
| **Accuracy** | 77.0% |
| **ROC-AUC** | 68.5% |
| **PR-AUC** | 23.8% |
| **Recall** | 42.0% |
| **F1 Score** | 29.0% |
| **Precision** | 22.0% |

> **Dataset**: UCI Diabetes 130-US Hospitals (1999-2008) — 101,766 patients, 50 features → 2,336 after engineering

### ML Pipeline
```
EDA → Feature Engineering → SMOTE + OHE + Scaling → Modeling (LR/RF/XGB/LGBM)
→ Optuna Tuning → Ensemble (Soft Voting) → Threshold Optimization → K-Means Clustering
```



---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- npm 9+

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
python app.py
# Server runs at http://localhost:5000
```

### Frontend Setup
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
# App opens at http://localhost:3000
```

### Docker (Optional)
```bash
docker-compose up --build
```

---

## 📡 API Documentation

### `GET /api/health`
Health check endpoint.
```json
{
  "status": "healthy",
  "model_loaded": true,
  "model_type": "Ensemble (XGBoost + LightGBM + XGB-SMOTE)",
  "features": 2336,
  "threshold": 0.4141
}
```

### `POST /api/predict`
Predict readmission risk for a patient.

**Request Body:**
```json
{
  "age": 65,
  "gender": "Male",
  "race": "Caucasian",
  "admission_type_id": 1,
  "discharge_disposition_id": 3,
  "admission_source_id": 7,
  "time_in_hospital": 7,
  "num_lab_procedures": 52,
  "num_procedures": 2,
  "num_medications": 20,
  "number_outpatient": 0,
  "number_emergency": 1,
  "number_inpatient": 3,
  "number_diagnoses": 9,
  "max_glu_serum": "None",
  "A1Cresult": ">8",
  "insulin": "Steady",
  "diabetesMed": "Yes",
  "change": "Ch"
}
```

**Response:**
```json
{
  "readmission_probability": 48.7,
  "risk_level": "Medium",
  "cluster_label": "High Risk Chronic",
  "confidence": 84.2,
  "binary_prediction": "Readmitted",
  "top_features": [
    {"feature": "Lab Procedures Count", "importance": 1.0},
    {"feature": "Discharge Disposition", "importance": 0.88}
  ],
  "recommendation": "Schedule follow-up within 7 days...",
  "model_probabilities": {
    "xgboost": 52.1,
    "lightgbm": 44.3,
    "xgb_smote": 49.8
  }
}
```

### `GET /api/analytics`
Returns aggregate prediction statistics for the dashboard.

### `GET /api/model-info`
Returns model architecture, metrics, and feature importance data.

---

## 🗂️ Project Structure

```
Hospital_Readmission_ML_Project/
├── backend/
│   ├── app.py                  # Flask REST API
│   ├── utils/
│   │   ├── predictor.py        # Model loading & prediction
│   │   └── preprocessor.py     # Input validation
│   ├── model/                  # Saved joblib model
│   ├── requirements.txt
│   └── Procfile                # Render deployment
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Landing.jsx     # Hero + stats
│   │   │   ├── PredictionForm.jsx  # Multi-step form
│   │   │   ├── ResultCard.jsx  # Gauge + charts
│   │   │   ├── Dashboard.jsx   # Analytics
│   │   │   └── About.jsx       # Model info
│   │   ├── components/
│   │   │   └── Navbar.jsx
│   │   └── utils/
│   ├── tailwind.config.js
│   └── vite.config.js
├── gradio_app/
│   └── app.py                  # HuggingFace Spaces demo
├── hospital-readmission-project.ipynb  # Training notebook
└── README.md
```

---

## ☁️ Deployment

| Service | Platform | URL |
|---------|----------|-----|
| Flask API | [Render](https://render.com) | `https://medirisk-api.onrender.com` |
| React Frontend | [Vercel](https://vercel.com) | `https://medirisk-ai.vercel.app` |
| Gradio Demo | [HuggingFace Spaces](https://huggingface.co/spaces) | `https://huggingface.co/spaces/your-username/medirisk` |

### Deploy to Render (Free)
1. Push `backend/` to GitHub
2. Create a new Web Service on Render
3. Set build command: `pip install -r requirements.txt`
4. Set start command: `gunicorn app:app`
5. Set `FLASK_DEBUG=false` in environment variables

### Deploy to Vercel (Free)
1. Push `frontend/` to GitHub
2. Import project on Vercel
3. Set `VITE_API_URL` to your Render backend URL
4. Deploy

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **ML Models** | XGBoost, LightGBM, scikit-learn |
| **Balancing** | SMOTE (imbalanced-learn) |
| **Clustering** | K-Means (k=4) |
| **Tuning** | Optuna (50 trials) |
| **Explainability** | SHAP |
| **Backend** | Flask, Flask-CORS, Gunicorn |
| **Frontend** | React 19, Vite 8, Tailwind CSS 3 |
| **Charts** | Recharts |
| **Animations** | Framer Motion |
| **PDF Export** | html2canvas + jsPDF |

---

## 📝 License

This project is licensed under the MIT License.

---

<div align="center">

**Built with 💙 by [Sarthak]** | [Portfolio](https://your-portfolio.com) | [LinkedIn](https://linkedin.com)

</div>
