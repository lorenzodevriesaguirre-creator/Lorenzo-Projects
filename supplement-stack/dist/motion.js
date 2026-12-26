// Motion is progressive enhancement. State, focus and values change synchronously.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const settle = 'cubic-bezier(.2,.72,.26,1)';
const leave = 'cubic-bezier(.4,0,.85,.5)';
const running = new Set();
const allowed = el => el?.isConnected && typeof el.animate === 'function' && !reduced.matches && !document.hidden;

export function presentTheme(theme) {
  const light = theme === 'system' ? !matchMedia('(prefers-color-scheme:dark)').matches : theme === 'light';
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]').content = light ? '#f1f5f6' : '#0b1014';
  return light;
}

// Read the existing preference while the larger modules are still arriving.
// The module is deferred so the parser can continue to discover assets.
if (!document.body?.dataset.page) {
  try {
    const saved = JSON.parse(localStorage.getItem('lorenzo-planner-v3'));
    if (saved?.version === 3) presentTheme(saved.options?.theme);
  } catch {
    // Storage may be unavailable. Leave validation and recovery to the app.
  }
}

function stop(id) {
  for (const animation of running) if (animation.id === id) animation.cancel();
}
function inFlight(el, id) {
  for (const animation of running) {
    if (animation.id === id && animation.effect?.target === el &&
        animation.playState !== 'finished' && animation.playState !== 'idle') return true;
  }
  return false;
}

function play(el, id, frames, duration, easing = settle) {
  if (!allowed(el)) return;
  // A partial implementation may expose animate() but reject a keyframe or
  // lack the completion promise. The underlying UI is already at its destination.
  let animation;
  try {
    animation = el.animate(frames, {id, duration, easing});
  } catch {
    return;
  }
  if (typeof animation?.cancel !== 'function' || typeof animation.finished?.then !== 'function') {
    animation?.cancel?.();
    return;
  }
  running.add(animation);
  const done = () => running.delete(animation);
  animation.finished.then(done, done);
  return animation;
}

function settleAll() {
  for (const animation of running) animation.cancel();
}
if (reduced.addEventListener) reduced.addEventListener('change', settleAll);
else reduced.addListener?.(settleAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) settleAll(); });
window.addEventListener('pagehide', settleAll);

// The iPhone keyboard can cover a fixed dialog without resizing the layout.
// Follow the visible window only while editing, never during pinch zoom.
const visual = window.visualViewport;
if (visual) {
  let queued = false;
  let owner = null;
  function fitEditor() {
    queued = false;
    const field = document.activeElement;
    const editor = field?.matches('textarea, input:is([type=text],[type=number],[type=search],[type=email],[type=url],[type=tel],:not([type]))');
    if (!editor && !owner) return;
    const sheet = document.getElementById('sheet');
    const view = document.getElementById('viewport');
    const height = document.documentElement.clientHeight;
    const covered = Math.abs(visual.scale - 1) < .01 && height - visual.height > 100;
    // Keep the target still between pointer down and click on Save.
    let next = null;
    if (covered && !document.hidden) {
      if (sheet?.open) {
        if (editor || owner === sheet) next = sheet;
      } else if (editor && view?.contains(field)) next = view;
    }
    if (owner && next !== owner) {
      owner.removeAttribute('data-keyboard');
      owner.style.removeProperty('--key-height');
      owner.style.removeProperty('--key-bottom');
      owner = null;
    }
    if (!next) return;
    owner = next;
    const top = Math.max(0, visual.offsetTop);
    const bottom = top + visual.height;
    const dialog = owner === sheet;
    const edge = dialog ? height : view.getBoundingClientRect().bottom;
    owner.toggleAttribute('data-keyboard', true);
    owner.style.setProperty('--key-bottom', Math.max(0, Math.round(edge - bottom)) + 'px');
    if (dialog) owner.style.setProperty('--key-height', Math.floor(visual.height) + 'px');
    if (!editor) return;
    const bounds = owner.getBoundingClientRect();
    const header = dialog && sheet.querySelector('header.section-title');
    const start = Math.max(bounds.top, top, header ? header.getBoundingClientRect().bottom : 0) + 6;
    const end = Math.min(bounds.bottom, bottom) - 8;
    const box = field.getBoundingClientRect();
    // Do not scroll an already visible field, or take over a manual scroll.
    if (box.top < start) owner.scrollTop += box.top - start;
    else if (box.bottom > end && box.height <= end - start) owner.scrollTop += box.bottom - end;
  }
  function scheduleFit() {
    if (queued || (!owner && !document.activeElement?.matches('input, textarea'))) return;
    queued = true;
    requestAnimationFrame(fitEditor);
  }
  visual.addEventListener('resize', scheduleFit);
  visual.addEventListener('scroll', scheduleFit);
  document.addEventListener('focusin', scheduleFit);
  document.addEventListener('focusout', scheduleFit);
  document.addEventListener('close', scheduleFit, true);
}

