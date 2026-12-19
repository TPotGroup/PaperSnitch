"""Survey-weighted regression on the score scale."""

import pandas as pd
import numpy as np
from scipy.stats import t


def fit(
    frame,
    outcome="CFDDS",
    exposure="quartile",
    model=3,
    weight="WTDRD1",
    education=False,
    energy=False,
    grouped_bmi=False,
    subgroup=None,
):
    numeric = [] if model == 1 else ["RIDAGEYR"]
    factors = []
    if model == 3:
        numeric += ["INDFMPIR"]
        factors += ["RIAGENDR", "RIDRETH1", "alc", "smoke"]
        if grouped_bmi:
            factors.append("bmi")
        else:
            numeric.append("BMXBMI")
        if education:
            factors.append("education")
        if energy:
            numeric.append("kcal")
    if subgroup:
        field, value = subgroup
        if field == "bmi":
            numeric.remove("BMXBMI")
        else:
            factors.remove(field)
    if exposure == "quartile":
        factors.insert(0, exposure)
    else:
        numeric.insert(0, exposure)
    f = frame.dropna(subset=[outcome, weight] + factors + numeric)
    if subgroup:
        f = f.loc[f[field] == value]
    x = f[numeric].copy()
    for var in factors:
        x = x.join(
            pd.get_dummies(f[var].astype(int), prefix=var, drop_first=True, dtype=float)
        )
    x.insert(0, "intercept", 1.0)
    names = list(x.columns)
    X = x.to_numpy(dtype=float)
    y = f[outcome].to_numpy()
    w = f[weight].to_numpy() / 2
    assert np.all(w > 0)
    w /= w.mean()
    root = np.sqrt(w)
    q, r = np.linalg.qr(X * root[:, None])
    b = np.linalg.solve(r, q.T @ (root * y))
    u = np.linalg.solve(r, q.T).T * (root * (y - X @ b))[:, None]
    # Taylor linearization. Center PSU totals within each stratum.
    psu = pd.DataFrame(u, index=f.index).groupby([f.SDMVSTRA, f.SDMVPSU]).sum()
    if subgroup:
        # Retain zero contributions from sampling units outside the domain.
        domain_df = len(psu) - psu.index.get_level_values(0).nunique()
        full = frame.groupby(["SDMVSTRA", "SDMVPSU"]).size().index
        psu = psu.reindex(full, fill_value=0)
    var = np.zeros(len(b))
    df = 1 - len(b)
    for _, block in psu.groupby(level=0):
        m = len(block)
        if m < 2:
            raise ValueError("Single PSU. Recheck the design.")
        var += (
            m / (m - 1) * ((block.values - block.values.mean(axis=0)) ** 2).sum(axis=0)
        )
        df += m - 1
    if subgroup:
        df = domain_df - len(b) + 1
    result = []
    for term in (
        ["quartile_2", "quartile_3", "quartile_4"]
        if exposure == "quartile"
        else [exposure]
    ):
        j = names.index(term)
        se = np.sqrt(var[j])
        margin = t.ppf(0.975, df) * se
        result.append(
            dict(
                outcome=outcome,
                model=model,
                term=term,
                n=len(y),
                df=df,
                points=b[j],
                se=se,
                low=b[j] - margin,
                high=b[j] + margin,
                p=2 * t.sf(abs(b[j] / se), df),
            )
        )
    return result
