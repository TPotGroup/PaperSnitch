"""Compare the numerical rows of Tables 5 to 7. No underweight rows were reported."""

from pathlib import Path
import numpy as np
import pandas as pd
from linear import fit
from published import OUTCOMES


def run(f):
    ref = pd.read_csv(Path(__file__).with_name("subgroup_published.csv"), dtype=str)
    rows = []
    for field, labels in [
        ("RIAGENDR", {1: "Male", 2: "Female"}),
        (
            "RIDRETH1",
            {
                3: "Non-Hispanic White",
                4: "Non-Hispanic Black",
                2: "Other Hispanic",
                1: "Mexican American",
                5: "Other/multiracial",
            },
        ),
        ("bmi", {1: "Normal", 2: "Overweight", 3: "Obese"}),
    ]:
        for outcome in OUTCOMES:
            for code, label in labels.items():
                row = fit(f, outcome, "intake", subgroup=(field, code))[0]
                refrow = ref.iloc[len(rows)]
                assert refrow.outcome == outcome
                row["table"] = refrow.table
                row["group"] = label
                row["printed_group"] = refrow.group
                for name, x in [
                    ("exp", np.exp(row["points"])),
                    ("exp_low", np.exp(row["low"])),
                    ("exp_high", np.exp(row["high"])),
                    ("p", row["p"]),
                ]:
                    published = refrow[name]
                    row[name] = x
                    row["printed_" + name] = published
                    row["match_" + name] = abs(x - float(published)) < 0.5 * 10 ** (
                        -len(published.split(".")[1])
                    )
                rows.append(row)
    return pd.DataFrame(rows)