function scrollRegion(el) {
  const full = el.closest('.expanded');
  const scroller = full || document.getElementById('viewport');
  const rect = scroller.getBoundingClientRect();
  const viewport = window.visualViewport;
  const offset = viewport?.offsetTop || 0;
  const tools = full?.querySelector('[data-expand]')?.closest('.section-title');
  const top = Math.max(rect.top, offset, tools?.getBoundingClientRect().bottom || 0);
  const bottom = Math.min(rect.bottom, offset + (viewport?.height || innerHeight));
  return {scroller, top, bottom};
}

// Focus immediately. If a form or chart changed size, preserve the previous
// on-screen position where possible and only scroll the relevant container.
export function focusInView(el, anchor) {
  if (!el?.isConnected || el.disabled) return;
  el.focus({preventScroll:true});
  const {scroller, top, bottom} = scrollRegion(el);
  const box = el.getBoundingClientRect();
  if (!box.height || bottom <= top) return;
  const safeTop = top + 6;
  const safeBottom = bottom - box.height - 8;
  const target = Math.max(safeTop, Math.min(safeBottom, anchor ?? box.top));
  if (Math.abs(box.top - target) > 1) scroller.scrollTop += box.top - target;
}

// Rebuilt screens may be scrolled well past their heading. Keep the original
// position and focus an exposed control without raising the software keyboard.
export function restoreFocus(root, preferred, fallback) {
  const viewport = document.getElementById('viewport');
  const view = viewport.getBoundingClientRect();
  function visible(el) {
    if (!el || el.disabled) return false;
    const box = el.getBoundingClientRect();
    const y = box.top + box.height / 2;
    return box.width && y >= view.top && y < view.bottom &&
      el.contains(document.elementFromPoint(box.left + box.width / 2, y));
  }
  const target = visible(preferred) ? preferred : visible(fallback) ? fallback :
    Array.from(root.querySelectorAll('button:enabled, summary')).find(visible);
  if (target) target.focus({preventScroll:true});
  else {
    root.tabIndex = -1;
    root.focus({preventScroll:true});
  }
}

export function reveal(el, direction = 0) {
  // Back may arrive before the editor has fully entered. Reuse its visible
  // edge on this surface only, never a transform from an unrelated screen.
  const interrupted = direction && allowed(el) && inFlight(el, 'navigation');
  const frame = interrupted && getComputedStyle(el);
  const start = frame && {opacity: frame.opacity, transform: frame.transform};
  stop('navigation');
  if (!allowed(el)) return;
  // Only nested destinations move. Large scroll surfaces and sticky headers stay put.
  // A deep fade washes out small blue-on-white actions. The moving dock
  // marker or tab already conveys direction, so keep the text readable.
  const light = document.documentElement.dataset.theme === 'light';
  const from = {opacity: light ? .96 : .82}, to = {opacity: 1};
  if (direction) {
    from.transform = 'translateX(' + Math.sign(direction) * 5 + 'px)';
    to.transform = 'translateX(0)';
  }
  play(el, 'navigation', [start || from, to], interrupted ? 115 : direction ? 175 : 145);
}

