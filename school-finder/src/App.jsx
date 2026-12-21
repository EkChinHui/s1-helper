import { parse } from 'csv-parse/browser/esm/sync'
import { useEffect, useRef, useState } from 'react'
import { getDistance } from 'geolib'
import {
  ArrowUpDown,
  Bookmark,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ExternalLink,
  Info,
  List,
  Map as MapIcon,
  MapPin,
  MessageSquarePlus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Campus, BookMark, SchoolIcon } from './Campus'
import { FilterPanel, Score } from './Filters'
import { cutoff, languages, routes, tracks, types } from './schools'
import Feedback from './Feedback'
import SchoolMap from './SchoolMap'
import './App.css'

const initial = {
  score: 10,
  cap: 30,
  historical: false,
  gender: 'all',
  langs: [],
  affiliation: '',
  point: null,
  radius: 50,
  sort: 'name',
}
const storageKey = 's1-helper-shortlist'
const name = (s) => s['School Name']
const code = (s) => s['School Code']
const searchText = (value) => value.toLowerCase().replace(/[’'().\s-]/g, '')
function getSaved() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(data)) return data
  } catch {
    /* Storage may be disabled for local HTML files. */
  }
  return []
}

function Dialog({ children, close, label, kind }) {
  const dialog = useRef(null)
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className={kind}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="dialog-body">
        {kind !== 'drawer' && (
          <button className="icon close" aria-label="Close" onClick={close}>
            <X />
          </button>
        )}
        {children}
      </div>
    </dialog>
  )
}

function Help({ years: [latest, second, oldest] }) {
  return (
    <>
      <h2>How to use S1 Helper</h2>
      <p>
        Choose your PSLE score to see schools with a matching historical cut-off in at least one
        relevant posting group or the Integrated Programme (IP). Scores alone do not guarantee a
        place.{' '}
        <a
          href="https://www.moe.gov.sg/secondary/s1-posting/how-to-choose/how-posting-works"
          target="_blank"
          rel="noreferrer"
        >
          How posting works <ExternalLink />
        </a>
      </p>
      <h3>Reading cut-offs</h3>
      <p>
        Years refer to the S1 intake after the previous year’s PSLE. The list shows matching routes.
        Open a school for the other routes and bookmark schools to compare them, even after changing
        filters.
      </p>
      <ul>
        <li>
          <b>30*</b> means vacancies remained after posting.
        </li>
        <li>
          <b>NP</b> means no student was posted through that route. A dash means no figure is
          available.
        </li>
        <li>
          <b>D, M and P</b> mean Distinction, Merit and Pass in Higher Chinese. Filters compare
          numbers only.
        </li>
        <li>
          <b>ᴬ</b> marks an affiliated figure for the school chosen under Affiliation. Other figures
          are non-affiliated.
        </li>
      </ul>
      <h3>Sources and privacy</h3>
      <p>
        <a
          href="https://www.moe.gov.sg/schoolfinder?journey=Secondary%20school"
          target="_blank"
          rel="noreferrer"
        >
          MOE SchoolFinder
        </a>{' '}
        supplies {latest} and {second} results, locations and subject listings.{' '}
        <a
          href={'https://sgschooling.com/secondary/cop/' + oldest}
          target="_blank"
          rel="noreferrer"
        >
          SG Schooling
        </a>{' '}
        supplies {oldest} and a cross-check for both newer intakes. The oldest year lacks vacancy
        and no-posting annotations. Schools without PSLE records are excluded. Check current
        eligibility and subjects with MOE.
      </p>
      <p>
        Postal search runs locally using a{' '}
        <a href="https://github.com/Zarilex09/Singapore_Addresses" target="_blank" rel="noreferrer">
          2023 directory
        </a>
        . Newer addresses may be missing. Choose a town or set a map pin instead. Distances are
        estimates in a straight line. Street tiles load online from OneMap. The offline outline uses
        simplified{' '}
        <a
          href="https://data.gov.sg/datasets/d_8594ae9ff96d0c708bc2af633048edfb/view"
          target="_blank"
          rel="noreferrer"
        >
          URA Master Plan 2019 Subzone Boundary (No Sea)
        </a>{' '}
        data under the{' '}
        <a href="https://data.gov.sg/open-data-licence" target="_blank" rel="noreferrer">
          Singapore Open Data Licence
        </a>
        . Your shortlist is stored in this browser where supported.
      </p>
    </>
  )
}

