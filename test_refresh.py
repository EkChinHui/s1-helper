"""Offline checks for the parser and included snapshot."""
import csv
import hashlib
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import refresh as r


class RefreshTests(unittest.TestCase):
    def test_schoolfinder_fragmented_payload(self):
        records = [{"slug": "x", "status": "published", "education_tags": ["Secondary"]}]
        payload = json.dumps({"schools": records})
        html = "".join("<script>self.__next_f.push(" + json.dumps([1, part]) + ")</script>"
                       for part in [payload[:9], payload[9:]])
        self.assertEqual(r.schoolfinder(html), records)
        with self.assertRaises(ValueError):
            r.schoolfinder("<html>unavailable</html>")

    def test_affiliated_values_and_hcl(self):
        html = """<h1>Secondary Cut-Off Point 2027</h1>
        <table><thead><tr><th></th><th>School</th><th>IP</th><th>PG3</th>
        <th>PG2</th><th>PG1</th></tr></thead>
        <tbody><tr><td data-compare-id="x">1</td><td>A</td>
        <td>6<span>M</span><br><br>8<span>M</span></td><td>-<br>14</td>
        <td>-</td><td>-</td></tr></tbody></table>"""
        self.assertEqual(r.sg_scores(html, 2027)["x"], {"IP": "6(M)", "IP_Aff": "8(M)", "PG3_Aff": "14"})
        with self.assertRaises(ValueError):
            r.sg_scores(html, 2028)

    def test_no_posting_is_not_zero(self):
        row = {"year": 2026, "ip_ind": "N", "course": "POSTING GROUP 3",
               "indicator": "NA", "non_posted_ndicator": True, "upper": None, "lower": None}
        x = {"slug": "test", "psle": [{"moe_school_info_psle_id": row}]}
        self.assertEqual(r.moe_scores(x, 2027), {"PG3": "NP"})
        self.assertEqual(r.moe_scores(x, 2026), {})
        row.update(non_posted_ndicator=False, upper="10", lower="11")
        with self.assertRaises(ValueError):
            r.moe_scores(x, 2027)
        row.update(lower="9")
        x["psle"] *= 2
        with self.assertRaises(ValueError):
            r.moe_scores(x, 2027)

    def test_preserve_star_and_reject_differences(self):
        r.compare("x", 2027, {"PG1": "30*", "PG3": "NP"}, {"PG1": "30"})
        for other in ["6", "6(D)", "7(M)"]:
            with self.assertRaises(ValueError):
                r.compare("x", 2027, {"IP": "6(M)"}, {"IP": other})
        for bad in ["0", "98", "20*", "910", "1P", "21.0", "6M", ""]:
            with self.assertRaises(ValueError):
                r.score_number(bad)

    def test_broken_download_does_not_change_live_file(self):
        with TemporaryDirectory() as tmp:
            cache = Path(tmp)
            live = cache / "live.csv"
            live.write_bytes(b"keep")
            (cache / "moe.html").write_bytes(b"unavailable")
            with patch.object(r, "LIVE", live), self.assertRaises(ValueError):
                r.refresh(2027, cache, True, True)
            self.assertEqual(live.read_bytes(), b"keep")

    def test_snapshot(self):
        report = json.loads((r.ROOT / "refresh-report.json").read_text())
        self.assertEqual(hashlib.sha256(r.LIVE.read_bytes()).hexdigest(), report["csv_sha256"])
        with r.LIVE.open(newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            self.assertEqual(len(set(reader.fieldnames)), len(reader.fieldnames))
            schools = list(reader)
        self.assertEqual(len(schools), report["schools"])
        self.assertEqual(len({s["School Code"] for s in schools}), len(schools))
        for year, info in report["intakes"].items():
            scores = [s[f"{year}_{t}"] for s in schools for t in r.TRACKS]
            self.assertEqual(sum(v[0].isdigit() for v in scores), info["numeric"])
            self.assertEqual(scores.count("NP"), info["no_posting"])
            self.assertEqual(scores.count("30*"), info["vacancies"])
        if "2027" in report["intakes"]:
            by_code = {s["School Code"]: s for s in schools}
            self.assertEqual(by_code["7114"]["HCL"], "Y")
            self.assertEqual(by_code["7114"]["2027_IP_Aff"], "8(M)")
            self.assertEqual(by_code["3001"]["2027_PG3"], "10")
            if "2025" in report["intakes"]:
                self.assertTrue(all(by_code["3215"]["2025_" + t] == "-" for t in r.TRACKS))


if __name__ == "__main__":
    unittest.main()
