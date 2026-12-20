"""Independent check of Zhou (2023), Tables 1 and 2, from 2011-14 NHANES.
Run python descriptive.py /path/to/XPT-directory with pandas and numpy.
All outputs are aggregates. The inferred choices may differ from the author's code.
"""

import json
import sys
from pathlib import Path
import numpy as np
import pandas as pd

TRIALS = ["CFDCST1", "CFDCST2", "CFDCST3"]
SCORES = ["CFDCSR", "CFDAST", "CFDDS"]
FIELDS = {
    "DEMO": "RIDAGEYR RIAGENDR RIDRETH1 INDFMPIR SDMVPSU SDMVSTRA",
    "BMX": "BMXBMI",
    "CFQ": " ".join(TRIALS + SCORES),
    "SMQ": "SMQ020 SMQ040",
    "ALQ": "ALQ101",
    "BIOPRO": "LBXSATSI LBXSASSI LBDSCHSI",
    "DR1TOT": "WTDRD1 WTDR2D DR1TKCAL DR1TVB2",
    "DR2TOT": "DR2TKCAL DR2TVB2",
    "DS1TOT": "DS1TVB2",
    "DS2TOT": "DS2TVB2",
}
# Table 1. Categories in ascending NHANES code order, smoking in never/former/current order.
MARGINS = {
    "RIAGENDR": ([1144, 1182], [46.65, 53.35]),
    "AgeBand": ([1184, 640, 502], [53.36, 27.04, 19.60]),
    "RIDRETH1": ([200, 225, 1190, 521, 190], [3.42, 3.52, 80.23, 7.89, 4.94]),
    "ALQ101": ([1624, 702], [73.33, 26.67]),
    "Smoking": ([1134, 899, 293], [49.65, 39.31, 11.04]),
    "BodyMass": ([29, 580, 822, 895], [1.23, 24.97, 36.39, 37.41]),
}
# Table 1 overall, then Table 2 ordered by B2 group. Each triple is p25, median, p75.
TARGETS = {
    "RIDAGEYR": [[63, 68, 74]],
    "INDFMPIR": [[1.7, 3.18, 5]],
    "BMXBMI": [[24.8, 28.1, 32.1]],
    "Calories": [[1424.66, 1810, 2273.71]],
    "B2": [
        [1.70, 2.54, 3.89],
        [1.07, 1.29, 1.47],
        [1.89, 2.06, 2.28],
        [2.89, 3.18, 3.46],
        [4.41, 5.26, 22.01],
    ],
    "CFDAST": [[14, 18, 22], [13, 17, 20], [14, 18, 21], [14, 18, 22], [15, 19, 23]],
    "CFDCST1": [[4, 5, 6]] * 5,
    "CFDCST2": [[6, 7, 8]] * 4 + [[6, 7, 9]],
    "CFDCST3": [[7, 8, 9]] * 5,
    "CERAD": [[17, 20, 23]] * 4 + [[18, 20, 23.30]],
    "CFDCSR": [[5, 7, 8], [5, 6, 8], [5, 7, 8], [5, 6, 8], [5, 7, 8]],
    "CFDDS": [
        [42, 54, 64],
        [37, 51.97, 62],
        [42, 51, 63],
        [42.89, 54, 65.27],
        [47, 56, 66],
    ],
    "LBXSATSI": [[16, 20, 25], [15, 18, 24], [16, 19, 25], [17, 20, 26], [17, 21, 26]],
    "LBXSASSI": [[20, 23, 27], [19, 22, 27], [20, 22, 27], [21, 24, 27], [22, 25, 28]],
    "LBDSCHSI": [
        [4.14, 4.89, 5.66],
        [4.24, 4.83, 5.77],
        [4.09, 4.89, 5.60],
        [4.06, 4.89, 5.70],
        [4.19, 4.94, 5.66],
    ],
}


def load(folder):
    parts = []
    for name, fields in FIELDS.items():
        files = [folder / f"{name}_{cycle}.xpt" for cycle in ["G", "H"]]
        parts.append(
            pd.concat(
                [
                    pd.read_sas(file, encoding=None).set_index("SEQN")[fields.split()]
                    for file in files
                ],
                verify_integrity=True,
            )
        )
    data = pd.concat(parts, axis=1).sort_index()
    # Some pandas XPORT versions decode SAS zero as a tiny positive float.
    return data.mask(data.abs() < 1e-70, 0)


def groups(frame, intake):
    order = intake.sort_values(kind="stable")
    w = frame.WT.loc[order.index].cumsum().to_numpy()
    cuts = order.to_numpy()[np.searchsorted(w / w[-1], [0.25, 0.50, 0.75])]
    group = np.searchsorted(cuts, intake, side="left") + 1
    return frame.assign(Group=group), cuts


