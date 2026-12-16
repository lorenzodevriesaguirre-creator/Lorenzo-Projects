const strokes = {
  home: 'M3 10 12 2.8 21 10v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z',
  timeline: 'M9 5h12M9 12h12M9 19h12M2 5l1 1 2-2M2 12l1 1 2-2M2 19l1 1 2-2',
  nutrition: 'M5 3v5a3 3 0 0 0 6 0V3M8 3v18M19 21V3q-5 3-4 11h4',
  carry: 'M5 8C5 4 19 4 19 8v11c0 4-14 4-14 0zM5 8c0 4 14 4 14 0M5 13c0 4 14 4 14 0M9 5a3 3 0 1 1 6 0',
  analytics: 'M4 20V11M10 20V4M16 20V8M22 20V2',
  settings:
    'M3 6h10m5 0h3M3 12h3m5 0h10M3 18h10m5 0h3M18 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M11 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  water: 'M12 2C9 7 5 10 5 14a7 7 0 0 0 14 0c0-4-4-7-7-12ZM8.5 14a3 3 0 0 0 3 3.3',
  pill: 'M4 12.4 12.4 4a5.38 5.38 0 0 1 7.6 7.6L11.6 20A5.38 5.38 0 0 1 4 12.4ZM8 8l8 8',
  calendar:
    'M3 7q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM3 10h18M8 3v4m8-4v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
  next: 'm9 5 7 7-7 7',
  down: 'm6 9 6 6 6-6',
  back: 'm15 5-7 7 7 7',
  add: 'M5 12h14M12 5v14',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'm4 12 5 5L20 6',
  expand: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  sleep: 'M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z',
  gym: 'm6 3-3 3 5 5 3-3ZM13 16l5 5 3-3-5-5ZM9.5 9.5l5 5M2 2l2 2m16 16 2 2M8 2l4 4M2 8l4 4m6 6 4 4m2-10 4 4',
  meal: 'M4 3v5q0 4 6 0V3M7 3v18M19 3q-5 3-5 11h5m0-11v18',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.1',
  edit: 'm4 16 12-12q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4',
};
export const icon = (name, size = 21) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === 'analytics' ? 2.5 : 1.85}" stroke-linecap="round" stroke-linejoin="round"><path d="${strokes[name]}"/></svg>`;
export const logo = `<svg width="29" height="29" viewBox="0 0 32 32" aria-hidden="true"><path fill="#88dcff" d="M1 9 16 1l15 8-15 8Z"/><path fill="#458eff" d="m1 16 4.5-2.4L16 19.2l10.5-5.6L31 16l-15 8Z"/><path fill="#305dff" d="m1 23 4.5-2.4L16 26.2l10.5-5.6L31 23l-15 8Z"/></svg>`;

// Creatine, PubChem CID 586. Projected heavy atoms of the 3D conformer,
// with hydrogen omitted and a cool palette chosen for the Home header.
const atoms = [
  ['O', 115, 108, 10.5],
  ['O', 61, 102.5, 11],
  ['N', 55.6, 57.4, 10.5],
  ['N', 14, 20.2, 9.6],
  ['N', 61.5, 14, 10.8],
  ['C', 87.4, 71.3, 10],
  ['C', 35.2, 74, 8.2],
  ['C', 44.7, 30.2, 10.3],
  ['C', 85.8, 95.4, 11.3],
];
const bonds = [
  [0, 8],
  [1, 8, 2],
  [2, 5],
  [2, 6],
  [2, 7],
  [3, 7],
  [4, 7, 2],
  [5, 8],
];
const glass = {
  O: ['#edffff', '#77ebff', '#1c99de', '#07477f', '#67e6ff'],
  N: ['#dfedff', '#699eff', '#255fec', '#102e93', '#73aaff'],
  C: ['#ffffff', '#d0e9ff', '#719ed6', '#274f95', '#b6e8ff'],
};
function sphere([element, x, y, r]) {
  return `<g transform="translate(${x} ${y}) scale(${r / 10})">
    <circle r="10" fill="url(#atom-${element})" stroke="${glass[element][4]}" stroke-width=".45"/>
    <path d="M-8,-2 A8.5,8.5 0 0,1 2,-8.5" fill="none" stroke="white" stroke-width=".75" stroke-linecap="round" opacity=".75"/>
    <ellipse cx="-3" cy="-5.5" rx="3.3" ry="1.55" transform="rotate(-28 -3 -5.5)" fill="white" opacity=".66"/>
    <path d="M-5,6 Q3,10 8,2 Q6,10 -5,8Z" fill="${glass[element][4]}" opacity=".85"/>
  </g>`;
}
function bond([from, to, order]) {
  const [, x, y] = atoms[from],
    [, endX, endY] = atoms[to];
  const angle = (Math.atan2(endY - y, endX - x) * 180) / Math.PI;
  const length = Math.hypot(endX - x, endY - y);
  const rod = (center, width) =>
    `<rect y="${center - width / 2}" width="${length}" height="${width}" fill="url(#rod)"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${angle})">${order === 2 ? rod(-2.7, 3.5) + rod(2.7, 3.5) : rod(0, 5.5)}</g>`;
}
export const creatineModel = `<div class="molecule" aria-hidden="true">
  <svg viewBox="0 0 130 123" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="rod" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#608cca"/><stop offset=".28" stop-color="#eafaff"/>
        <stop offset=".65" stop-color="#81b2eb"/><stop offset="1" stop-color="#355f9b"/>
      </linearGradient>
      ${Object.entries(glass)
        .map(
          ([atom, colors]) => `<radialGradient id="atom-${atom}" fx=".28" fy=".2">
        ${colors.map((color, i) => `<stop offset="${[0, 0.24, 0.58, 0.86, 1][i]}" stop-color="${color}"/>`).join('')}
      </radialGradient>`,
        )
        .join('')}
    </defs>
    ${bonds.map(bond).join('')}
    ${atoms.map(sphere).join('')}
  </svg></div>`;
