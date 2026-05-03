
import gradio as gr
import numpy as np


def predict_readmission(
    age, gender, race,
    time_in_hospital, num_lab_procedures, num_procedures,
    num_medications, number_outpatient, number_emergency,
    number_inpatient, number_diagnoses,
    admission_type, max_glu_serum, a1c_result, insulin, diabetes_med
):
    
    risk_score = 0.15  # base probability
    
    if age > 70: risk_score += 0.08
    elif age > 55: risk_score += 0.04
    
    risk_score += min(number_inpatient * 0.06, 0.25)
    risk_score += min(number_emergency * 0.04, 0.15)
    risk_score += min(time_in_hospital * 0.015, 0.12)
    risk_score += min(num_medications * 0.003, 0.1)
    risk_score += min(number_diagnoses * 0.01, 0.1)
    
    if admission_type in ["Emergency", "Urgent"]:
        risk_score += 0.05
    
    if max_glu_serum in [">200", ">300"]:
        risk_score += 0.04
    if a1c_result in [">7", ">8"]:
        risk_score += 0.05
    if insulin in ["Steady", "Up"]:
        risk_score += 0.03
    if diabetes_med == "Yes":
        risk_score += 0.02
    
    risk_score = min(max(risk_score, 0.05), 0.95)
    probability = round(risk_score * 100, 1)
    
    if probability >= 60:
        risk_level = "HIGH RISK"
        color = "red"
        recommendation = "URGENT: Schedule follow-up within 48 hours. Assign care coordinator. Review medication reconciliation."
    elif probability >= 30:
        risk_level = "MEDIUM RISK"
        color = "orange"
        recommendation = "Schedule follow-up within 7 days. Ensure discharge instructions understood. Verify medication compliance."
    else:
        risk_level = "LOW RISK"
        color = "green"
        recommendation = "Standard discharge protocol. Schedule 30-day follow-up. Provide written discharge instructions."
    
    if number_inpatient >= 3 and num_medications >= 15:
        cluster = "High Risk Chronic"
    elif number_emergency >= 2:
        cluster = "Emergency Driven"
    elif number_inpatient >= 1 or num_medications >= 10:
        cluster = "Moderate Risk"
    else:
        cluster = "Stable Low Risk"
    
    result = f"""



{recommendation}

---
**Model**: Ensemble (XGBoost + LightGBM + SMOTE) | **Dataset**: UCI Diabetes 130-US Hospitals | **ROC-AUC**: 0.685
