# Singapore Secondary School Finder

An interactive web application to help students and parents find suitable Singapore secondary schools based on Achievement Level (AL) scores and location proximity.


## Features

### Smart AL Score Filtering

- **Automatic Posting Group Detection**: Enter your AL score and the app automatically determines your eligible posting groups based on MOE's official mappings:

  | AL Score | Eligible Posting Groups |
  |----------|------------------------|
  | 4-20     | PG3, IP |
  | 21-22    | PG2, PG3 |
  | 23-24    | PG2 |
  | 25       | PG1, PG2 |
  | 26-30    | PG1 with AL7 or better in English and Maths |

- **Dynamic COP Display**: School cards only show Cut-Off Points for your eligible posting groups
- **Adjustable Range**: Set both minimum and maximum cut-off points to find schools that match your preferences
- **Historical Data Toggle**: Option to include schools based on historical maximum COP (latest three S1 intakes)

### Location-Based Search

- **Town Selection**: Choose from 29 Singapore towns/planning areas including:
  - Ang Mo Kio, Bedok, Bishan, Bukit Batok, Bukit Merah, Bukit Panjang, Bukit Timah
  - Central, Choa Chu Kang, Clementi, Geylang, Hougang, Jurong East, Jurong West
  - Kallang, Marine Parade, Novena, Pasir Ris, Punggol, Queenstown, Sembawang
  - Seng Kang, Serangoon, Tampines, **Tengah**, Toa Payoh, Woodlands, Yishun
- **Postal Code Lookup**: Enter your 6-digit postal code for precise location matching
- **Distance Filtering**: Find schools within a customizable radius (1-50 km)
- **Sort by Distance**: Sort results by nearest schools first when location is set
- **Automatic Geocoding**: Uses a local postal directory for approximate coordinates

### Interactive Map

- **Visual School Locations**: See all matching schools on an interactive map
- **Your Location Marker**: Clearly marked user location with custom icon
- **Distance Radius**: Visual circle showing your search radius
- **School Tooltips**: Hover over markers to see school names
- **Detailed Popups**: Click markers for school details and COP information
- **OneMap Integration**: Uses official Singapore government mapping service

### School Information Cards

Each school card displays:
- School name and full address
- Town/planning area
- Distance from your location (when location is set)
- **COP History Table**: 3-year historical cut-off points (latest three S1 intakes) for your eligible posting groups only

## Live Demo

Visit the live application: **[https://s1.ekchinhui.com/](https://s1.ekchinhui.com/)**

## Technology Stack

- **Frontend Framework**: React 19
- **Build Tool**: Vite 7
- **Mapping**:
  - Leaflet 1.9.4 (open-source mapping library)
  - React-Leaflet 5.0 (React components for Leaflet)
  - OneMap API (Singapore government mapping service)
- **Geolocation**:
  - GeoLib (distance calculations)
  - Local postcode search with a map pin fallback
- **Data Processing**: CSV parsing
- **Styling**: CSS3 with custom styles
- **Hosting**: Vercel

## Prerequisites

- Node.js 20.19+ or 22.12+ and npm
- Modern web browser with JavaScript enabled
- Internet connection (for live street tiles)

## Local Development

### 1. Clone the Repository

```bash
git clone https://github.com/EkChinHui/s1-helper.git
cd s1-helper/school-finder
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173/`

### 4. Build for Production

```bash
npm run build
```

The optimized production build will be in the `dist/` folder.

### 5. Preview Production Build

```bash
npm run preview
```

## Data format and refresh

See the [refresh guide](../README.md). The app reads `public/schools.csv` using
`csv-parse` and discovers the intake years from the column names. Use the
validated refresh script in the parent folder to update it. The bundled CSV
already contains the current snapshot.

## Deployment

The Vercel project builds `school-finder` with `npm ci` and `npm run build` and serves `dist` from the root of [s1.ekchinhui.com](https://s1.ekchinhui.com). Production tracks `main`. The data refresh runs separately before the CSV is committed.

GitHub Actions uses the legacy subpath and output directory for existing GitHub Pages links.

## Configuration

### Map settings and attribution

The [local lookup](https://github.com/Zarilex09/Singapore_Addresses) includes approximate coordinates for 122,259 postal codes. See `public/postcodes-LICENSE.txt` and `tools/postcodes.py` for attribution and rebuilding instructions.

The offline map uses simplified [URA Master Plan 2019 Subzone Boundary (No Sea)](https://data.gov.sg/datasets/d_8594ae9ff96d0c708bc2af633048edfb/view) polygons merged into planning areas under the [Singapore Open Data Licence](https://data.gov.sg/open-data-licence). See `tools/boundaries.py` to regenerate. Street tiles come from OneMap. Town points are in `src/schools.js` and map settings are in `src/SchoolMap.jsx`.

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Internet Explorer: Not supported

## Privacy & Data

- **No User Data Collection**: This app runs entirely in your browser
- **No Cookies**: No tracking or analytics
- **External APIs**:
  - Postal queries remain in the browser
  - OneMap tiles for map display
- **Data Source**: School data is scraped from public websites

## Known Issues & Limitations

1. **Postcodes**: The offline directory dates to August 2023. For newer addresses choose a town or use a map pin.
2. **Browser Caching**: Map tiles are cached by your browser. Use Ctrl+Shift+R to force refresh if maps don't load.
3. **Mobile Performance**: Large datasets may be slower on older mobile devices.
4. **Scraper Reliability**: The web scraper may break if the source website changes structure.

## Contributing

Contributions are welcome! Here's how you can help:

1. **Report Bugs**: Open an issue with details and screenshots
2. **Suggest Features**: Describe new features you'd like to see
3. **Submit PRs**: Fork, make changes, and submit a pull request
4. **Update Data**: Help keep school data current

### Development Workflow

```bash
# Fork and clone
git clone https://github.com/YOUR-USERNAME/s1-helper.git

# Create a feature branch
git checkout -b feature/your-feature-name

# Make changes and test
npm run dev

# Commit with clear messages
git commit -m "Add: your feature description"

# Push and create PR
git push origin feature/your-feature-name
```

## License

This project is for educational purposes. School data is publicly available information.

- Code: MIT License
- Data: Sourced from public websites (MOE, education portals)
- Maps: OneMap (Singapore Land Authority)

## Acknowledgments

- **OneMap**: Singapore Land Authority for mapping services
- **Ministry of Education (MOE)**: Official education data and posting group definitions
- **Leaflet**: Open-source mapping library
- **React + Vite**: Modern web development tools

## Support

- **Issues**: [GitHub Issues](https://github.com/EkChinHui/s1-helper/issues)
- **Discussions**: [GitHub Discussions](https://github.com/EkChinHui/s1-helper/discussions)

## Related Resources

- [MOE Secondary School Posting](https://www.moe.gov.sg/secondary/s1-posting)
- [MOE Full Subject-Based Banding](https://www.moe.gov.sg/microsites/psle-fsbb/full-subject-based-banding/secondary-school-posting.html)
- [OneMap API Documentation](https://www.onemap.gov.sg/docs/)
- [Singapore School Information](https://www.moe.gov.sg/schoolfinder)

---

*Last Updated: December 2026*
