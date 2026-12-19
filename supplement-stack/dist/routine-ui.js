import { setTiming } from './meals.js?v=7c';
import { time } from './data.js?v=7c';
import { isoTime, parseTime } from './hydration-ui.js?v=7c';

import { nightEnd } from './adaptive.js?v=7c';

const timing = (key, label, value) =>
  `<label class="field">${label}<input type="time" name="${key}" required value="${isoTime(value)}"></label>`;
const select = (name, label, choices, current) =>
  `<label class="field">${label}<select name="${name}">${Object.entries(choices)
    .map(
      ([value, title]) =>
        `<option value="${value}" ${current === value ? 'selected' : ''}>${title}</option>`,
    )
    .join('')}</select></label>`;
export const volume = (key, label, value, max = 5000, min = 0) =>
  `<label class="field">${label}<input type="number" inputmode="${min < 0 ? 'text' : 'decimal'}" min="${min}" max="${max}" required name="${key}" value="${value}"></label>`;

export function routineEditor(modal, s, d, p, record, now, undo) {
  const r = p.routine;
  const current = { ...s.h, ...d.activityToday, ...d.routine };
  const mode = r.gym ? r.activity : d.weekday === 0 ? 'sunday' : 'weekday';
  const gym = record.training;
  modal(
    'Today’s routine',
    `
 <form id="activity-form">
 <label class="option"><input type="checkbox" name="adaptive" ${r.adaptive ? 'checked' : ''}>Adapt today’s suggestions</label>
 <div class="fields">
 ${timing('wake', 'Wake up', r.wake)}${timing('bed', 'Bedtime', r.bed)}
 ${timing('breakfast', 'Breakfast', current.breakfast)}${timing('lunch','Lunch',current.lunch ?? s.nutrition?.times?.lunch ?? 750)}
 ${p.mealRows.filter(m=>/^extra[0-9a-z]+$/.test(m.id)).map((m,i)=>timing(m.id,'Extra meal '+(i+1),current[m.id]??s.nutrition?.times?.[m.id]??m.at)).join('')}
 ${timing('kiwiTime', 'Kiwi / snack', current.kiwiTime)}
 ${timing('dinner', 'Dinner', current.dinner ?? r.dinnerGym)}${timing('evening', 'Evening stack', r.evening)}
 </div>
 <label class="option"><input type="checkbox" name="mode" value="${mode}" ${r.gym ? 'checked' : ''}>Gym today</label>
 <div id="gym-fields"><div class="fields">${timing('start', 'Gym start', r.start)}${volume('duration', 'Minutes', r.duration, 360, 15)}</div>
 <p class="caption" id="gym-note"></p>
 <details><summary>Training conditions</summary><div class="fields">
 ${select('intensity', 'Effort', { light: 'Light', normal: 'Usual', hard: 'Hard' }, r.intensity || 'normal')}
 ${select('sweat', 'Sweating', { normal: 'Usual', heavy: 'Heavy' }, r.sweat || 'normal')}
 ${select('heat', 'Weather', { cool: 'Cool', moderate: 'Moderate', hot: 'Hot / humid' }, r.heat)}
 ${volume('extra', 'Water ± ml', r.extra, 600, -600)}
 </div><p class="caption">Adjust the session example based on your own losses and thirst.</p></details></div>
 <p class="caption" id="routine-note"></p>
 <label class="option"><input type="checkbox" name="bathroom" ${r.bathroom ? 'checked' : ''}>Bathroom reminder on Home</label>
 <p role="alert" class="warning" id="routine-error"></p>
 <button class="primary">Apply to today only</button>
 <details><summary>Defaults &amp; adjustments</summary>
 <p class="caption">Use today’s changes on future days. A saved gym switch overrides weekday defaults.</p>
 <button class="text" name="defaults">Save as my new default</button>
 <button class="text" name="resetDay" formnovalidate>Restore today’s defaults</button>
 <p class="caption">Keeps logs, skips and locked times.</p>
 ${undo ? '<button class="text" type="button" data-action="undo-plan">Undo last adjustment</button>' : ''}</details>
 </form>
 ${
   r.gym || gym
     ? `<form id="training-form" data-mode="${mode}"><h3>Training log</h3>
 <div class="fields">${timing('begin', 'Actual start', gym?.start ?? Math.max(0, Math.min(now - 1, r.start)))}${timing('end', 'Actual finish', gym?.end ?? now)}</div>
 <button class="text">${gym ? 'Update session' : 'Mark completed'}</button>
 ${gym ? '<button name="remove" class="text" formnovalidate>Delete log</button>' : '<button name="cancel" class="text" formnovalidate>Cancel session</button>'}
 <p class="warning" role="alert"></p></form>`
     : ''
 }`,
  );
  const form = document.getElementById('activity-form'),
    f = form.elements;
  const edited = new Set();
  form.edited = edited;
  function preview() {
    const exercise = f.mode.checked;
    const bed = nightEnd(parseTime(f.bed.value), parseTime(f.wake.value));
    const end = parseTime(f.start.value) + Number(f.duration.value);
    document.getElementById('gym-fields').hidden = !exercise;
    document.getElementById('gym-note').textContent =
      'Ends ' +
      time(end) +
      (end >= 1440 ? ' tomorrow' : '') +
      (end >= bed - 120 ? ' · Allow for recovery even near bedtime.' : '');
    if (!edited.has('evening') && current.evening == null && f.adaptive.checked)
      f.evening.value = isoTime((r.evening + bed - r.bed + 1440) % 1440);
    if (!edited.has('dinner') && current.dinner == null) {
      const usual = exercise ? s.h.dinnerGym : s.h.dinnerRest;
      f.dinner.value = isoTime(
        exercise &&
          !s.h.fixedDinner &&
          usual >= parseTime(f.start.value) - 60 &&
          usual < end + 20 &&
          f.adaptive.checked
          ? end + 40
          : usual,
      );
    }
    document.getElementById('routine-note').textContent =
      'Taper starts at ' +
      time(bed - 120) +
      (bed >= 1440 ? ' · Sleep after midnight' : '') +
      '. Logged times stay in your history.';
  }
  form.oninput = form.onchange = (e) => {
    edited.add(e.target.name);
    if (e.target === f.mode && !edited.has('start'))
      f.start.value = isoTime(f.mode.value === 'sunday' ? current.sundayStart : current.weekdayStart);
    if (form.checkValidity()) preview();
  };
  preview();
}

