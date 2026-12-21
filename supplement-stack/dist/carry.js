import { supplements, time } from './data.js?v=7e';

const compartments = [
  { id: 'caffeine', level: 'Top', code: 'C · 100', length: 19.4, width: 6.5 },
  { id: 'theanine', level: 'Middle', code: 'LT · 200', length: 18.9, width: 6.7 },
  { id: 'tyrosine', level: 'Bottom', code: 'TY · 500' },
];
const view = { angle: -35, elevation: 16, exploded: false, preset: 'cutaway' };
const radians = (degrees) => (degrees * Math.PI) / 180;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function fitCapsules(length, width, count, diameter, depth) {
  if (!count) return { segments: [], gap: null };
  if (length < width) return { segments: [], gap: -1 };
  const radius = width / 2;
  const linear = (length - width) / 2;
  const offset = count === 2 ? (width + 0.35) / 2 : 0;
  let best = { gap: -Infinity, segments: [] };
  // Parallel centerlines run in separate vertical planes. Their separation
  // exceeds one capsule diameter, so the 3D capsule solids cannot intersect.
  for (let angle = 7; angle <= 89; angle++) {
    const dy = linear * Math.sin(radians(angle)),
      dz = linear * Math.cos(radians(angle));
    const gap = Math.min(diameter / 2 - radius - Math.hypot(offset, dy), depth / 2 - radius - dz);
    if (gap > best.gap) {
      best = {
        gap,
        angle,
        segments:
          count === 2
            ? [
                [
                  [-offset, -dy, -dz],
                  [-offset, dy, dz],
                ],
                [
                  [offset, -dy, dz],
                  [offset, dy, -dz],
                ],
              ]
            : [
                [
                  [0, -dy, -dz],
                  [0, dy, dz],
                ],
              ],
      };
    }
  }
  return best;
}
function parts(list, prefs) {
  return compartments.map((part) => {
    const doses = list.filter((dose) => dose.supplement === part.id);
    const length = part.length ?? prefs.tyLength,
      width = part.width ?? prefs.tyWidth;
    return {
      ...part,
      doses,
      length,
      width,
      fit: fitCapsules(length, width, doses.length, prefs.diameter, prefs.depth),
    };
  });
}

