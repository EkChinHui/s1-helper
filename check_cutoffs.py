"""Check the current release. Only stage reviewed file types on a real score change."""
import csv
import os
import re
import shutil
from datetime import date, datetime
from pathlib import Path
from tempfile import TemporaryDirectory
from zoneinfo import ZoneInfo

import refresh


def intake_for(day):
    # December postings determine January's intake. Manual rechecks also work in January.
    return day.year + (day.month == 12)


def scores(path):
    with path.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        fields = sorted(k for k in reader.fieldnames if re.fullmatch(r"\d{4}_(?:IP|PG[123])(?:_Aff)?", k))
        refresh.check(fields, "Missing score columns")
        return {row["School Code"]: {field: row[field] for field in fields} for row in reader}


def prepare(day: date, cache: Path, *, offline=False):
    intake = intake_for(day)
    try:
        refresh.refresh(intake, cache, offline, False, check_pending=True)
    except refresh.PendingRelease as exc:
        if day.month != 12 or day.day == 31:
            raise
        print(exc)
        return "pending"
    candidate = cache / "schools.csv"
    if scores(candidate) == scores(refresh.LIVE):
        print("Cut-offs unchanged. Ignoring metadata, timestamps and source hashes.")
        return "unchanged"
    shutil.copyfile(candidate, refresh.LIVE)
    shutil.copyfile(cache / "report.json", refresh.ROOT / "refresh-report.json")
    return "changed"


if __name__ == "__main__":
    today = datetime.now(ZoneInfo("Asia/Singapore")).date()
    with TemporaryDirectory() as tmp:
        status = prepare(today, Path(tmp))
    print(f"S1 intake {intake_for(today)}: {status}")
    if "GITHUB_OUTPUT" in os.environ:
        with open(os.environ["GITHUB_OUTPUT"], "a") as out:
            print(f"status={status}", f"intake={intake_for(today)}", sep="\n", file=out)
    if "GITHUB_STEP_SUMMARY" in os.environ:
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as summary:
            print(f"### S1 intake {intake_for(today)} — {status}", file=summary)
