"""Test all distinct binary splits of DSST under the reconstructed Table 3 model.

Input is the same analysis frame as linear.fit(). Returns aggregate results only.
Positive survey weights do not change whether logistic estimates are finite.
The stratum and cluster variables affect standard errors, not the point estimates.
"""

import numpy as np
import pandas as pd
from scipy.optimize import linprog
from scipy.special import expit


def separated(x, event):
    # A separating direction has nonnegative signed margins and at least one
    # positive margin. The bounds fix the scale of the linear program.
    z = x * (2 * event - 1)[:, None]
    result = linprog(
        -z.sum(axis=0),
        A_ub=-z,
        b_ub=np.zeros(len(event)),
        bounds=(-1, 1),
        method="highs",
    )
    if not result.success:
        raise RuntimeError(result.message)
    return -result.fun > 1e-6


def logistic(x, w, event):
    beta = np.zeros(x.shape[1])
    for _ in range(100):
        prob = expit(x @ beta)
        var = w * prob * (1 - prob)
        score = x.T @ (w * (event - prob))
        change = np.linalg.solve(x.T @ (x * var[:, None]), score)
        if max(abs(change)) < 1e-10 and max(abs(score)) < 1e-6:
            return beta
        beta += change
    raise RuntimeError("Logistic fit did not converge")


def sweep(frame):
    factors = ["quartile", "RIAGENDR", "RIDRETH1", "alc", "smoke"]
    numeric = ["RIDAGEYR", "BMXBMI", "INDFMPIR"]
    assert not frame[factors + numeric + ["WTDRD1", "CFDDS"]].isna().any().any()
    assert frame.quartile.nunique() == 4
    categories = pd.get_dummies(
        frame[factors].astype(int).astype("category"), drop_first=True, dtype=float
    )
    q4 = "quartile_" + str(int(frame.quartile.max()))
    index = 1 + categories.columns.get_loc(q4)
    scaled = (frame[numeric] - frame[numeric].mean()) / frame[numeric].std()
    x = np.column_stack((np.ones(len(frame)), categories, scaled))
    assert np.linalg.matrix_rank(x) == x.shape[1]
    w = (frame.WTDRD1 / frame.WTDRD1.mean()).to_numpy()
    assert np.all(w > 0)
    raw = frame.CFDDS.to_numpy()
    # XPORT may store zero as a floating-point value close to 0.
    assert np.allclose(raw, np.round(raw), rtol=0, atol=1e-9)
    y = np.round(raw).astype(int)
    ratios = []
    cutoffs = np.unique(y)[:-1]
    for k in cutoffs:
        event = (y > k).astype(float)
        if not separated(x, event):
            ratios.append(float(np.exp(logistic(x, w, event)[index])))
    # Reversing the event negates the log odds ratio for the same model.
    return {
        "score_splits": len(cutoffs),
        "finite_fits": len(ratios),
        "separated_fits": len(cutoffs) - len(ratios),
        "odds_ratio_above_cutoff": [min(ratios), max(ratios)],
        "odds_ratio_at_or_below_cutoff": [1 / max(ratios), 1 / min(ratios)],
    }
