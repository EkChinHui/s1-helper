/* Decorative vector artwork. The buildings are illustrative, not school logos. */
export function BookMark() {
  return (
    <svg viewBox="0 0 40 36" width="38" height="35" fill="none" aria-hidden="true">
      <path d="M1 9 17 16v18L1 26z" fill="#82d8ac" />
      <path d="M39 9 23 16v18l16-8z" fill="#ffdb73" />
      <path d="m5 5 13 7V6L6 0zm30 0-13 7V6l12-6z" fill="#fff8e7" />
    </svg>
  )
}

function Tree({ x, y, size = 1, shade = '#61b387', tall = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {tall ? (
        <path d="M0-72C-12-72-19-39-18-26Q-17-12 0-12T18-26C19-39 12-72 0-72" fill={shade} />
      ) : (
        <path d="M-20-19C-38-20-36-47-19-48C-16-74 19-72 21-49C41-46 36-16 16-17Z" fill={shade} />
      )}
      <path
        d="M0 0v-48m0 23-12-11m12 5 10-9"
        stroke="#154c40"
        strokeWidth="2.7"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  )
}

function Windows({ x, y, n, step = 16, w = 10, h = 13, color = '#245953' }) {
  return (
    <g fill={color}>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x + i * step} y={y} width={w} height={h} rx=".7" />
      ))}
    </g>
  )
}

export function Campus() {
  return (
    <svg aria-hidden="true" className="campus" viewBox="0 0 540 175" fill="none">
      <circle cx="371" cy="85" r="62" fill="#ffda73" />
      <g fill="#9bd6be">
        <path d="M85 47q2-10 14-10c4-15 25-16 32-4q15-5 20 9l13 5z" />
        <path d="M405 42q2-7 10-7 7-20 24-7 13-3 17 9l15 5z" fill="#d8efcc" />
        <path d="M8 93q3-7 11-6 8-14 18-5 13-2 17 11z" opacity=".5" />
      </g>
      <g fill="#377966">
        {[
          [49, 86, 28],
          [82, 68, 40],
          [118, 93, 39],
          [396, 86, 40],
          [435, 61, 41],
          [480, 99, 23],
        ].map(([x, y, w]) => (
          <g key={x}>
            <path d={`M${x} 154V${y}h${w}V154z`} />
            <rect x={x + 4} y={y - 5} width={w * 0.6} height="6" />
            {Array.from({ length: 5 }, (_, i) => (
              <Windows
                key={i}
                x={x + 5}
                y={y + 7 + i * 11}
                n={Math.floor((w - 4) / 9)}
                step={9}
                w={5}
                h={6}
                color="#205b4b"
              />
            ))}
          </g>
        ))}
      </g>
      <g stroke="#a2dbc3" strokeWidth="2.2" strokeLinecap="round">
        <path d="M177 30q6-1 9 5 3-7 9-8m9-13q4-1 7 3 2-4 7-5m84 20q5-2 9 3 3-6 8-7" />
      </g>
      <path
        fill="#358360"
        d="M0 175q2-29 35-29 6-29 47-28 23-27 58-9h239q14-17 47-8 36-9 49 28 31-5 37 19 22 3 28 27"
      />
      <Tree x={142} y={169} size={1.43} tall shade="#80bf7f" />
      <Tree x={423} y={168} size={1.4} tall shade="#5cad74" />
      <g>
        <path d="M153 99h237v76H153z" fill="#ffe7b7" />
        <path d="M153 97h237v9H153z" fill="#e8ac76" />
        <path d="M146 99l16-21h220l17 21" fill="#f48458" />
        <path d="M147 99h251" stroke="#a64838" strokeWidth="4" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <Windows x={164} y={110 + 24 * i} n={14} step={16} w={10} h={13} />
            <path d={`M152 ${124 + 24 * i}h240`} stroke="#ddae7f" strokeWidth="3" />
          </g>
        ))}
        <path d="M222 88h95v87h-95z" fill="#dbab76" />
        <path d="M230 175V76l39-23 40 23v99" fill="#fff0c7" />
        <path d="M269 57V14" stroke="#f5edcc" strokeWidth="3" />
        <path d="M270 15q9-5 17-1t17 0v11l-34 2" fill="#ff6054" />
        <path d="M270 26q8-5 17-1t17 0v11q-8 4-17 0t-17 1" fill="#fffae7" />
        <path d="M277 16a4 4 0 1 0 3 6 3.7 3.7 0 0 1-3-6" fill="white" />
        <path d="M219 82l50-32 51 32v8l-51-31-50 31" fill="#af4b36" />
        <path d="M217 78l52-34 53 34-4 6-49-31-48 31" fill="#ff895a" />
        <circle cx="269" cy="89" r="17" fill="#fdf9e5" stroke="#22564b" strokeWidth="4" />
        <path d="M269 79v10l7 4" stroke="#22564b" strokeWidth="3.4" strokeLinecap="round" />
        <path fill="#25594f" d="M250 175v-32a19 19 0 0 1 38 0v32" />
        <path d="M269 131v42" stroke="#5d9980" strokeWidth="2" />
        <path d="M229 114h80v8h-80z" fill="#f18a5f" />
        <path d="M238 123v52m62-52v52" stroke="#efc482" strokeWidth="6" />
        <path d="M245 166h48v5h-48zm-6 6h60v3h-60z" fill="#e5ac6b" />
      </g>
      <Tree x={104} y={175} size={1.45} shade="#62b581" />
      <Tree x={186} y={179} size={0.94} tall shade="#5eaf76" />
      <Tree x={385} y={180} size={1.28} shade="#80c787" />
      <Tree x={462} y={176} size={0.95} tall shade="#a6d18c" />
      <path
        d="M21 175q5-24 30-17 16-30 39-4 27-6 33 21m-2 0q3-22 27-17 18-24 33 1 25-10 31 16m111 0q7-22 30-14 18-20 35 1 16-12 32 0 19-16 34 0 27-9 39 13"
        fill="#2d805c"
      />
      <path
        d="M46 175q2-10 14-8 10-12 21 0 10-3 15 8m63 0q9-16 24-7 16-14 27 7m155 0q8-17 25-9 18-18 36 9"
        fill="#9cca71"
      />
    </svg>
  )
}

const colors = [
  ['#dfefe8', '#207b63'],
  ['#e6edfc', '#5271ac'],
  ['#fff0d5', '#ad722c'],
  ['#f0e8fa', '#8656a0'],
  ['#ffebe3', '#cc6545'],
]
export function SchoolIcon({ index }) {
  const [background, color] = colors[index % colors.length]
  return (
    <svg viewBox="0 0 48 48" className="school-icon" aria-hidden="true">
      <rect width="48" height="48" rx="13" fill={background} />
      <g
        transform="translate(9,8)"
        fill="none"
        stroke={color}
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M1 28h28M3 28V15h5m14 0h5v13M8 28V12l7-5 7 5v16M15 7V2l6 1-6 2M13 28v-6h4v6" />
        <circle cx="15" cy="15" r="2.1" />
        <path d="M5.5 19v1m0 3v1m19-5v1m0 3v1" />
      </g>
    </svg>
  )
}
