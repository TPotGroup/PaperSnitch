"""Download original public-use files. Reject a changed or incomplete source."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib
import json
import subprocess

base = Path(__file__).resolve().parent
data = base / "data"


def check(item, download):
    path = data / item["filename"]
    if download and not path.exists():
        tmp = path.with_suffix(".part")
        subprocess.run(
            [
                "curl",
                "--proto",
                "=https",
                "-fsSL",
                "--max-time",
                "120",
                "--retry",
                "2",
                item["url"],
                "-o",
                str(tmp),
            ],
            check=True,
        )
        if hashlib.sha256(tmp.read_bytes()).hexdigest() != item["sha256"]:
            raise ValueError(
                f"Changed download for {path.name}. Check the CDC version."
            )
        tmp.replace(path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != item["sha256"]:
        raise ValueError(f"Check the CDC version of {path.name}.")


def verify(download=False):
    data.mkdir(exist_ok=True)
    items = json.loads((base / "manifest.json").read_text())
    with ThreadPoolExecutor(4) as workers:
        list(workers.map(lambda record: check(record, download), items))
    print(f"Validated {len(items)} original files.")


if __name__ == "__main__":
    verify(download=True)