export function saveRoutine(form, action, s, d, record, now) {
  const f = form.elements;
  const fail = (text) => {
    form.querySelector('.warning').textContent = text;
    return false;
  };
  if (form.id === 'training-form') {
    if (action === 'cancel') {
      d.routine = { ...d.routine, activity: 'rest' };
    } else if (action === 'remove') delete record.training;
    else {
      const begin = parseTime(f.begin.value),
        start = now >= 1440 && begin <= now - 1440 ? begin + 1440 : begin,
        end = nightEnd(parseTime(f.end.value), start);
      if (end <= start || end > now || end - start > 720)
        return fail('Check the start and finish. Use a completed session.');
      record.training = {
        start,
        end,
        activity: form.dataset.mode,
        offset: new Date().getTimezoneOffset(),
      };
    }
    return true;
  }
  if (action === 'resetDay') {
    for (const k of ['activityToday', 'routine', 'paused']) delete d[k];
    for (const map of [d.moves, d.waterMoves])
      if (map) for (const [k, v] of Object.entries(map)) if (!v.locked && !v.skipped) delete map[k];
    return true;
  }
  const wake = parseTime(f.wake.value),
    bed = nightEnd(parseTime(f.bed.value), wake);
  if (bed - wake < 120 || bed - wake > 1320)
    return fail('Check wake and bedtime. Use a waking window of 2 to 22 hours.');
  const change = {};
  const activity = f.mode.checked ? f.mode.value : 'rest';
  for (const key of form.edited) {
    const el = f[key];
    if (key === 'adaptive') continue;
    const name =
      key === 'start'
        ? activity === 'sunday'
          ? 'sundayStart'
          : 'weekdayStart'
        : key === 'mode'
          ? 'activity'
          : key;
    change[name] =
      key === 'mode'
        ? activity
        : el.type === 'time'
          ? parseTime(el.value)
          : el.type === 'number'
            ? Number(el.value)
            : el.type === 'checkbox'
              ? el.checked
              : el.value;
  }
  if (record.training && change.activity && !['sunday', 'weekday'].includes(activity))
    return fail('Delete the completed session first to cancel it.');
  if (f.mode.checked && form.edited.has('start') && action !== 'defaults') change.activity = activity;
  const daily = { ...d.activityToday, ...d.routine };
  if (action === 'defaults') {
    Object.assign(change, { ...daily, ...change });
    const trial = { ...s.h, ...change };
    const hours = nightEnd(trial.bed, trial.wake) - trial.wake;
    if (hours < 120 || hours > 1320) return fail('Update both wake and bedtime to set a valid default.');
    if (change.bed != null && change.evening == null)
      change.evening =
        (nightEnd(trial.bed, trial.wake) - nightEnd(s.h.bed, s.h.wake) + s.prefs.times.evening + 1440) %
        1440;
    for (const [k, v] of Object.entries(change)) {
      delete daily[k];
      if (/^(lunch|extra[0-9a-z]+)$/.test(k)) setTiming(s,d,k,v,true);
      else if (k === 'breakfast') {
        s.h.breakfast = v;
        s.prefs.times.breakfast = v;
        s.prefs.fixedBreakfast = false;
      } else if (k === 'evening') s.prefs.times.evening = v;
      else if (k === 'dinner') {
        s.h[['sunday', 'weekday'].includes(activity) ? 'dinnerGym' : 'dinnerRest'] = v;
        if (['sunday', 'weekday'].includes(activity)) s.h.fixedDinner = true;
      } else s.h[k] = v;
    }
  } else Object.assign(daily, change);
  d.routine = daily;
  delete d.activityToday;
  d.paused = !f.adaptive.checked;
  return true;
}

export function moveForm(id, at, entry, ml) {
  const water = ml != null;
  return `<form id="move-form" data-id="${id}" data-kind="${water ? 'waterMoves' : 'moves'}">
 <div class="fields">${timing('when', water ? 'Suggested time' : 'Planned time', at)}${water ? volume('ml', 'Water (ml)', ml, 5000, 1) : ''}</div>
 <label class="option"><input type="checkbox" name="fixed" ${entry?.locked ? 'checked' : ''}>Lock this time</label>
 <button class="text">Save suggestion</button>
 ${water ? `<button name="skip" class="text">${entry?.skipped ? 'Unskip' : 'Skip'}</button>` : ''}
 ${entry ? '<button class="text" name="clear" formnovalidate>Use automatic timing</button>' : ''}</form>`;
}
