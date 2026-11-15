"""
Cross-check for the demand model: trains scikit-learn's reference implementations on the exact
same synthetic data and split as src/lib/demand/train.ts, so our own TypeScript gradient
boosting / random forest / ridge can be compared with well-known libraries.

  npx tsx scripts/ml/export-synthetic.ts
  python scripts/ml/crosscheck_sklearn.py

The data is SYNTHETIC (see src/lib/demand/synthetic.ts).
"""
import csv
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rows = list(csv.reader(open("evals/demand-synthetic.csv", encoding="utf-8")))
header, data = rows[0], rows[1:]
nf = len(header) - 3
X = np.array([[float(v) for v in r[:nf]] for r in data])
cap = np.array([float(r[nf]) for r in data])
y = np.array([float(r[nf + 1]) for r in data])
split = np.array([r[nf + 2] for r in data])
fit = np.isin(split, ["train", "validation"])  # same as train.ts: refit on train + validation
test = split == "test"

models = {
    "Ridge regression (alpha=1)": make_pipeline(StandardScaler(), Ridge(alpha=1.0)),
    "Random forest (60 trees, depth 10)": RandomForestRegressor(n_estimators=60, max_depth=10, min_samples_leaf=5, max_features=0.6, random_state=7),
    "Gradient boosting (200 trees, depth 3, lr 0.1)": GradientBoostingRegressor(n_estimators=200, max_depth=3, learning_rate=0.1, subsample=0.8, min_samples_leaf=10, random_state=11),
}
print(f"{'model (scikit-learn)':48} {'test MAE':>9} {'test RMSE':>10} {'test R2':>8}")
for name, m in models.items():
    m.fit(X[fit], y[fit])
    p = np.clip(m.predict(X[test]), 0, cap[test])
    print(f"{name:48} {mean_absolute_error(y[test], p):9.2f} {np.sqrt(mean_squared_error(y[test], p)):10.2f} {r2_score(y[test], p):8.2f}")
