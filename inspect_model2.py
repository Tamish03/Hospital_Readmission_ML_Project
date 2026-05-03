"""Deep inspect preprocessing artifacts."""
import json, sys, joblib, numpy as np
sys.stdout.reconfigure(encoding='utf-8')

model_data = joblib.load('readmission_ensemble_model.joblib')
pa = model_data['preprocessing_artifacts']
fn = model_data['feature_names']

print("=== Preprocessing Artifacts ===")
print(f"Keys: {list(pa.keys())}")

# Encoder
enc = pa['encoder']
print(f"\nEncoder type: {type(enc)}")
if hasattr(enc, 'categories_'):
    print(f"  Number of categorical features encoded: {len(enc.categories_)}")
    for i, cats in enumerate(enc.categories_[:5]):
        print(f"  Feature {i}: {len(cats)} categories, first 5: {list(cats[:5])}")

# Scaler
scaler = pa['scaler']
print(f"\nScaler type: {type(scaler)}")
if hasattr(scaler, 'mean_'):
    print(f"  Number of features scaled: {len(scaler.mean_)}")
    print(f"  First 5 means: {scaler.mean_[:5]}")
    print(f"  First 5 scales: {scaler.scale_[:5]}")

# Numerical columns
num_cols = pa['num_cols']
print(f"\nNumerical columns ({len(num_cols)}):")
print(f"  {list(num_cols[:20])}")

# Categorical columns
cat_cols = pa['cat_cols']
print(f"\nCategorical columns ({len(cat_cols)}):")
print(f"  {list(cat_cols)}")

# Feature names from artifacts
af = pa['feature_names']
print(f"\nFeature names from artifacts ({len(af)}):")
print(f"  First 30: {list(af[:30])}")

# Full feature names from model dict
print(f"\nFull feature names ({len(fn)}):")
print(f"  First 30: {list(fn[:30])}")
print(f"  Last 10: {list(fn[-10:])}")

# Save complete feature info
info = {
    'feature_names': list(fn),
    'num_cols': list(num_cols),
    'cat_cols': list(cat_cols),
    'threshold': float(model_data['threshold']),
    'roc_auc': float(model_data['roc_auc']),
    'pr_auc': float(model_data['pr_auc']),
    'input_shape': int(model_data['input_shape']),
}

# Get top feature importances across models
models = model_data['models']
avg_imp = np.zeros(2336)
for m in models:
    if hasattr(m, 'feature_importances_'):
        avg_imp += m.feature_importances_
avg_imp /= len(models)

top_20_idx = np.argsort(avg_imp)[-20:][::-1]
top_features = []
for idx in top_20_idx:
    top_features.append({
        'index': int(idx),
        'name': fn[idx] if idx < len(fn) else f'feature_{idx}',
        'importance': float(avg_imp[idx])
    })
info['top_20_features'] = top_features

with open('model_info.json', 'w', encoding='utf-8') as f:
    json.dump(info, f, indent=2)

print("\nSaved model_info.json")
print(f"\nTop 20 features by importance:")
for f_info in top_features:
    print(f"  {f_info['name']}: {f_info['importance']:.6f}")
