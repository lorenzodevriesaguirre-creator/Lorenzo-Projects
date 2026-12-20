const strokes = {
  tablet:'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM6.5 17.5l11-11',
  bag:'M5 11a7 7 0 0 1 14 0v8q0 2-2 2H7q-2 0-2-2ZM9 4.6V4a3 2 0 0 1 6 0v.6M8 21v-6q0-2 2-2h4q2 0 2 2v6M10 9h4',
  gear:'M9.6 3.3 10 2h4l.5 2 2.1 1.2 2.1-.6 2.1 3.6-1.5 1.7v4.2l1.5 1.7-2.1 3.6-2.1-.6-2.1 1.2-.5 2h-4l-.5-2-2.1-1.2-2.1.6-2.1-3.6 1.5-1.7V9.9L3.2 8.2l2.1-3.6 2.1.6L9.5 4ZM15.6 12a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 0 1 7.2 0Z',
  morning:'M3 18h18M2 14h20M7 14a5 5 0 1 1 10 0M12 3v2m-7 1 1.5 1.5M19 6l-1.5 1.5',
  midday:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  snack:'M12 8Q7 5 4.5 9q-2 4 1 10 2 4 6.5 2 4.5 2 6.5-2 3-6 1-10Q17 5 12 8ZM12 7Q12 2 17 2q0 5-5 5ZM12 8q-1-4-4-5',
  bookmark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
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
export const logo = `<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
<path fill="var(--accent)" d="M2 8.6Q.4 8 2 7.2L14.3 1a4 4 0 0 1 3.4 0L30 7.2q1.6.8 0 1.4l-12.3 6.3a4 4 0 0 1-3.4 0Z"/>
<path fill="var(--mid)" d="M1 15.8 6.2 13 16 18 26 13 31 15.8l-13.5 7q-1.5.7-3 0Z"/>
<path fill="var(--aqua)" d="M1 24 6 21.3 16 26.3 26 21.3 31 24 17.5 31q-1.5.7-3 0Z"/></svg>`;

// Parametric ribbon. One path per strand, no animation or network assets.
export const horizon = `<svg aria-hidden="true" class="horizon" viewBox="0 0 340 180" preserveAspectRatio="none">
<defs>
<linearGradient id="current" x1="0" x2="1" y1="0" y2=".1">
<stop stop-color="var(--aqua)" stop-opacity="0"/><stop offset=".24" stop-color="var(--aqua)" stop-opacity=".37"/><stop offset=".52" stop-color="var(--mid)" stop-opacity=".85"/><stop offset=".76" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".7"/>
</linearGradient>
</defs>
<g stroke="url(#current)" fill="none">
${Array.from({length:48},(_,i)=>{
  const t=i/47;
  return `<path opacity="${.91-.48*t}" stroke-width="${i%7===0?1.1:.72}" d="M0 ${130-72*t} C 85 ${178-188*t},116 ${11+209*t},190 ${81+21*t} S 265 ${181-211*t},348 ${13+108*t}"/>`;
}).join('')}</g></svg>`;