// Use the actual button geometry, including non-uniform timeline filters.
// No clone of the content or accessibility tree. The fill is purely decorative.
let movingTab;
export function selectTab(previous, selected) {
  if (!previous || !allowed(selected) || previous === selected) return;
  const strip = selected.parentElement;
  const source = movingTab?.fill.parentElement === strip ? movingTab.fill : previous;
  const from = source.getBoundingClientRect(), to = selected.getBoundingClientRect();
  const box = strip.getBoundingClientRect();
  const left = to.left - box.left - strip.clientLeft;
  const top = to.top - box.top - strip.clientTop;
  if (movingTab) {
    stop('tab-fill');
    movingTab.clear();
  }
  if (Math.abs(from.top - to.top) > 1 || !from.width || !to.width) return;
  const fill = document.createElement('i');
  fill.setAttribute('aria-hidden', 'true');
  fill.className = 'tab-fill';
  // An adjacent choice slides. On a longer jump, crossing another label
  // briefly makes that unrelated choice look selected. Stay inside the target.
  const adjacent = previous.nextElementSibling === selected || previous.previousElementSibling === selected;
  const skip = !adjacent && (from.right < to.left - 8 || from.left > to.right + 8);
  Object.assign(fill.style, {
    left: left + 'px',
    top: top + 'px',
    width: to.width + 'px',
    height: to.height + 'px'
  });
  selected.classList.add('moving-tab');
  strip.append(fill);
  const inset = Math.min(9, to.width * .13);
  const x = skip ? (from.left < to.left ? 0 : inset) : from.left - to.left;
  const width = skip ? to.width - inset : from.width;
  const start = 'translateX(' + x + 'px) scaleX(' + width / to.width + ')';
  const animation = play(fill, 'tab-fill', [
    {transform: start, opacity: skip ? .62 : 1},
    {transform: 'none', opacity: 1}
  ], skip ? 130 : 175);
  const clear = () => {
    if (movingTab?.fill !== fill) return;
    fill.remove();
    selected.classList.remove('moving-tab');
    movingTab = null;
  };
  movingTab = {fill, clear};
  if (animation) animation.finished.then(clear, clear);
  else clear();
}

// A fixed Undo action can cover the next keyboard stop even when it fits
// above the dock. Keep it on one edge until a real collision requires a move.
function clearFocusOverlap(toast, control) {
  if (!toast?.firstChild || !control?.matches(':focus-visible') ||
      control === document.body || toast.contains(control) || control.closest('dialog')) return;
  const focus = control.getBoundingClientRect();
  const box = toast.getBoundingClientRect();
  if (!focus.width || !box.width || focus.left > box.right || focus.right < box.left ||
      focus.top >= box.bottom + 5 || focus.bottom <= box.top - 5) return;
  toast.dataset.edge = box.top + box.height / 2 > innerHeight / 2 ? 'top' : 'bottom';
}
document.addEventListener('focusin', event => {
  // The button stays pinned while the list scrolls. Bring the serving and
  // energy figures into view too, especially at larger type sizes.
  const choice = event.target;
  if (choice.matches('[data-dish]:focus-visible')) requestAnimationFrame(() => {
    if (choice !== document.activeElement) return;
    const row = choice.closest('label').getBoundingClientRect();
    const {scroller, top, bottom} = scrollRegion(choice);
    const end = Math.min(bottom, choice.closest('.menu-choices').querySelector('.order-select').getBoundingClientRect().top);
    const box = row.height <= end - top - 8 ? row : choice.getBoundingClientRect();
    if (box.bottom > end - 4) scroller.scrollTop += box.bottom - end + 4;
    else if (box.top < top + 4) scroller.scrollTop += box.top - top - 4;
  });
  const toast = document.getElementById('toast');
  if (!toast?.firstChild) return;
  // The browser may scroll a newly focused target into view after focusin.
  requestAnimationFrame(() => {
    if (event.target === document.activeElement) clearFocusOverlap(toast, event.target);
  });
});

export function notify(toast, replacing) {
  // A new message can be a different width. Keep its own centering and
  // carry only the previous vertical offset through an interrupted entrance.
  const prior = allowed(toast) && inFlight(toast, 'notice') && getComputedStyle(toast);
  const offset = prior && prior.transform !== 'none' && typeof DOMMatrixReadOnly === 'function'
    ? new DOMMatrixReadOnly(prior.transform).m42 : replacing ? 0 : 5;
  const opacity = prior ? Math.max(.8, Number(prior.opacity)) : replacing ? .91 : .8;
  stop('notice');
  if (!replacing) delete toast.dataset.edge;
  clearFocusOverlap(toast, document.activeElement);
  const end = {opacity: 1, transform: 'translateX(-50%)'};
  const start = {opacity, transform: 'translate(-50%, ' + offset + 'px)'};
  play(toast, 'notice', [start, end], replacing ? 105 : 145);
}

