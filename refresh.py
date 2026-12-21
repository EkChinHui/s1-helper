"""Build a three-intake S1 Helper CSV from public SchoolFinder and SG Schooling pages."""
import argparse
import csv
import hashlib
import json
import re
import time
from datetime import datetime
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

ROOT = Path(__file__).resolve().parent
LIVE = ROOT / "school-finder/public/schools.csv"
MOE = "https://www.moe.gov.sg/schoolfinder"
SG = "https://sgschooling.com/secondary/cop/"
GROUPS = ("IP", "PG3", "PG2", "PG1")
TRACKS = [g + a for g in GROUPS for a in ("", "_Aff")]
LANGS = {"CL": "Chinese", "ML": "Malay", "TL": "Tamil"}
ALIASES = {
    "anglochinese-school-barker-road": "anglo-chinese-school-barker-road",
    "anglochinese-school-independent-secondary": "anglo-chinese-school-independent-secondary",
}


class PendingRelease(Exception):
    """A source still shows last year's results."""


def check(ok, message):
    if not ok:
        raise ValueError(message)


def schoolfinder(html):
    # Read JSON data already delivered to the browser. Never execute page scripts.
    chunks = []
    page = BeautifulSoup(html, "lxml")
    for node in page.select("script"):
        script = (node.string or "").strip().rstrip(";")
        prefix = "self.__next_f.push("
        if script.startswith(prefix) and script.endswith(")"):
            parts = json.loads(script[len(prefix):-1])
            if parts[0] == 1:
                chunks.append(parts[1])
    payload = "".join(chunks)
    matches = list(re.finditer(r'"schools":\s*(?=\[\{)', payload))
    if len(matches) != 1:
        title = page.title.get_text(strip=True)[:100] if page.title else "untitled"
        raise ValueError(f"Expected one SchoolFinder list, got {len(matches)} in "
                         f"{len(chunks)} data chunks ({len(html)} characters, title {title!r})")
    records, _ = json.JSONDecoder().raw_decode(payload, matches[0].end())
    check(all("Secondary" in x["education_tags"] and x["status"] == "published"
              for x in records), "Unexpected SchoolFinder selection")
    check(len({x["slug"] for x in records}) == len(records), "Duplicate school slug")
    return records


def score_number(value):
    check(isinstance(value, str) and re.fullmatch(r"(?:[4-9]|[12]\d|30)(?:\([DMP]\))?|30\*", value),
          f"Invalid PSLE score {value!r}")
    return int(re.match(r"\d+", value)[0])


def moe_scores(school, intake):
    scores = {}
    for entry in school["psle"]:
        r = entry["moe_school_info_psle_id"]
        if r["year"] != intake - 1:
            continue
        check(r["ip_ind"] in ("Y", "N") and r["indicator"] in ("NA", "A")
              and re.fullmatch("POSTING GROUP [123]", r["course"]), "Unexpected pathway")
        group = "IP" if r["ip_ind"] == "Y" else "PG" + r["course"][-1]
        key = group + ("_Aff" if r["indicator"] == "A" else "")
        label = f"{school['slug']} {intake} {key}"
        check(key not in scores, f"Duplicate record {label}")
        if r["non_posted_ndicator"] is True:  # field spelling in source
            check(r["upper"] is None and r["lower"] is None, f"Unexpected score {label}")
            scores[key] = "NP"
        else:
            check(r["non_posted_ndicator"] is False and
                  score_number(r["lower"]) <= score_number(r["upper"]), f"Invalid range {label}")
            scores[key] = r["upper"]
    return scores


