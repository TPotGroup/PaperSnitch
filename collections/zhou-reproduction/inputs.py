from pathlib import Path
import pandas as pd

fields = {
    "DEMO": "RIDAGEYR RIAGENDR RIDRETH1 INDFMPIR DMDEDUC2 SDMVSTRA SDMVPSU",
    "CFQ": "CFDCST1 CFDCST2 CFDCST3 CFDCSR CFDAST CFDDS",
    "SMQ": "SMQ020 SMQ040",
    "BMX": "BMXBMI",
    "ALQ": "ALQ101",
    "BIOPRO": "LBXSATSI LBXSASSI LBDSCHSI",
    "TCHOL": "LBDTCSI",
    "DR1TOT": "WTDRD1 WTDR2D DR1TVB2 DR1TKCAL DR1DRSTZ",
    "DR2TOT": "DR2TVB2 DR2TKCAL DR2DRSTZ",
    "DS1TOT": "DS1TVB2",
    "DS2TOT": "DS2TVB2",
}


def read():
    all_data = []
    for cycle in ("G", "H"):
        for table, columns in fields.items():
            raw = pd.read_sas(
                Path(__file__).resolve().parent / "data" / f"{table}_{cycle}.xpt",
                format="xport",
                encoding=None,
            )
            block = raw.set_index("SEQN")[columns.split()]
            assert block.index.is_unique
            frame = (
                block
                if table == "DEMO"
                else frame.join(block, how="left", validate="one_to_one")
            )
        all_data.append(frame)
    frame = pd.concat(all_data, verify_integrity=True)
    # A SAS XPORT zero can be decoded as a tiny positive floating point value.
    return frame.mask(frame.abs() < 1e-60, 0)
