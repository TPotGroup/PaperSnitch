"""Look for a column of numbers that a random number generator can reproduce.

Usage: python seeds.py 23.75 29.51 27.32 ...   (12 or more values, in their original order)
Needs numpy. Tries seeds 0 to 10000 of NumPy's older generator, uniform and normal draws.
"""

import sys

import numpy as np

values = np.array([float(v) for v in sys.argv[1:]])
if len(values) < 12 or np.ptp(values) == 0:
    sys.exit("Give at least 12 values that are not all the same.")

found = False
for seed in range(10001):
    for name in ("random_sample", "standard_normal"):
        draw = getattr(np.random.RandomState(seed), name)(len(values))
        # Correlation ignores the scale and the starting point of the column.
        r = np.corrcoef(values, draw)[0, 1]
        if abs(r) > 0.9999:
            found = True
            print(f"seed {seed}, {name}: correlation {r:.6f}")
if not found:
    print("No match. This does not show that the numbers were measured.")