def sg_scores(html, intake):
    soup = BeautifulSoup(html, "lxml")
    check(soup.h1 and soup.h1.get_text(strip=True) == f"Secondary Cut-Off Point {intake}",
          f"SG Schooling does not show the requested intake {intake}")
    heads = [th.get_text(strip=True) for th in soup.select("table thead th")]
    check(heads[1:6] == ["School", *GROUPS], f"Unexpected columns {heads}")
    result = {}
    for row in soup.select("table tbody tr"):
        cells = row.select("td")[2:6]
        tag = row.select_one("[data-compare-id]")
        check(len(cells) == 4, "Incomplete SG Schooling row")
        if not tag:
            check(all(td.get_text(strip=True) == "-" for td in cells), "Unidentified school with scores")
            continue
        slug = tag["data-compare-id"]
        slug = ALIASES.get(slug, slug)
        check(slug not in result, f"Duplicate SG Schooling row {slug}")
        scores = {}
        for group, td in zip(GROUPS, cells):
            # Split at line breaks BEFORE flattening nested HCL spans.
            for br in td.select("br"):
                br.replace_with("|")
            values = [v for v in td.get_text(strip=True).split("|") if v]
            check(len(values) in (1, 2), f"Malformed cell {slug} {group}")
            for i, value in enumerate(values):
                if value == "-":
                    continue
                value = re.sub(r"^(\d+)([DMP])$", r"\1(\2)", value)
                score_number(value)
                scores[group + ("_Aff" if i else "")] = value
        result[slug] = scores
    return result


def profile(x):
    coords = parse_qs(urlsplit(x["school_address_url"]).query)
    lat, lng = float(coords["lat"][0]), float(coords["lng"][0])
    check(1.1 < lat < 1.5 and 103.5 < lng < 104.1, f"Unexpected location {x['slug']}")
    row = {
        "School Code": x["school_code"], "School Name": x["school_name"],
        "Gender": {"B": "boys", "G": "girls", "M": "mixed"}[x["nature"]["school_nature_code"]],
        "Town": x["school_area"]["icode_description"],
        "Address": x["school_address_blk_no"] + " " + x["school_address"] + ", S" + x["school_address_postal_code"],
        "Latitude": lat, "Longitude": lng, "Detail URL": MOE + "/schooldetail/" + x["slug"],
    }
    subjects = {" ".join(y["moe_school_subject_id"]["subject_description"].split()).upper().removesuffix(" (IP)")
                for y in x["subjects"]}
    check(subjects and all(row.values()), f"Missing school metadata {x['slug']}")
    for key, language in LANGS.items():
        for prefix, word in (("", ""), ("H", "Higher ")):
            row[prefix + key] = "Y" if (word + language + " Language").upper() in subjects else "-"
    return row


def compare(slug, year, moe, sg):
    # SG Schooling does not distinguish vacancy annotations or no postings.
    normalized = {k: v.rstrip("*") for k, v in moe.items() if v != "NP"}
    if normalized != sg:
        raise ValueError(f"Check {slug} {year}: MOE {moe}, SG Schooling {sg}")


def build(records, tables, latest):
    schools = {x["slug"]: x for x in records if x["psle"]}
    check(len(schools) >= 100, "Unexpectedly few school records")
    check(len({x["school_code"] for x in schools.values()}) == len(schools), "Duplicate school code")
    years = [latest, latest - 1, latest - 2]
    for year in years:
        changed = schools.keys() ^ tables[year].keys()
        check(not changed, f"Review school roster for {year}: {sorted(changed)}")
    rows = []
    for slug, x in sorted(schools.items()):
        row = profile(x)
        for year in years:
            values = tables[year][slug]
            if year in years[:2]:
                official = moe_scores(x, year)
                compare(slug, year, official, values)
                values = official
            for key in TRACKS:
                row[f"{year}_{key}"] = values.get(key, "-")
        rows.append(row)
    for year in years:
        count = sum(len(s) for s in tables[year].values())
        check(count >= len(rows), f"Too few scores for {year}")
    return rows


def check_release(records, heading, latest):
    years = {entry["moe_school_info_psle_id"]["year"] for school in records
             for entry in school["psle"]}
    match = re.fullmatch(r"Secondary Cut-Off Point (\d{4})", heading)
    check(years and match, "Unrecognised release format")
    releases = {"MOE": max(years) + 1, "SG Schooling": int(match[1])}
    check(all(y in (latest - 1, latest) for y in releases.values()),
          f"Unexpected intakes for {latest}: {releases}")
    if latest - 1 in releases.values():
        raise PendingRelease(f"Waiting for intake {latest}. Latest intakes: {releases}")