def cohort(data):
    older = data.loc[data.RIDAGEYR >= 60].copy()
    older["Smoking"] = np.select(
        [
            older.SMQ020 == 2,
            (older.SMQ020 == 1) & (older.SMQ040 == 3),
            (older.SMQ020 == 1) & older.SMQ040.isin([1, 2]),
        ],
        [0, 1, 2],
        np.nan,
    )
    tested = older.dropna(subset=SCORES)
    e = (
        tested.loc[tested.ALQ101.isin([1, 2])]
        .dropna(
            subset=[
                "Smoking",
                "INDFMPIR",
                "BMXBMI",
                "DR1TVB2",
                "LBXSATSI",
                "LBXSASSI",
                "LBDSCHSI",
            ]
        )
        .copy()
    )
    assert (e.WTDRD1 > 0).all()
    e["WT"] = e.WTDRD1 / 2
    e["BodyMass"] = np.digitize(e.BMXBMI, [18.5, 25, 30])
    e["AgeBand"] = np.digitize(e.RIDAGEYR, [70, 80])
    e["CERAD"] = e[TRIALS].sum(axis=1, min_count=3)
    e["Calories"] = e[["DR1TKCAL", "DR2TKCAL"]].mean(axis=1)
    e["Food"] = e[["DR1TVB2", "DR2TVB2"]].mean(axis=1)
    # Inferred asymmetric rule. The paper does not give code for missing supplement values.
    supp = ((e.DS1TVB2 + e.DS2TVB2) / 2).fillna(e.DS1TVB2).fillna(0)
    e["B2"] = e.Food + supp
    e, cuts = groups(e, e.B2)
    flow = {
        "survey": len(data),
        "age60plus": len(older),
        "all_six_scores": len(older.dropna(subset=SCORES + TRIALS)),
        "three_required_scores": len(tested),
        "excluded_cognitive_inferred": len(older) - len(tested),
        "excluded_other_inferred": len(tested) - len(e),
        "excluded_cognitive_printed": 698,
        "excluded_other_printed": 608,
        "matched_sample": len(e),
        "complete_early_trials": int(e.CERAD.count()),
        "day1_only": int(e.DR2TVB2.isna().sum()),
        "day2_supplement_b2_recorded_without_day1_value": int(
            (e.DS1TVB2.isna() & e.DS2TVB2.notna()).sum()
        ),
        "b2_upper_limits_inclusive": cuts.tolist(),
    }
    return e, flow


def quantile(frame, field):
    # Linear interpolation of cumulative weights. Preserve original order for ties.
    t = frame.dropna(subset=[field]).sort_values(field, kind="stable")
    x = t.WT.to_numpy().cumsum()
    return np.interp([0.25, 0.50, 0.75], x / x[-1], t[field].to_numpy())


def report(data):
    e, flow = cohort(data)
    margins = {}
    for key, (n, pct) in MARGINS.items():
        block = e.groupby(key).WT.agg(["size", "sum"])
        actual = [
            block["size"].tolist(),
            (block["sum"] * 100 / e.WT.sum()).round(2).tolist(),
        ]
        margins[key] = {
            "observed": actual,
            "printed": [n, pct],
            "match": actual == [n, pct],
        }
    bins = [t for _, t in e.groupby("Group")]
    counts = [len(t) for t in bins]
    stats = {}
    disagreements = []
    for field, refs in TARGETS.items():
        values = [quantile(d, field).round(2).tolist() for d in [e, *bins][: len(refs)]]
        stats[field] = values
        if values != refs:
            disagreements.append({"name": field, "observed": values, "printed": refs})
    alt = e.Food + e[["DS1TVB2", "DS2TVB2"]].fillna(0).mean(axis=1)
    alt_data, alt_cuts = groups(e, alt)
    means = [float(np.average(t.CFDDS, weights=t.WT)) for t in bins]
    return {
        "flow": flow,
        "margins": margins,
        "group_counts": counts,
        "group_percentage": [float(t.WT.sum() / e.WT.sum() * 100) for t in bins],
        "quartiles_overall_then_groups": stats,
        "quartile_disagreements": disagreements,
        "unadjusted_DSST_means_by_group": means,
        "Q4_minus_Q1_mean": means[3] - means[0],
        "Q4_minus_Q1_median": float(
            quantile(bins[3], "CFDDS")[1] - quantile(bins[0], "CFDDS")[1]
        ),
        "control_supplements_fill_zero_both_days": {
            "cutpoints": alt_cuts.tolist(),
            "group_counts": alt_data.groupby("Group").size().tolist(),
            "moved_between_groups": int((alt_data.Group != e.Group).sum()),
        },
    }


if __name__ == "__main__":
    folder = (
        Path(sys.argv[1])
        if len(sys.argv) > 1
        else Path(__file__).resolve().parent / "data"
    )
    result = report(load(folder))
    print(json.dumps(result, indent=2, allow_nan=False))
    assert result["flow"]["matched_sample"] == 2326
    assert result["group_counts"] == [737, 603, 528, 458]
    assert [k for k, v in result["margins"].items() if not v["match"]] == ["AgeBand"]
    assert not result["quartile_disagreements"], result["quartile_disagreements"]
    assert (
        result["control_supplements_fill_zero_both_days"]["group_counts"]
        != result["group_counts"]
    )
