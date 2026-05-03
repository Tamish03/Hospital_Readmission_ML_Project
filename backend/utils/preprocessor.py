

VALID_RANGES = {
    "age": (0, 120),
    "admission_type_id": (1, 8),
    "discharge_disposition_id": (1, 30),
    "admission_source_id": (1, 26),
    "time_in_hospital": (1, 14),
    "num_lab_procedures": (0, 132),
    "num_procedures": (0, 6),
    "num_medications": (0, 81),
    "number_outpatient": (0, 42),
    "number_emergency": (0, 76),
    "number_inpatient": (0, 21),
    "number_diagnoses": (1, 16),
}

VALID_CATEGORIES = {
    "race": ["Caucasian", "AfricanAmerican", "Hispanic", "Asian", "Other", "Unknown"],
    "gender": ["Male", "Female", "Unknown/Invalid"],
    "max_glu_serum": ["None", ">200", ">300", "Norm"],
    "A1Cresult": ["None", ">7", ">8", "Norm"],
    "insulin": ["No", "Down", "Steady", "Up"],
    "diabetesMed": ["Yes", "No"],
    "change": ["Ch", "No"],
}

REQUIRED_NUMERIC_FIELDS = [
    "age", "time_in_hospital", "num_lab_procedures", "num_procedures",
    "num_medications", "number_outpatient", "number_emergency",
    "number_inpatient", "number_diagnoses",
    "admission_type_id", "discharge_disposition_id", "admission_source_id",
]

REQUIRED_CATEGORICAL_FIELDS = [
    "race", "gender", "max_glu_serum", "A1Cresult", "insulin",
    "diabetesMed", "change",
]

MEDICATION_FIELDS = [
    "metformin", "repaglinide", "nateglinide", "chlorpropamide",
    "glimepiride", "acetohexamide", "glipizide", "glyburide",
    "tolbutamide", "pioglitazone", "rosiglitazone", "acarbose",
    "miglitol", "troglitazone", "tolazamide", "examide",
    "citoglipton", "glyburide-metformin", "glipizide-metformin",
    "glimepiride-pioglitazone", "metformin-rosiglitazone",
    "metformin-pioglitazone",
]

VALID_MED_VALUES = ["No", "Down", "Steady", "Up"]


def validate_input(data: dict) -> tuple[bool, str]:
    if not isinstance(data, dict):
        return False, "Input must be a JSON object."

    for field in REQUIRED_NUMERIC_FIELDS:
        if field not in data:
            return False, f"Missing required field: '{field}'."
        val = data[field]
        if not isinstance(val, (int, float)):
            return False, f"Field '{field}' must be a number, got '{type(val).__name__}'."
        if field in VALID_RANGES:
            lo, hi = VALID_RANGES[field]
            if not (lo <= val <= hi):
                return False, f"Field '{field}' must be between {lo} and {hi}, got {val}."

    for field in REQUIRED_CATEGORICAL_FIELDS:
        if field not in data:
            return False, f"Missing required field: '{field}'."
        val = data[field]
        if not isinstance(val, str):
            return False, f"Field '{field}' must be a string, got '{type(val).__name__}'."
        if field in VALID_CATEGORIES and val not in VALID_CATEGORIES[field]:
            return False, (
                f"Field '{field}' must be one of {VALID_CATEGORIES[field]}, got '{val}'."
            )

    for field in MEDICATION_FIELDS:
        if field in data:
            val = data[field]
            if val not in VALID_MED_VALUES:
                return False, (
                    f"Medication field '{field}' must be one of {VALID_MED_VALUES}, got '{val}'."
                )

    for diag_field in ["diag_1", "diag_2", "diag_3"]:
        if diag_field in data and not isinstance(data[diag_field], str):
            return False, f"Field '{diag_field}' must be a string."

    return True, ""


def build_raw_patient_record(data: dict) -> dict:
    record = {}

    for field in REQUIRED_NUMERIC_FIELDS:
        record[field] = float(data[field])

    for field in REQUIRED_CATEGORICAL_FIELDS:
        record[field] = data[field]

    record["weight"] = data.get("weight", "Unknown")

    record["payer_code"] = data.get("payer_code", "Unknown")

    record["medical_specialty"] = data.get("medical_specialty", "Unknown")

    record["diag_1"] = data.get("diag_1", "250")  # Diabetes
    record["diag_2"] = data.get("diag_2", "250")
    record["diag_3"] = data.get("diag_3", "250")

    for field in MEDICATION_FIELDS:
        record[field] = data.get(field, "No")

    return record
