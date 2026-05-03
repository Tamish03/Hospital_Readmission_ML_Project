"""Extract feature names and model info from the saved ensemble model."""
import json
import sys
import joblib
import numpy as np

sys.stdout.reconfigure(encoding='utf-8')

print("Loading model...")
model_data = joblib.load('readmission_ensemble_model.joblib')

print(f"Type: {type(model_data)}")
print(f"Keys: {list(model_data.keys())}")
print(f"Threshold: {model_data['threshold']}")
print(f"ROC-AUC: {model_data['roc_auc']}")
print(f"PR-AUC: {model_data['pr_auc']}")
print(f"Input shape: {model_data['input_shape']}")
print(f"Feature names type: {type(model_data.get('feature_names'))}")
print(f"Preprocessing artifacts type: {type(model_data.get('preprocessing_artifacts'))}")

# Check if feature_names is populated
fn = model_data.get('feature_names')
if fn is not None:
    print(f"Feature names count: {len(fn)}")
    print(f"First 20: {list(fn[:20])}")
else:
    print("Feature names is None, trying to extract from models...")
    
models = model_data['models']
print(f"\nNumber of ensemble models: {len(models)}")

for i, m in enumerate(models):
    print(f"\nModel {i}: {type(m).__name__}")
    
    # Try different methods to get feature names
    if hasattr(m, 'feature_names_in_'):
        names = list(m.feature_names_in_)
        print(f"  feature_names_in_: {len(names)} features")
        print(f"  First 30: {names[:30]}")
        
        # Save to JSON
        with open('model_feature_names.json', 'w', encoding='utf-8') as f:
            json.dump(names, f)
        print(f"  Saved to model_feature_names.json")
        
    if hasattr(m, 'get_booster'):
        booster = m.get_booster()
        if hasattr(booster, 'feature_names'):
            bnames = booster.feature_names
            if bnames:
                print(f"  booster.feature_names: {len(bnames)}")
                print(f"  First 30: {bnames[:30]}")
                
    if hasattr(m, 'feature_name_'):
        ln = m.feature_name_
        if ln:
            print(f"  feature_name_: {len(ln)}")
            print(f"  First 30: {ln[:30]}")
    
    if hasattr(m, 'n_features_in_'):
        print(f"  n_features_in_: {m.n_features_in_}")
    
    if hasattr(m, 'feature_importances_'):
        imp = m.feature_importances_
        print(f"  feature_importances_: shape {imp.shape}")
        # Get top 10 by importance
        top_idx = np.argsort(imp)[-10:][::-1]
        print(f"  Top 10 indices: {top_idx}")

# Check preprocessing artifacts
pa = model_data.get('preprocessing_artifacts')
if pa is not None:
    print(f"\nPreprocessing artifacts: {type(pa)}")
    if isinstance(pa, dict):
        print(f"  Keys: {list(pa.keys())}")
else:
    print("\nPreprocessing artifacts is None")
