"""Reproduce the published tables and run clearly separated alternative analyses."""

from pathlib import Path
import json
import pandas as pd
import numpy as np

import binary
from cohort import select, classify, alternatives
import descriptive
import fetch
from inputs import read
from linear import fit
from published import OUTCOMES, TABLE3, TABLE4, compare
import ranks
import subgroups

base = Path(__file__).resolve().parent
out = base / "results"


def save(name, result):
    (out / name).write_text(json.dumps(result, indent=2, allow_nan=False) + "\n")


def check_models(rows, paper, name):
    table = pd.DataFrame(rows)
    for key in ["points", "low", "high"]:
        table["exp_" + key] = np.exp(table[key])
    actual = table[["exp_points", "exp_low", "exp_high", "p"]].to_numpy()
    matches = compare(actual, paper)
    for j, col in enumerate(["estimate", "lower", "upper", "p"]):
        table["printed_" + col] = [x if x else "<0.001" for x in paper[:, j]]
        # A deliberately incorrect estimate, interval or P must fail.
        bad = actual.copy()
        bad[0, j] += 1
        assert not compare(bad, paper)[0, j]
    table["match"] = matches.all(axis=1)
    table.to_csv(out / name, index=False)
    print(name, matches.sum(), "of", matches.size, "cells match.")
    if not matches.all():
        raise ValueError("Recheck published cells " + str(np.argwhere(~matches)))
    return table


def sensitivity(f):
    group_rows, models = [], []
    for analysis, frame, weight in alternatives(f):
        g, cuts = classify(frame, weight)
        for i, part in g.groupby("quartile"):
            group_rows.append(
                dict(
                    analysis=analysis,
                    weight=weight,
                    group=i,
                    n=len(part),
                    upper_inclusive_mg=cuts[i - 1] if i < 4 else None,
                    weighted_mean=np.average(part.CFDDS, weights=part[weight]),
                    unweighted_mean=part.CFDDS.mean(),
                )
            )
        for adjustment, options in [
            ("unadjusted", dict(model=1)),
            ("age", dict(model=2)),
            ("published", {}),
            ("BMI categories", dict(grouped_bmi=True)),
            ("plus education", dict(education=True)),
            ("plus education and kcal", dict(education=True, energy=True)),
        ]:
            row = fit(g, weight=weight, **options)[-1]
            models.append(
                dict(analysis=analysis, weight=weight, adjustment=adjustment, **row)
            )
    models = pd.DataFrame(models)
    models.to_csv(out / "sensitivity.csv", index=False)
    pd.DataFrame(group_rows).to_csv(out / "group_means.csv", index=False)
    print(
        models.loc[
            models.adjustment.isin(["published", "plus education and kcal"]),
            ["analysis", "adjustment", "n", "points", "low", "high", "p"],
        ].to_string(index=False)
    )


def run():
    if not __debug__:
        raise RuntimeError("Use normal Python with assertions enabled.")
    fetch.verify()
    out.mkdir(exist_ok=True)
    raw = read()
    f, counts = select(raw)
    d, cuts = classify(f)
    print(counts, "Cut points", cuts)
    assert counts["analysis"] == 2326
    assert f.LBDTCSI.notna().all()  # TCHOL does not remove any more rows.
    assert len(f.groupby(["SDMVSTRA", "SDMVPSU"])) == 61 and f.SDMVSTRA.nunique() == 29
    assert d.groupby("quartile").size().tolist() == [737, 603, 528, 458]
    description = descriptive.report(raw)
    assert not description["quartile_disagreements"]
    assert [k for k, v in description["margins"].items() if not v["match"]] == [
        "AgeBand"
    ]
    assert description["group_counts"] == d.groupby("quartile").size().tolist()
    # One possible explanation for the inconsistent age bands in Table 1.
    alternate_age = np.select([d.RIDAGEYR < 69, d.RIDAGEYR.between(70, 78)], [1, 2], 3)
    bands = d.groupby(alternate_age).WTDRD1
    alternate = [
        bands.size().tolist(),
        (bands.sum() / d.WTDRD1.sum() * 100).round(2).tolist(),
    ]
    assert alternate == description["margins"]["AgeBand"]["printed"]
    description["alternative_age_groups_60_68__70_78__remaining"] = alternate
    save("tables_1_2.json", description)
    rank_tests = ranks.run(d)
    assert rank_tests.match.all()
    rank_tests.to_csv(out / "table_2_tests.csv", index=False)
    primary = check_models(
        [r for y in OUTCOMES for r in fit(d, y)], TABLE3, "table_3.csv"
    )
    check_models(
        [fit(d, y, "intake", model)[0] for y in OUTCOMES for model in [1, 2, 3]],
        TABLE4,
        "table_4.csv",
    )
    restricted = d.dropna(subset=["total"])
    trial_sum = sum(fit(restricted, c)[-1]["points"] for c in OUTCOMES[1:4])
    assert np.isclose(trial_sum, fit(restricted, "total")[-1]["points"])
    print(
        "Q4 vs Q1, DSST",
        primary.iloc[-1][["points", "low", "high", "p", "exp_points"]].to_dict(),
    )
    sub = subgroups.run(d)
    sub.to_csv(out / "tables_5_6_7.csv", index=False)
    diff = sub[~sub.filter(like="match_").all(axis=1)]
    print(
        "Subgroup rows with discrepancies",
        diff[["table", "group", "printed_group", "outcome"]],
    )
    assert len(diff) == 1 and diff.iloc[0].printed_group == "Male (duplicate)"
    sensitivity(f)
    tests = binary.sweep(d)
    print(tests)
    assert tests["finite_fits"] == 67 and tests["score_splits"] == 94
    save("binary_splits.json", tests)


if __name__ == "__main__":
    run()