function SchoolDetails({ s, years, f, km, save, saved }) {
  const subjects = (prefix) =>
    Object.keys(languages)
      .filter((k) => s[prefix + k] === 'Y')
      .map((k) => languages[k])
      .join(', ') || 'None listed'
  return (
    <>
      <div className="eyebrow">
        {types[s.Gender]} · School code {code(s)}
      </div>
      <h2>{name(s)}</h2>
      <p className="address">
        <MapPin />
        {s.Address}
        {km != null && ' · ' + km.toFixed(1) + ' km'}
      </p>
      <h3>Cut-off points by S1 intake</h3>
      <table>
        <thead>
          <tr>
            <th>Route</th>
            {years.map((y) => (
              <th key={y}>{y}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tracks.flatMap((g) =>
            [false, true].map((aff) => {
              const values = years.map((y) => s[y + '_' + g + (aff ? '_Aff' : '')])
              if (!values.some((v) => /^\d/.test(v))) return null
              return (
                <tr key={g + aff} className={aff && f.affiliation === code(s) ? 'selected' : ''}>
                  <th>
                    {g}
                    {aff ? ' (aff.)' : ''}
                  </th>
                  {values.map((v, i) => (
                    <td key={years[i]}>{v === '-' ? '—' : v}</td>
                  ))}
                </tr>
              )
            }),
          )}
        </tbody>
      </table>
      <small>
        Aff. means affiliated. NP means no posting. A dash means no figure. 30* indicates vacancies.
        D, M and P are Higher Chinese grades.
      </small>
      <h3>Mother Tongue</h3>
      <p>
        Standard · {subjects('')}
        <br />
        Higher · {subjects('H')}
      </p>
      <div className="detail-actions">
        <button className="primary" onClick={() => save(s)}>
          <Bookmark fill={saved ? 'currentColor' : 'none'} />
          {saved ? 'Shortlisted' : 'Shortlist'}
        </button>
        <a href={s['Detail URL']} target="_blank" rel="noreferrer">
          MOE profile <ExternalLink />
        </a>
      </div>
    </>
  )
}

function App() {
  const [schools, setSchools] = useState([])
  const [failed, setFailed] = useState(false)
  const [f, setFilters] = useState(initial)
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState(getSaved)
  const [view, setView] = useState('list')
  const [modal, setModal] = useState(null)
  const [limit, setLimit] = useState(20)
  const [temporary, setTemporary] = useState(false)
  const search = useRef(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch(import.meta.env.BASE_URL + 'schools.csv', { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.text()
      })
      .then((text) => {
        const rows = parse(text, { columns: true, skip_empty_lines: true, bom: true })
        if (!rows.length || !code(rows[0]) || !name(rows[0])) throw Error()
        setSchools(rows.sort((a, b) => name(a).localeCompare(name(b))))
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [])
  useEffect(() => {
    function onKey(e) {
      if (
        e.key === '/' &&
        !modal &&
        !['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) &&
        search.current
      ) {
        e.preventDefault()
        search.current.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modal])
  if (failed)
    return (
      <div className="status" role="alert">
        Couldn’t load school data.{' '}
        <button className="link" onClick={() => location.reload()}>
          Retry
        </button>
      </div>
    )
  if (!schools.length)
    return (
      <p className="status" role="status">
        Loading schools…
      </p>
    )

  const years = Object.keys(schools[0])
    .filter((k) => /^\d{4}_PG3$/.test(k))
    .map((k) => parseInt(k, 10))
    .sort((a, b) => b - a)
  const latest = years[0]
  const affiliations = schools.filter((s) =>
    tracks.some((g) => /^\d/.test(s[latest + '_' + g + '_Aff'])),
  )
  const listed = view === 'saved'
  const close = () => setModal(null)
  const patch = (diff) => {
    setFilters((prev) => ({ ...prev, ...diff }))
    setLimit(20)
  }
  const reset = () => {
    setFilters(initial)
    setQuery('')
    setLimit(20)
  }
  const save = (s) => {
    const next = saved.includes(code(s))
      ? saved.filter((id) => id !== code(s))
      : [...saved, code(s)]
    setSaved(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      setTemporary(true)
    }
  }
  const distance = (s) =>
    f.point
      ? getDistance(
          { latitude: f.point.lat, longitude: f.point.lng },
          { latitude: +s.Latitude, longitude: +s.Longitude },
        ) / 1000
      : null
  const all = schools.map((s, index) => ({
    s,
    index,
    km: distance(s),
    groups: routes(s, years, f),
  }))
  const shortlist = all
    .filter(({ s }) => saved.includes(code(s)))
    .map((row) => ({
      ...row,
      groups: tracks.filter((g) =>
        years.some((y) => /^\d/.test(cutoff(row.s, y, g, f.affiliation))),
      ),
    }))
  const matches = all.filter(
    ({ s, km, groups }) =>
      groups.length &&
      (f.gender === 'all' || f.gender === s.Gender) &&
      f.langs.every((l) => s[l] === 'Y') &&
      (km == null || km <= f.radius) &&
      searchText([name(s), s.Town, code(s)].join(' ')).includes(searchText(query)),
  )
  if (f.sort === 'distance' && f.point) matches.sort((a, b) => a.km - b.km)
  if (f.sort === 'score') {
    const val = ({ s, groups }) =>
      Math.min(...groups.map((g) => parseInt(cutoff(s, latest, g, f.affiliation), 10) || Infinity))
    matches.sort((a, b) => val(a) - val(b))
  }
  const rows = listed ? shortlist : matches
  const filterProps = {
    filters: f,
    patch,
    affiliations,
    reset,
    close,
    count: matches.length,
    years,
  }
  const active =
    Number(f.gender !== 'all') +
    Number(!!f.point) +
    Number(!!f.affiliation) +
    Number(f.historical) +
    Number(f.cap < 30) +
    f.langs.length
  const openSchool = (s) => setModal({ school: s })
  const listButton = () => setView('list')
  return (
    <>
      <header>
        <div className="wrap">
          <nav>
            <button
              className="brand"
              onClick={() => {
                reset()
                listButton()
              }}
              aria-label="S1 Helper home"
            >
              <BookMark />
              S1 Helper
            </button>
            <button className="help" onClick={() => setModal('feedback')} aria-label="Give feedback" title="Give feedback">
              <MessageSquarePlus />
              <span>Give feedback</span>
            </button>
            <button className="help" onClick={() => setModal('help')} aria-label="How it works">
              <CircleHelp />
              <span>How it works</span>
            </button>
            <button
              className="saved"
              aria-pressed={listed}
              onClick={() => {
                setView(listed ? 'list' : 'saved')
                setLimit(20)
              }}
            >
              <Bookmark />
              Shortlist <b>{shortlist.length}</b>
            </button>
          </nav>
          <div className="hero">
            <div className="intro">
              <h1>{listed ? 'Your shortlist' : 'Find a secondary school'}</h1>
              <p>
                {listed ? (
                  'Compare your saved schools across three intakes.'
                ) : (
                  <>
                    <span className="wide">
                      Compare cut-offs across {schools.length} schools in Singapore
                    </span>
                    <span className="narrow">{schools.length} schools</span> · {latest} S1 intake
                  </>
                )}
              </p>
            </div>
            <Campus />
          </div>
        </div>
      </header>
      <main className={'wrap layout' + (listed ? ' shortlisted' : '')}>
        {!listed && (
          <>
            <aside className="panel desktop-filters">
              <FilterPanel {...filterProps} />
            </aside>
            <div className="panel mobile-score">
              <Score filters={f} patch={patch} id="phone-score" />
            </div>
          </>
        )}
        <div className="results">
          {!listed ? (
            <>
              <div className="tools">
                <div className="search panel">
                  <Search />
                  <input
                    ref={search}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setLimit(20)
                    }}
                    placeholder="Search by school name, town or code"
                    aria-label="Search schools"
                  />
                  {query ? (
                    <button
                      className="icon"
                      aria-label="Clear search"
                      onClick={() => {
                        setQuery('')
                        search.current.focus()
                      }}
                    >
                      <X />
                    </button>
                  ) : (
                    <kbd>/</kbd>
                  )}
                </div>
                <button className="mobile-filter panel" onClick={() => setModal('filters')}>
                  <SlidersHorizontal /> Filters{active > 0 ? ' (' + active + ')' : ''}
                </button>
                <div className="view panel">
                  <button aria-label="List" aria-pressed={view === 'list'} onClick={listButton}>
                    <List />
                    <span>List</span>
                  </button>
                  <button
                    aria-label="Map"
                    aria-pressed={view === 'map'}
                    onClick={() => setView('map')}
                  >
                    <MapIcon />
                    <span>Map</span>
                  </button>
                </div>
              </div>
              {active > 0 && (
                <div className="chips">
                  {f.gender !== 'all' && (
                    <button onClick={() => patch({ gender: 'all' })}>
                      {types[f.gender]}
                      <X />
                    </button>
                  )}
                  {f.point && (
                    <button onClick={() => patch({ point: null, sort: 'name' })}>
                      {f.point.label} · {f.radius} km
                      <X />
                    </button>
                  )}
                  {f.langs.map((l) => (
                    <button
                      key={l}
                      onClick={() => patch({ langs: f.langs.filter((k) => k !== l) })}
                    >
                      {l.startsWith('H') ? 'Higher ' : ''}
                      {languages[l.slice(-2)]}
                      <X />
                    </button>
                  ))}
                  {f.affiliation && (
                    <button onClick={() => patch({ affiliation: '' })}>
                      Affiliation · {f.affiliation}
                      <X />
                    </button>
                  )}
                  {f.historical && (
                    <button onClick={() => patch({ historical: false })}>
                      Highest in 3 years
                      <X />
                    </button>
                  )}
                  {f.cap < 30 && (
                    <button onClick={() => patch({ cap: 30 })}>
                      Up to {f.cap}
                      <X />
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <button className="link back" onClick={listButton}>
              ← Back to all schools
            </button>
          )}
          <div className="line result-head">
            <h2 aria-live="polite">
              {rows.length} {rows.length === 1 ? 'school' : 'schools'}
              {listed ? ' saved' : ' found'}
            </h2>
            {!listed && view !== 'map' && (
              <label className="sort">
                <ArrowUpDown />
                <select
                  aria-label="Sort by"
                  value={f.sort}
                  onChange={(e) => patch({ sort: e.target.value })}
                >
                  <option value="name">Name (A–Z)</option>
                  <option value="score">Lowest cut-off</option>
                  {f.point && <option value="distance">Nearest first</option>}
                </select>
                <ChevronDown />
              </label>
            )}
          </div>
          {listed && (
            <p className="note">
              All saved schools and routes are shown regardless of your filters.{' '}
              {temporary
                ? 'Bookmarks are only available for this session.'
                : 'Bookmarks stay in this browser.'}
            </p>
          )}
          {view === 'map' && (
            <SchoolMap
              rows={rows}
              origin={f.point}
              filters={f}
              latest={latest}
              openSchool={openSchool}
              setPoint={(point) => patch({ point, sort: 'distance' })}
            />
          )}
          {!rows.length ? (
            <div className="panel empty">
              {listed ? <Bookmark /> : <Search />}
              <h2>{listed ? 'Start a shortlist' : 'No matching schools'}</h2>
              <p>
                {listed
                  ? 'Tap the bookmark beside a school to compare it here.'
                  : 'Try a different search, PSLE score or filter.'}
              </p>
              <button className="primary" onClick={listed ? listButton : reset}>
                {listed ? 'Browse schools' : 'Clear search and filters'}
              </button>
            </div>
          ) : (
            view !== 'map' && (
              <div className="panel school-list">
                <div className="table-head grid">
                  <span>
                    <span className="school-heading">School</span>
                    <span className="narrow">Cut-offs</span>
                  </span>
                  <span className="route">Route</span>
                  {years.map((y) => (
                    <span key={y} className={y === latest ? 'current' : 'past'}>
                      {y}
                    </span>
                  ))}
                </div>
                {(listed ? rows : rows.slice(0, limit)).map(({ s, groups, km, index }) => {
                  const pinned = saved.includes(code(s))
                  return (
                    <article className="result" key={code(s)}>
                      <button
                        className="grid school"
                        aria-label={
                          'View ' +
                          name(s) +
                          ', ' +
                          s.Town +
                          ', ' +
                          types[s.Gender] +
                          '. ' +
                          groups
                            .map(
                              (g) =>
                                g +
                                ' cut-offs ' +
                                years
                                  .map((y) => y + ' ' + cutoff(s, y, g, f.affiliation))
                                  .join(', '),
                            )
                            .join('. ')
                        }
                        onClick={() => openSchool(s)}
                      >
                        <span className="identity">
                          <SchoolIcon index={index} />
                          <span className="description">
                            <strong>{name(s)}</strong>
                            <span className="meta">
                              <MapPin />
                              {s.Town} <i /> {types[s.Gender]}{' '}
                              {km != null && (
                                <>
                                  <i />
                                  {km.toFixed(1)} km
                                </>
                              )}
                            </span>
                          </span>
                        </span>
                        <span className="scores">
                          {groups.map((g) => (
                            <span className="score-line" key={g}>
                              <span className="route">{g}</span>
                              {years.map((y) => {
                                const value = cutoff(s, y, g, f.affiliation)
                                return (
                                  <span key={y} className={y === latest ? 'current' : 'past'}>
                                    <span>{value === '-' ? '—' : value}</span>
                                  </span>
                                )
                              })}
                            </span>
                          ))}
                        </span>
                        <ChevronRight className="more" />
                      </button>
                      <button
                        className="icon bookmark"
                        aria-label={(pinned ? 'Remove ' : 'Shortlist ') + name(s)}
                        aria-pressed={pinned}
                        onClick={() => save(s)}
                      >
                        <Bookmark fill={pinned ? 'currentColor' : 'none'} />
                      </button>
                    </article>
                  )
                })}
                {!listed && limit < rows.length && (
                  <button className="load link" onClick={() => setLimit(limit + 20)}>
                    Show {Math.min(20, rows.length - limit)} more schools <ChevronDown />
                  </button>
                )}
              </div>
            )
          )}
          <div className="foot">
            <Info />
            <p>
              Cut-offs are historical and do not guarantee admission.{' '}
              <button className="link" onClick={() => setModal('help')}>
                Sources &amp; score guide
              </button>{' · '}
              <button className="link" onClick={() => setModal('feedback')}>Give feedback</button>
            </p>
          </div>
        </div>
      </main>
      {modal && (
        <Dialog
          close={close}
          kind={modal === 'filters' ? 'drawer' : 'detail'}
          label={
            modal === 'filters'
              ? 'School filters'
              : modal.school
                ? name(modal.school)
                : modal === 'feedback' ? 'Give feedback' : 'How it works'
          }
        >
          {modal === 'filters' ? (
            <FilterPanel mobile {...filterProps} />
          ) : modal === 'feedback' ? (
            <Feedback close={close} />
          ) : modal === 'help' ? (
            <Help years={years} />
          ) : (
            <SchoolDetails
              s={modal.school}
              km={distance(modal.school)}
              f={f}
              years={years}
              save={save}
              saved={saved.includes(code(modal.school))}
            />
          )}
        </Dialog>
      )}
    </>
  )
}
export default App
