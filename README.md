# S1 Helper

Compare historical Singapore secondary school cut-off points by S1 intake, school, route and affiliation. This is an independent reference tool. Meeting a past cut-off does not guarantee admission. Read [MOE's guide](https://www.moe.gov.sg/secondary/s1-posting/how-to-choose/understand-psle-score-ranges) for context.

Production runs on Vercel at [s1.ekchinhui.com](https://s1.ekchinhui.com). The Vercel project uses `school-finder` as its root and deploys the `main` branch. GitHub Pages serves only the redirect in `pages/index.html` for existing bookmarks.

## Run the local app

From the repository root, use Node 22.12 or later.

```sh
cd school-finder
npm ci
npm run dev
```

Open the local address printed by Vite at `/`. Use `npm run build` for a production build and `npx eslint src` for the UI checks. The app ships with the reviewed CSV. Search, filtering and the shortlist run in the browser. Shortlists use local storage where available. A local postal lookup uses 2023 coordinates and may miss newer addresses. The map uses OneMap for street details and a simplified URA outline offline. See the frontend README for attribution.

## Feedback

The feedback form posts to the production Vercel function at `/api/feedback`. Review the dated JSON files in the private `s1-helper-feedback` Blob store under `feedback/`. The optional email is for follow-up. Remove messages when they are no longer needed. There is no public read endpoint. After a successful write, the server can send a Resend alert with the category, Singapore time and private record path. The message and contact address stay in Blob. Failed alerts do not change the submission result.

To enable alerts, verify the sender domain `mail.ekchinhui.com` and publish a Resend template with alias `s1-helper-feedback` and string variables `CATEGORY`, `SUBMITTED_AT` and `RECORD_PATH`. An explicit `RESEND_TEMPLATE_ID` overrides the alias. Set `FEEDBACK_TO` and a sending-only `RESEND_API_KEY` restricted to that domain in Vercel production, then redeploy. Keep these out of client variables. Check function logs for the Resend email ID or failure code.

Keep `BLOB_READ_WRITE_TOKEN` on the server and scoped to production. Local Vite runs only the UI. Run `node --test tests/*.test.js` in `school-finder` to test submission handling without writing to the store.

## December checks

[Check S1 cut-offs](https://github.com/EkChinHui/s1-helper/actions/workflows/cutoffs.yml) runs daily at 10:17 am Singapore time in December, on changes to the checker on main, or with **Run workflow** on main. December checks target the following January. A manual run in other months checks the current intake.

The job waits if either source still lists the previous intake. Invalid formats, disagreements, and a release still missing on 31 December fail the run. A change to the school codes, years or cut-offs triggers a candidate test and a review PR on `automation/s1-<intake>`. The bot owns that branch and can update it. Only the CSV and report belong in the PR. Review before merging. Unchanged scores, timestamps and source hashes alone do not trigger a PR.

Under **Settings → Actions → General**, enable **Allow GitHub Actions to create and approve pull requests**. The workflow never approves or merges. GitHub may disable scheduled workflows after 60 days of public repository inactivity. Check the Actions page before December and re-enable the workflow if needed.

## Refresh the data

Use Python 3.13 with the project's uv environment or install the three parser dependencies shown below. Run the commands from the repository root. Choose the S1 intake after the most recently published PSLE posting results. For example, the 2026 PSLE corresponds to S1 in 2027.

```sh
python -m pip install requests beautifulsoup4 lxml
python refresh.py --intake 2027
```

The first run writes four public page snapshots, a candidate CSV and a report to the ignored directory `data/2027/`. Review the school list, counts, unexpected changes and sample profiles. Then apply that same candidate by replaying the saved inputs.

```sh
python refresh.py --intake 2027 --offline --apply
python -m unittest -v
```

Only `--apply` updates `school-finder/public/schools.csv` and `refresh-report.json`. This does not commit or deploy. A failed comparison leaves the app data in place. For a separate review run use `--cache PATH`. Keep raw page snapshots private. Do not run the older scraper or enrichment scripts over this CSV. They use an earlier schema with fixed years.

## Coverage and checks

- [MOE SchoolFinder](https://www.moe.gov.sg/schoolfinder?journey=Secondary%20school) supplies the school code, address, coordinates, school type, current subjects and latest two PSLE cohorts. The script reads embedded JSON from the public page. Its format may change. It never executes the downloaded JavaScript.
- [SG Schooling](https://sgschooling.com/secondary/cop/all) labels results by intake. Compare each available numeric cut-off and Higher Chinese suffix for the two overlapping years. The third, oldest year comes from its archive alone. The sources may share underlying data. A match checks extraction and alignment, not independent collection.
- The script stops on an unexpected year or roster difference. Reconcile school openings, closures, renames and changed identifiers before another run. A missing pathway is never filled from another year. Only schools with PSLE records are included.
- The [report](refresh-report.json) records the sources, hashes, exclusions and counts. For the 2025 intake, [MOE confirmed Outram Secondary took no new S1 students](https://www.moe.gov.sg/news/press-releases/20240116-meeting-shifting-demand-for-school-and-preschool-places-across-singapore). The empty row is intentional.
- CSV columns such as `2027_PG3` and `2027_IP_Aff` give the upper end of the score range. `NP` means no student was posted on that route. A dash means no figure is available. `30*` reflects spare capacity. D, M and P in parentheses indicate Higher Chinese Distinction, Merit and Pass. The oldest intake does not distinguish vacancy annotations or explicit no-posting records.
- CL, ML and TL represent listed Chinese, Malay and Tamil subjects. H denotes Higher Mother Tongue. Subject listings describe the current cohort and may change. The app does not assess individual affiliation, language eligibility, tie-breakers or subject prerequisites.

## License

For personal and educational use. Source data remains subject to its providers' terms.
