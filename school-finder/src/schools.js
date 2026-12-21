// Singapore towns with approximate coordinates for distance calculation
export const TOWN_COORDS = {
  'Toa Payoh': { lat: 1.3341, lng: 103.8561 },
  'Bukit Timah': { lat: 1.3294, lng: 103.8008 },
  Bishan: { lat: 1.3526, lng: 103.8352 },
  Queenstown: { lat: 1.2942, lng: 103.8062 },
  Kallang: { lat: 1.3116, lng: 103.8636 },
  'Jurong West': { lat: 1.3404, lng: 103.709 },
  Novena: { lat: 1.3202, lng: 103.8437 },
  Tampines: { lat: 1.3537, lng: 103.9447 },
  'Ang Mo Kio': { lat: 1.3691, lng: 103.8454 },
  'Bukit Merah': { lat: 1.2824, lng: 103.8235 },
  'Marine Parade': { lat: 1.302, lng: 103.9061 },
  Bedok: { lat: 1.3236, lng: 103.9273 },
  'Seng Kang': { lat: 1.3868, lng: 103.8914 },
  Hougang: { lat: 1.3612, lng: 103.8864 },
  'Choa Chu Kang': { lat: 1.384, lng: 103.747 },
  Woodlands: { lat: 1.4382, lng: 103.7891 },
  'Pasir Ris': { lat: 1.3721, lng: 103.9474 },
  Serangoon: { lat: 1.3554, lng: 103.8679 },
  Punggol: { lat: 1.4043, lng: 103.9021 },
  Geylang: { lat: 1.3201, lng: 103.8918 },
  'Jurong East': { lat: 1.3329, lng: 103.7436 },
  'Bukit Batok': { lat: 1.359, lng: 103.7537 },
  'Bukit Panjang': { lat: 1.3774, lng: 103.7719 },
  Yishun: { lat: 1.4304, lng: 103.8354 },
  Clementi: { lat: 1.3162, lng: 103.7649 },
  Sembawang: { lat: 1.4491, lng: 103.8185 },
  Tengah: { lat: 1.3644, lng: 103.72 },
  Central: { lat: 1.2897, lng: 103.85 },
}

// Get eligible posting groups based on AL score (MOE official mappings)
export const getEligibleGroups = (score) => {
  if (score <= 20) return ['PG3', 'IP'] // G3 + IP eligible
  if (score <= 22) return ['PG2', 'PG3'] // G2 or G3
  if (score <= 24) return ['PG2'] // G2 only
  if (score === 25) return ['PG1', 'PG2'] // G1 or G2
  return ['PG1'] // 26-30: G1 only
}

export const tracks = ['PG3', 'IP', 'PG2', 'PG1']
export const types = { all: 'All', mixed: 'Co-ed', boys: 'Boys', girls: 'Girls' }
export const languages = { CL: 'Chinese', ML: 'Malay', TL: 'Tamil' }

export function cutoff(school, year, group, affiliated) {
  const key = year + '_' + group
  const value = school[key + '_Aff']
  return affiliated === school['School Code'] && /^\d/.test(value) ? value + 'ᴬ' : school[key]
}

export function routes(school, years, filters) {
  const { score, historical, cap, affiliation } = filters
  return getEligibleGroups(score).filter((group) => {
    const scores = (historical ? years : years.slice(0, 1))
      .map((y) => parseInt(cutoff(school, y, group, affiliation), 10))
      .filter(Number.isFinite)
    const highest = Math.max(...scores)
    return highest >= score && highest <= cap
  })
}

let postcodeData
export async function lookup(postcode) {
  if (!postcodeData) {
    const response = await fetch(import.meta.env.BASE_URL + 'postcodes.bin')
    if (!response.ok) throw Error('Lookup unavailable')
    postcodeData = new DataView(await response.arrayBuffer())
  }
  const code = Number(postcode)
  let low = 0,
    high = postcodeData.byteLength / 8 - 1
  while (low <= high) {
    const i = Math.floor((low + high) / 2)
    const candidate = postcodeData.getUint32(i * 8, true)
    if (candidate === code)
      return {
        lat: 1 + postcodeData.getUint16(i * 8 + 4, true) / 10000,
        lng: 103 + postcodeData.getUint16(i * 8 + 6, true) / 10000,
        label: postcode,
      }
    if (candidate < code) low = i + 1
    else high = i - 1
  }
  return null
}
