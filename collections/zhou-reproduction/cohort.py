"""Construct the study sample. No individual records leave the analysis process."""

import numpy as np


def select(data):
    older = data[data.RIDAGEYR >= 60]
    f = older.dropna(subset=["CFDCSR", "CFDAST", "CFDDS"]).copy()
    f["smoke"] = np.select(
        [
            f.SMQ020 == 2,
            (f.SMQ020 == 1) & (f.SMQ040 == 3),
            (f.SMQ020 == 1) & f.SMQ040.isin([1, 2]),
        ],
        [0, 1, 2],
        np.nan,
    )
    f["alc"] = f.ALQ101.where(f.ALQ101.isin([1, 2]))
    f["total"] = f.CFDCST1 + f.CFDCST2 + f.CFDCST3
    counts = {
        "all": len(data),
        "age_60_plus": len(older),
        "three_tests": len(f),
        "six_tests": int(f.total.count()),
    }
    f = f.dropna(
        subset="smoke alc INDFMPIR BMXBMI DR1TVB2 LBXSATSI LBXSASSI LBDSCHSI".split()
    ).copy()
    f["bmi"] = np.digitize(f.BMXBMI, [18.5, 25, 30])
    f["education"] = f.DMDEDUC2.where(f.DMDEDUC2.isin(range(1, 6)))
    f["kcal"] = f[["DR1TKCAL", "DR2TKCAL"]].mean(axis=1)
    food = f[["DR1TVB2", "DR2TVB2"]].mean(axis=1)
    s1, s2 = f.DS1TVB2, f.DS2TVB2
    # Inferred asymmetric supplement rule. This is a reconstruction.
    f["intake"] = food + ((s1 + s2) / 2).fillna(s1).fillna(0)
    counts.update(
        analysis=len(f),
        no_day2=int(f.DR2TVB2.isna().sum()),
        supplement_day2_only=int((s1.isna() & s2.notna()).sum()),
    )
    return f, counts


def classify(frame, weight="WTDRD1"):
    f = frame.copy()
    z = f.sort_values("intake", kind="stable")
    assert (z[weight] > 0).all()
    crossings = np.searchsorted(
        z[weight].cumsum(), np.array([0.25, 0.5, 0.75]) * z[weight].sum()
    )
    boundaries = z.intake.to_numpy()[crossings]
    f["quartile"] = np.digitize(f.intake, boundaries, right=True) + 1
    return f, boundaries


def alternatives(f):
    first = f.copy()
    first["intake"] = first.DR1TVB2 + first.DS1TVB2.fillna(0)
    first["kcal"] = first.DR1TKCAL
    both = f[
        (f.DR1DRSTZ == 1) & (f.DR2DRSTZ == 1) & f.DR2TVB2.notna() & (f.WTDR2D > 0)
    ].copy()
    both["intake"] = (
        both.DR1TVB2 + both.DR2TVB2 + both.DS1TVB2.fillna(0) + both.DS2TVB2.fillna(0)
    ) / 2
    return [
        ("reconstruction", f, "WTDRD1"),
        ("first_day", first, "WTDRD1"),
        ("both_days", both, "WTDR2D"),
    ]
