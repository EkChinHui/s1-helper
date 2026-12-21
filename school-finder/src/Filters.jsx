import { useState } from 'react'
import { ChevronDown, MapPin, Minus, Plus, SlidersHorizontal, X, ArrowRight } from 'lucide-react'
import { TOWN_COORDS, getEligibleGroups, lookup, types, languages } from './schools'

export function Score({ filters: f, patch, id = 'score' }) {
  const change = (score) => patch({ score, cap: Math.max(f.cap, score) })
  return (
    <section className="score">
      <div className="line">
        <label htmlFor={id}>PSLE score</label>
        <div className="stepper">
          <button
            aria-label="Decrease score"
            disabled={f.score === 4}
            onClick={() => change(f.score - 1)}
          >
            <Minus />
          </button>
          <output aria-live="polite">{f.score}</output>
          <button
            aria-label="Increase score"
            disabled={f.score === 30}
            onClick={() => change(f.score + 1)}
          >
            <Plus />
          </button>
        </div>
      </div>
      <input
        type="range"
        min="4"
        max="30"
        id={id}
        value={f.score}
        style={{ '--progress': ((f.score - 4) / 26) * 100 + '%' }}
        onChange={(e) => change(+e.target.value)}
      />
      <div className="line ticks">
        <span>4</span>
        <span>30</span>
      </div>
      <div className="groups">
        Comparing{' '}
        {getEligibleGroups(f.score).map((g) => (
          <b key={g}>{g}</b>
        ))}
      </div>
      {f.score >= 26 && <small>Requires AL7 or better in both English and Maths.</small>}
    </section>
  )
}

export function FilterPanel({
  filters: f,
  patch,
  affiliations,
  reset,
  close,
  count,
  years,
  mobile,
}) {
  const [postal, setPostal] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const location = f.point
  async function locate(e) {
    e.preventDefault()
    if (!/^\d{6}$/.test(postal)) return setError('Enter a six-digit postal code.')
    setLoading(true)
    try {
      const result = await lookup(postal)
      if (!result)
        return setError('No match in the 2023 directory. Choose a town or set a pin on the map.')
      patch({ point: result, sort: 'distance' })
      setError('')
      setPostal('')
    } catch {
      setError('Postal search unavailable. Choose a town or use the map.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <>
      <div className="line filter-head">
        <h2>
          <SlidersHorizontal />
          Filters
        </h2>
        <button
          className="link"
          onClick={() => {
            reset()
            setPostal('')
            setError('')
          }}
        >
          Reset
        </button>
        {mobile && (
          <button aria-label="Close filters" className="icon" onClick={close}>
            <X />
          </button>
        )}
      </div>
      <div className="scroll">
        {!mobile && <Score filters={f} patch={patch} />}
        <section>
          <h3>School type</h3>
          <div className="options">
            {Object.entries(types).map(([id, name]) => (
              <button key={id} aria-pressed={f.gender === id} onClick={() => patch({ gender: id })}>
                {name}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3>Location</h3>
          <div className="select with-icon">
            <MapPin />
            <select
              aria-label="Choose a town"
              disabled={loading}
              value={location?.town || ''}
              onChange={(e) => {
                const town = e.target.value
                patch({
                  point: town ? { ...TOWN_COORDS[town], town, label: town } : null,
                  sort: town ? 'distance' : 'name',
                })
                setPostal('')
                setError('')
              }}
            >
              <option value="">Select a town</option>
              {Object.keys(TOWN_COORDS)
                .sort()
                .map((t) => (
                  <option key={t}>{t}</option>
                ))}
            </select>
            <ChevronDown />
          </div>
          <form onSubmit={locate} className="postal">
            <input
              inputMode="numeric"
              aria-label="Postal code"
              maxLength="6"
              placeholder="Or enter postal code"
              value={postal}
              disabled={loading}
              onChange={(e) => {
                setPostal(e.target.value)
                setError('')
              }}
            />
            <button aria-label="Look up postal code" disabled={loading}>
              <ArrowRight />
            </button>
          </form>
          {error && <small role="alert">{error}</small>}
          {location && (
            <>
              <button className="tag" onClick={() => patch({ point: null, sort: 'name' })}>
                {location.label}
                <X />
              </button>
              <label className="line" htmlFor="distance">
                Radius <b>{f.radius} km</b>
              </label>
              <input
                id="distance"
                type="range"
                min="1"
                max="50"
                value={f.radius}
                style={{ '--progress': ((f.radius - 1) / 49) * 100 + '%' }}
                onChange={(e) => patch({ radius: +e.target.value })}
              />
              <small>
                Straight-line distances from{' '}
                {location.town ? 'the approximate town centre' : 'your selected point'}.
              </small>
            </>
          )}
        </section>
        <details>
          <summary>
            Mother Tongue {f.langs.length > 0 && <b>{f.langs.length}</b>}
            <ChevronDown />
          </summary>
          {['', 'H'].map((prefix) => (
            <div key={prefix}>
              <h4>{prefix ? 'Higher' : 'Standard'}</h4>
              <div className="checks">
                {Object.entries(languages).map(([code, name]) => {
                  const key = prefix + code
                  return (
                    <label key={key}>
                      <input
                        type="checkbox"
                        aria-label={(prefix ? 'Higher ' : '') + name}
                        checked={f.langs.includes(key)}
                        onChange={(e) =>
                          patch({
                            langs: e.target.checked
                              ? [...f.langs, key]
                              : f.langs.filter((k) => k !== key),
                          })
                        }
                      />
                      {name}
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
          <small>Schools must list all selected subjects.</small>
        </details>
        <details>
          <summary>
            Affiliation {f.affiliation && <b>1</b>}
            <ChevronDown />
          </summary>
          <div className="select">
            <select
              aria-label="Affiliated secondary school"
              value={f.affiliation}
              onChange={(e) => patch({ affiliation: e.target.value })}
            >
              <option value="">None</option>
              {affiliations.map((s) => (
                <option key={s['School Code']} value={s['School Code']}>
                  {s['School Name']}
                </option>
              ))}
            </select>
            <ChevronDown />
          </div>
          <small>
            Choose your affiliated secondary school. Affiliated cut-offs are marked ᴬ where
            available.
          </small>
        </details>
        <details>
          <summary>
            Cut-off preferences {(f.cap < 30 || f.historical) && <b>On</b>}
            <ChevronDown />
          </summary>
          <label className="line" htmlFor="cap">
            Maximum cut-off <b>{f.cap}</b>
          </label>
          <input
            id="cap"
            type="range"
            min={f.score}
            max="30"
            value={f.cap}
            disabled={f.score === 30}
            style={{ '--progress': ((f.cap - f.score) / Math.max(1, 30 - f.score)) * 100 + '%' }}
            onChange={(e) => patch({ cap: +e.target.value })}
          />
          <label className="historical">
            <input
              type="checkbox"
              checked={f.historical}
              onChange={(e) => patch({ historical: e.target.checked })}
            />
            Use highest cut-off across {years[2]}–{years[0]}
          </label>
        </details>
      </div>
      {mobile && (
        <div className="apply">
          <button className="primary" onClick={close}>
            Show {count} {count === 1 ? 'school' : 'schools'}
          </button>
        </div>
      )}
    </>
  )
}