export function retire(toast) {
  if (!toast.hasChildNodes()) return;
  // Allow a keyboard user to finish interacting with Undo before it expires.
  if (toast.contains(document.activeElement)) {
    const current = toast.firstChild;
    toast.addEventListener('focusout', () => queueMicrotask(() => {
      if (current === toast.firstChild) retire(toast);
    }), {once: true});
    return;
  }
  const animation = play(toast, 'notice', [
    {opacity: 1, transform: 'translateX(-50%)'},
    {opacity: 0, transform: 'translate(-50%, 3px)'}
  ], 105, leave);
  const first = toast.firstChild;
  if (!animation) return toast.replaceChildren();
  // Tab may reach Undo between expiration and the last exit frame.
  const hold = () => animation.cancel();
  toast.addEventListener('focusin', hold, {once:true});
  const clear = () => {
    toast.removeEventListener('focusin', hold);
    if (first !== toast.firstChild) return;
    if (toast.contains(document.activeElement)) retire(toast);
    else toast.replaceChildren();
  };
  animation.finished.then(clear, clear);
}

// Native modal focus and Escape handling stay in charge. Only a dismissal is
// deferred. Saving, undoing and following a link must never wait on motion.
let closing;
export function prepareSheet(sheet) {
  if (!closing) return;
  closing.cancel();
  closing = null;
  sheet.removeAttribute('data-closing');
}
export function dismiss(sheet) {
  if (!sheet.open || sheet.hasAttribute('data-closing')) return;
  if (!allowed(sheet)) return sheet.close();
  const desktop = matchMedia('(min-width: 601px)').matches;
  const {opacity, transform} = getComputedStyle(sheet);
  const exit = play(sheet, 'dismiss', [
    {opacity, transform},
    // Let the panel move first. The backdrop keeps the underlying text
    // diffused as the final frames fade away.
    {opacity: Math.min(.96, Number(opacity)), offset: .46},
    {opacity: 0, transform: desktop ? 'translateY(3px)' : 'translateY(9px)'}
  ], 110, leave);
  if (!exit) return sheet.close();
  closing = exit;
  sheet.setAttribute('data-closing', '');
  const close = () => {
    if (closing !== exit) return;
    closing = null;
    sheet.removeAttribute('data-closing');
    if (sheet.open) sheet.close();
  };
  exit.finished.then(close, close);
}

// Capture only the changed gauge on a log or undo. Never animate clocks, initial
// data, changes in goals, or a new day's baseline.
export function intakeChange(container, type, draw) {
  const selector = '.ring.' + type + ' circle:last-child';
  const previous = container.querySelector(selector);
  if (container.hidden || !allowed(previous)) return draw();
  const initial = previous.getAttribute('stroke-dasharray');
  const from = previous.getAnimations?.().length ? getComputedStyle(previous).strokeDasharray : initial;
  const other = type === 'pill' ? 'water' : 'pill';
  const alternate = '.ring.' + other + ' circle:last-child';
  const sibling = container.querySelector(alternate);
  const keep = sibling && inFlight(sibling, 'intake-' + other);
  draw();
  // A different log redraws Home. Keep the original moving arc and its
  // timeline if that gauge's destination has not changed.
  if (keep) {
    const replacement = container.querySelector(alternate);
    if (replacement?.getAttribute('stroke-dasharray') === sibling.getAttribute('stroke-dasharray'))
      replacement.replaceWith(sibling);
  }
  const next = container.querySelector(selector);
  const value = next?.getAttribute('stroke-dasharray');
  if (!value || value === initial) return;
  stop('intake-' + type);
  play(next, 'intake-' + type, [
    {strokeDasharray: from, stroke: 'currentColor'},
    {strokeDasharray: value, stroke: 'currentColor'}
  ], 185);
}

export function refreshPlot(root) {
  if (!allowed(root)) return;
  stop('plot');
  const plots = root.querySelectorAll('svg.chart, svg.h-svg');
  // Leave offscreen charts and all cursor/slider updates alone.
  const {top, bottom} = scrollRegion(root);
  for (const plot of plots) {
    const box = plot.getBoundingClientRect();
    if (box.top >= bottom) break;
    if (box.bottom <= top || !box.width || !box.height) continue;
    // Axes, the cursor, and the numerical readouts stay at full contrast.
    const series = plot.querySelector('[data-plot]');
    if (series?.childElementCount) play(series, 'plot', [{opacity: .64}, {opacity: 1}], 135);
  }
}
