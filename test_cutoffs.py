import unittest
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import check_cutoffs as job
import refresh


class CutoffChecks(unittest.TestCase):
    def test_rollover(self):
        for month, year in [(11, 2027), (12, 2028)]:
            self.assertEqual(job.intake_for(date(2027, month, 17)), year)
        self.assertEqual(job.intake_for(date(2028, 1, 1)), 2028)

    def test_release_lag_vs_schema_error(self):
        records = [{"psle": [{"moe_school_info_psle_id": {"year": 2026}}]}]
        refresh.check_release(records, "Secondary Cut-Off Point 2027", 2027)
        for latest, sg in [(2028, 2027), (2028, 2028), (2027, 2026)]:
            with self.assertRaises(refresh.PendingRelease):
                refresh.check_release(records, f"Secondary Cut-Off Point {sg}", latest)
        with self.assertRaises(ValueError):
            refresh.check_release(records, "Missing", 2028)

    def test_pending_is_only_normal_until_last_december_run(self):
        with patch.object(refresh, "refresh", side_effect=refresh.PendingRelease("waiting")):
            self.assertEqual(job.prepare(date(2027, 12, 15), Path(".")), "pending")
            with self.assertRaises(refresh.PendingRelease):
                job.prepare(date(2027, 12, 31), Path("."))

    def test_only_score_changes_copy_both_files(self):
        with TemporaryDirectory() as tmp, patch.object(refresh, "refresh"):
            root = Path(tmp)
            cache = root / "cache"
            cache.mkdir()
            live = root / "live.csv"
            header = "School Code,Town,2027_IP_Aff\n"
            live.write_text(header + "1,A,8(M)\n")
            (cache / "report.json").write_text("new")
            with patch.object(refresh, "LIVE", live), patch.object(refresh, "ROOT", root):
                for value, status in [("8(M)", "unchanged"), ("8(D)", "changed")]:
                    (cache / "schools.csv").write_text(header + f"1,B,{value}\n")
                    self.assertEqual(job.prepare(date(2026, 12, 20), cache), status)
                    self.assertEqual((root / "refresh-report.json").exists(), status == "changed")
                self.assertIn("8(D)", live.read_text())
