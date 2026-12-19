"""Reconstruct the four-group design-based rank test in Table 2."""

import pandas as pd
import numpy as np
from scipy.stats import f as F


def run(frame):
    targets = {
        "CFDAST": 0,
        "CFDCST1": 0.009,
        "CFDCST2": 0.080,
        "CFDCST3": 0.263,
        "total": 0.098,
        "CFDCSR": 0.545,
        "CFDDS": 0,
        "LBXSATSI": 0,
        "LBXSASSI": 0,
        "LBDSCHSI": 0.672,
    }
    result = []
    for field, printed in targets.items():
        f = frame.dropna(subset=[field]).sort_values(field, kind="stable")
        w = f.WTDRD1 / f.WTDRD1.sum()
        rank = (w.cumsum() - w / 2).groupby(f[field]).transform("mean")
        mass = w.groupby(f.quartile).transform("sum")
        avg = (rank * w).groupby(f.quartile).sum() / w.groupby(f.quartile).sum()
        delta = avg.to_numpy()[1:] - avg.iloc[0]
        influence = w * (rank - f.quartile.map(avg)) / mass
        vectors = pd.get_dummies(f.quartile, dtype=float).mul(influence, axis=0)
        psu = vectors.groupby([f.SDMVSTRA, f.SDMVPSU]).sum()
        v = np.zeros((3, 3))
        df = -3
        for _, block in psu.groupby(level=0):
            m = len(block)
            diffs = block.to_numpy()[:, 1:] - block.to_numpy()[:, [0]]
            v += m * np.cov(diffs.T, ddof=1)
            df += m - 1
        stat = delta @ np.linalg.solve(v, delta) / 3
        p = F.sf(stat, 3, df)
        result.append(
            dict(
                outcome=field,
                statistic=stat,
                df1=3,
                df2=df,
                p=p,
                printed=printed or "<0.001",
                match=(p < 0.001 if printed == 0 else abs(p - printed) < 0.0005),
            )
        )
    return pd.DataFrame(result)
