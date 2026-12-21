import { useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  Tooltip,
  useMapEvents,
  Pane,
  Polygon,
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'
import areas from './areas.json'
import { cutoff } from './schools'

const icon = L.divIcon({ className: 'pin', iconSize: [17, 17] })
const home = L.divIcon({ className: 'pin home', iconSize: [21, 21] })

function DropPin({ onPick }) {
  useMapEvents({ click: ({ latlng: { lat, lng } }) => onPick({ lat, lng, label: 'Map pin' }) })
  return null
}

export default function SchoolMap({ rows, origin, filters, setPoint, latest, openSchool }) {
  const [picking, setPicking] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const center = origin || { lat: 1.355, lng: 103.82 }
  const zoom = origin ? Math.max(11, Math.min(14, Math.floor(15 - Math.log2(filters.radius)))) : 11
  return (
    <div className="panel map">
      <div className="map-tools">
        <button className="soft" onClick={() => setPicking(!picking)} aria-pressed={picking}>
          <MapPin />
          {picking ? 'Cancel' : 'Set map pin'}
        </button>
        <span>
          {picking
            ? 'Tap the map to measure from there.'
            : origin
              ? 'Within ' + filters.radius + ' km of ' + origin.label
              : 'Choose a starting point to see distances.'}
        </span>
      </div>
      {unavailable && (
        <p role="status">Using simplified planning areas where street tiles are unavailable.</p>
      )}
      <MapContainer
        key={[center.lat, center.lng, zoom].join()}
        center={center}
        zoom={zoom}
        minZoom={10}
        maxZoom={18}
        className={picking ? 'picking' : ''}
        scrollWheelZoom={false}
      >
        <Pane name="planning-areas" style={{ zIndex: 150, pointerEvents: 'none' }}>
          {areas.map(([area, center, polys]) => (
            <Polygon
              key={area}
              positions={polys.map((poly) => [poly])}
              pathOptions={{ color: '#b6d5bd', fillColor: '#edf4e6', weight: 1, fillOpacity: 1 }}
              interactive={false}
            >
              {[
                'Woodlands',
                'Tampines',
                'Bedok',
                'Changi',
                'Bukit Timah',
                'Punggol',
                'Yishun',
                'Tuas',
                'Jurong West',
                'Queenstown',
                'Serangoon',
                'Ang Mo Kio',
              ].includes(area) && (
                <Tooltip
                  pane="planning-areas"
                  permanent
                  direction="center"
                  position={center}
                  className="area-label"
                >
                  {area}
                </Tooltip>
              )}
            </Polygon>
          ))}
        </Pane>
        <TileLayer
          url="https://www.onemap.gov.sg/maps/tiles/Default/{z}/{x}/{y}.png"
          attribution='<a href="https://data.gov.sg/datasets/d_8594ae9ff96d0c708bc2af633048edfb/view">URA 2019</a> · &copy; <a href="https://www.onemap.gov.sg/">OneMap</a>'
          eventHandlers={{ tileerror: () => setUnavailable(true) }}
        />
        {picking && (
          <DropPin
            onPick={(p) => {
              setPoint(p)
              setPicking(false)
            }}
          />
        )}
        {origin && (
          <>
            <Marker position={origin} icon={home} title="Your starting point">
              <Tooltip>{origin.label}</Tooltip>
            </Marker>
            <Circle
              center={origin}
              radius={filters.radius * 1000}
              interactive={false}
              pathOptions={{ color: '#217f60', weight: 2, fillOpacity: 0.06 }}
            />
          </>
        )}
        {!picking &&
          rows.map(({ s, groups, km }) => (
            <Marker
              key={s['School Code']}
              icon={icon}
              title={s['School Name']}
              position={[+s.Latitude, +s.Longitude]}
            >
              <Tooltip>{s['School Name']}</Tooltip>
              <Popup>
                <b>{s['School Name']}</b>
                <br />
                {s.Address}
                {km != null && ' · ' + km.toFixed(1) + ' km'}
                <p>
                  {latest} ·{' '}
                  {groups
                    .map((g) => g + ' ' + cutoff(s, latest, g, filters.affiliation))
                    .join(' · ')}
                </p>
                <button className="link" onClick={() => openSchool(s)}>
                  View school
                </button>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  )
}