def browser_schoolfinder(url):
    """Allow SchoolFinder to finish its JavaScript navigation in a standard browser."""
    from playwright.sync_api import sync_playwright

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome")
        page = browser.new_page()
        try:
            page.goto(url, wait_until="commit", timeout=30000)
            page.wait_for_function(
                "Array.isArray(window.__next_f) && document.title.includes('SchoolFinder')",
                timeout=45000,
            )
            page.wait_for_load_state("domcontentloaded")
            check(urlsplit(page.url).hostname == "www.moe.gov.sg", "Unexpected directory host")
            return page.content().encode("utf-8")
        finally:
            print(f"Rendered directory title: {page.title()[:100]!r}")
            browser.close()


def refresh(latest, cache, offline, apply, *, check_pending=False):
    cache.mkdir(parents=True, exist_ok=True)
    session = requests.Session()
    session.headers.update({
        "User-Agent": "S1Helper/1.0 (+https://github.com/EkChinHui/s1-helper)",
        "Accept": "text/html,application/xhtml+xml",
    })
    retries = Retry(total=2, backoff_factor=2, status_forcelist=(429, 502, 503, 504))
    session.mount("https://", HTTPAdapter(max_retries=retries))
    sources = {}
    def read(name, url):
        path = cache / name
        if not offline:
            if sources:
                time.sleep(2)
            res = session.get(url, timeout=60)
            print(f"{name}: HTTP {res.status_code}, {len(res.content)} bytes, "
                  f"{res.headers.get('Content-Type')}, host {urlsplit(res.url).hostname}")
            res.raise_for_status()
            if name == "moe.html" and res.status_code == 202 and check_pending:
                path.write_bytes(browser_schoolfinder(url))
            else:
                check(res.status_code == 200, f"Expected a complete HTML response for {name}")
                path.write_bytes(res.content)
        data = path.read_bytes()
        sources[name] = {"url": url, "sha256": hashlib.sha256(data).hexdigest()}
        return data.decode("utf-8")

    records = schoolfinder(read("moe.html", MOE + "/secondary%20school"))
    tables = {}
    for year in range(latest, latest - 3, -1):
        url = SG + ("all" if year == latest else str(year))
        html = read(f"sg-{year}.html", url)
        if check_pending and year == latest:
            title = BeautifulSoup(html, "lxml").h1
            check_release(records, title.get_text(strip=True) if title else "", latest)
        tables[year] = sg_scores(html, year)
    rows = build(records, tables, latest)
    report = {
        "generated": datetime.now(ZoneInfo("Asia/Singapore")).isoformat(timespec="seconds"),
        "sources": sources, "schools": len(rows),
        "without_psle_records": [x["school_name"] for x in records if not x["psle"]],
        "intakes": {},
    }
    for y in tables:
        values = [row[f"{y}_{k}"] for row in rows for k in TRACKS]
        report["intakes"][y] = dict(psle=y-1, source="MOE checked against SG Schooling"
            if y > latest - 2 else "SG Schooling only", numeric=sum(v[0].isdigit() for v in values),
            no_posting=values.count("NP"), vacancies=values.count("30*"),
            higher_chinese=sum("(" in v for v in values))
    out = cache / "schools.csv"
    with out.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    report["csv_sha256"] = hashlib.sha256(out.read_bytes()).hexdigest()
    info = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    (cache / "report.json").write_text(info, encoding="utf-8")
    print(info)
    if apply:
        target = LIVE.with_suffix(".csv.tmp")
        target.write_bytes(out.read_bytes())
        target.replace(LIVE)
        (ROOT / "refresh-report.json").write_text(info, encoding="utf-8")
        print("Updated local app CSV and refresh-report.json.")
    else:
        print("Candidate only:", out)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--intake", required=True, type=int, help="Latest S1 intake, e.g. 2027 for PSLE 2026")
    cli.add_argument("--cache", type=Path, help="Snapshot directory (default data/<intake>)")
    cli.add_argument("--offline", action="store_true", help="Reuse four previously downloaded pages")
    cli.add_argument("--apply", action="store_true", help="Replace the local CSV only after validation")
    args = cli.parse_args()
    refresh(args.intake, args.cache or ROOT / "data" / str(args.intake), args.offline, args.apply)