function draw(canvas, parts, prefs) {
  if (!canvas.clientWidth) return;
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  const pixels = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.floor(width * pixels)) canvas.width = width * pixels;
  if (canvas.height !== Math.floor(height * pixels)) canvas.height = height * pixels;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(pixels, 0, 0, pixels, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const angle = radians(view.angle),
    elevation = radians(view.elevation);
  const right = [Math.cos(angle), Math.sin(angle), 0];
  const up = [
    -Math.sin(angle) * Math.sin(elevation),
    Math.cos(angle) * Math.sin(elevation),
    Math.cos(elevation),
  ];
  const front = [
    -Math.sin(angle) * Math.cos(elevation),
    Math.cos(angle) * Math.cos(elevation),
    -Math.sin(elevation),
  ];
  const radius = prefs.diameter / 2 + 1.4,
    heightMm = prefs.depth;
  const step = heightMm + (view.exploded ? 9 : 2);
  const modelWidth = view.preset === 'top' ? radius * 6 + 8 : radius * 2.9;
  const scale = Math.min(
    (height - 48) / (step * 2 + heightMm + 10),
    (width - (view.preset === 'top' ? 28 : 95)) / modelWidth,
    6,
  );
  const origin = [width / 2 - (view.preset === 'top' ? 0 : 15), height / 2 + 9];
  const project = (p) => [origin[0] + scale * dot(p, right), origin[1] - scale * dot(p, up)];
  const modelColor = getComputedStyle(canvas).color;
  const dark = document.documentElement.dataset.theme === 'dark';
  function drawPath(points, { stroke, fill, lineWidth = 1, closed = false } = {}) {
    ctx.beginPath();
    points.map(project).forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (closed) ctx.closePath();
    ctx.lineWidth = lineWidth;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  const point = (r, t, z, dx = 0) => [r * Math.cos(t) + dx, r * Math.sin(t), z];
  const ring = (r, z) => Array.from({ length: 53 }, (_, i) => point(r, (i * Math.PI) / 26, z));
  const location = (index) => {
    if (view.preset === 'top') return { z: 0, x: (index - 1) * (radius * 2 + 4) };
    return { z: (1 - index) * step, x: 0 };
  };
  const shifted = (points, z, x) => points.map(([a, b, c]) => [a + x, b, c + z]);
  const ringTop = heightMm / 2,
    ringBottom = -ringTop;
  const ordered = parts
    .map((part, index) => ({ ...part, ...location(index) }))
    .sort((a, b) => dot([a.x, 0, a.z], front) - dot([b.x, 0, b.z], front));
  for (const part of ordered) {
    const { z, x } = part;
    const color = supplements[part.id][dark ? 'dark' : 'color'];
    drawPath(shifted(ring(radius, ringBottom), z, x), {
      fill: '#303437',
      stroke: '#626a70',
      closed: true,
    });
    for (let i = 0; i < 52; i++) {
      const start = (i * Math.PI) / 26,
        end = ((i + 1) * Math.PI) / 26;
      const depth = dot(point(1, (start + end) / 2, 0), front);
      if (depth > 0.06) continue;
      const light = Math.round(
        13 +
          36 * (0.5 + 0.5 * Math.cos(start - angle + 0.7)) +
          32 * Math.pow(Math.abs(Math.cos(start - angle + 0.5)), 24),
      );
      drawPath(
        shifted(
          [
            point(radius, start, ringBottom),
            point(radius, end, ringBottom),
            point(radius, end, ringTop),
            point(radius, start, ringTop),
          ],
          z,
          x,
        ),
        { fill: `rgb(${light},${light + 3},${light + 6})`, closed: true },
      );
    }
    drawPath(shifted(ring(radius, ringBottom), z, x), { stroke: '#606970' });
    const solids = part.fit.gap >= 0 ? part.fit.segments : [];
    const sorted = solids
      .slice()
      .sort((a, b) => dot(a[0], front) + dot(a[1], front) - dot(b[0], front) - dot(b[1], front));
    for (const segment of sorted) {
      const [a, b] = shifted(segment, z, x).map(project);
      const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        length = Math.hypot(dx, dy);
      const pillRadius = (part.width * scale) / 2;
      ctx.save();
      ctx.translate(...middle);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath();
      ctx.roundRect(
        -length / 2 - pillRadius,
        -pillRadius,
        length + pillRadius * 2,
        pillRadius * 2,
        pillRadius,
      );
      const shade = ctx.createLinearGradient(0, -pillRadius, 0, pillRadius);
      shade.addColorStop(0, '#f8f2d7');
      shade.addColorStop(0.24, color);
      shade.addColorStop(1, '#242726');
      ctx.fillStyle = shade;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#202423';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -pillRadius + 0.6);
      ctx.lineTo(0, pillRadius - 0.6);
      ctx.strokeStyle = '#12171488';
      ctx.stroke();
      ctx.restore();
    }
    if (!solids.length) {
      const [px, py] = project([x, 0, z]);
      ctx.fillStyle = '#e2e6e2';
      ctx.textAlign = 'center';
      ctx.font = '600 10px system-ui';
      ctx.fillText(part.doses.length ? 'No layout' : 'Empty', px, py + 4);
    }
    drawPath(shifted(ring(radius, ringTop), z, x), { stroke: '#93a4ba', lineWidth: 2.6 });
    drawPath(shifted(ring(prefs.diameter / 2, ringTop - 0.6), z, x), { stroke: '#474f56' });
    if (view.preset !== 'top') {
      const [px, py] = project([0, 0, z]);
      ctx.fillStyle = modelColor;
      ctx.textAlign = 'left';
      ctx.font = '650 13px system-ui';
      ctx.fillText(part.code, px + radius * scale + 9, py + 4);
    }
  }
  if (view.preset !== 'top') {
    const z = step + ringTop + 3;
    const loop = Array.from({ length: 35 }, (_, i) => [
      right[0] * 3 * Math.cos((i * Math.PI) / 17),
      right[1] * 3 * Math.cos((i * Math.PI) / 17),
      z + 2.5 * Math.sin((i * Math.PI) / 17),
    ]);
    drawPath(loop, { stroke: '#687179', lineWidth: 3 });
  } else {
    for (const [index, part] of parts.entries()) {
      const [x, y] = project([location(index).x, 0, 0]);
      ctx.fillStyle = modelColor;
      ctx.textAlign = 'center';
      ctx.font = '650 11px system-ui';
      ctx.fillText(part.code, x, y + radius * scale + 20);
    }
  }
}

const presets = {
  cutaway: [-35, 16, false],
  top: [0, -90, false],
  side: [0, 0, false],
  exploded: [-35, 19, true],
};
export function carryMarkup() {
  return `<div class="layout">
  <div class="carry-model">
    <div class="segment" role="group" aria-label="Container view">${Object.keys(presets)
      .map((key) => `<button data-view="${key}">${key[0].toUpperCase() + key.slice(1)}</button>`)
      .join('')}</div>
    <canvas id="pill-model" class="model" aria-label="Three-compartment pill container cutaway" role="img">Use the compartment list for capsule quantities and fit.</canvas>

    <p class="caption center">Drag to rotate · Estimated fit</p>
  </div>
  <div class="carry-setup">
    <div class="section-title"><h2>Pack today</h2><p id="carry-count" class="status"></p></div>
    <div id="compartment-list"></div><details id="packing"><summary>Packing checklist</summary><div id="packed"></div></details>
    <details><summary>Container settings</summary><div class="fields">
      <label class="field">Internal diameter (mm)<input type="number" data-pref="diameter" min="10" max="32" step=".1"></label>
      <label class="field">Usable depth (mm)<input type="number" data-pref="depth" min="10" max="42" step=".1"></label>
      <label class="field">Tyrosine length (mm, assumed)<input type="number" data-pref="tyLength" min="9" max="35" step=".1"></label>
      <label class="field">Tyrosine width (mm, assumed)<input type="number" data-pref="tyWidth" min="3" max="15" step=".1"></label>
      <label class="field">Rotation<input id="azimuth" type="range" min="-180" max="180" step="1" value="-35"></label>
      <label class="field">Elevation<input id="elevation" type="range" min="-90" max="90" step="1" value="16"></label>
    </div><p class="caption">Estimated from photos, caffeine 19.4 × 6.5 mm, L-theanine 18.9 × 6.7 mm, D3 + K2 10.5 × 6.2 mm and magnesium 20.32 × 8.4 mm. Tyrosine and B-complex dimensions are unverified.</p></details>
  </div></div>`;
}
export function setupCarry(root, getData) {
  const canvas = root.querySelector('canvas');
  const az = root.querySelector('#azimuth'),
    el = root.querySelector('#elevation');
  const repaint = () => {
    const { list, prefs } = getData();
    draw(canvas, parts(list, prefs), prefs);
    for (const button of root.querySelectorAll('[data-view]'))
      button.setAttribute('aria-pressed', String(button.dataset.view === view.preset));
    az.value = view.angle;
    el.value = view.elevation;
    for (const input of [az,el]) input.style.setProperty('--fraction', (input.value-input.min)*100/(input.max-input.min)+'%');
  };
  root.addEventListener('click', (event) => {
    const preset = event.target.closest('[data-view]')?.dataset.view;
    if (!preset) return;
    [view.angle, view.elevation, view.exploded] = presets[preset];
    view.preset = preset;
    repaint();
    if (event.target.closest('.compartment')) canvas.scrollIntoView({ block: 'center' });
  });
  let frame;
  const setAngle = () => {
    view.angle = +az.value;
    view.elevation = +el.value;
    view.preset = view.exploded ? 'exploded' : 'cutaway';
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = null;
        repaint();
      });
  };
  az.addEventListener('input', setAngle);
  el.addEventListener('input', setAngle);
  let last;
  canvas.addEventListener('pointerdown', (event) => {
    last = [event.clientX, event.clientY];
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!last) return;
    az.value = ((view.angle + (event.clientX - last[0]) * 0.8 + 540) % 360) - 180;
    el.value = Math.max(-90, Math.min(90, view.elevation + (event.clientY - last[1]) * 0.5));
    last = [event.clientX, event.clientY];
    setAngle();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, () => {
      last = null;
    });
  new ResizeObserver(repaint).observe(canvas);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repaint);
  return repaint;
}
export function renderCarry(root, list, prefs) {
  const expanded = new Set(
    [...root.querySelectorAll('.compartment:has(details[open])')].map((el) => el.dataset.compartment),
  );
  root.querySelector('#carry-count').textContent = !list.length ? 'Nothing to pack' :
    `${list.length} ${list.length === 1 ? 'capsule' : 'capsules'}`;
  root.querySelector('#compartment-list').innerHTML = parts(list, prefs)
    .map((part) => {
      const { doses, fit } = part;
      const count = doses.length;
      const times = doses.map((dose) => time(dose.minute)).join(' · ');
      const fitWarning =
        count && fit.gap < 0.2 ? (fit.gap < 0 ? 'Doesn’t fit in model' : 'Tight fit in model') : '';
      const sizeNote = count && part.id === 'tyrosine' ? 'Size assumed' : '';
      return `<section class="compartment" data-compartment="${part.id}">
      <details ${expanded.has(part.id) ? 'open' : ''}>
        <summary>
          <span class="part-label"><strong><i class="swatch" style="--series:var(--graph-${part.id})"></i>${supplements[part.id].name}</strong>
          <small>${part.level} · ${part.code.split(" · ")[1]} mg${times ? ` · ${times}` : ''}</small>
          ${fitWarning || sizeNote ? `<small class="${fitWarning ? 'warning' : 'muted'}">${[fitWarning, sizeNote].filter(Boolean).join(' · ')}</small>` : ''}</span>
          <span class="qty ${count ? 'filled' : ''}" style="--part:var(--graph-${part.id})">${count ? `×${count}` : 'Empty'}</span>
        </summary>
      <p class="caption">${part.length} × ${part.width} mm${fit.angle ? ' · ' + fit.angle + '° tilt from vertical' : ''}${count && fit.gap >= 0 ? ' · ' + fit.gap.toFixed(2) + ' mm minimum wall clearance' : ''}</p>
      </details>
    </section>`;
    })
    .join('');
}
