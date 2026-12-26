import { setTiming } from './meals.js?v=21n';
import { time } from './data.js?v=7e';
import { isoTime, parseTime } from './hydration-ui.js?v=21n';

import { nightEnd } from './adaptive.js?v=21n';
import { routineDefaults, cleanTrip, sweatSummary } from './hydration-plan.js?v=18';

const measures={beforeKg:'Before (kg)',afterKg:'After (kg)',fluidMl:'Drinks (ml)',urineMl:'Urine (ml)'};
function trainingValues(f) {
  const values=Object.fromEntries(Object.keys(measures).map(k=>[k,f[k]?.value?Number(f[k].value):null]));
  return Object.values(values).some(v=>v!==null)?values:null;
}
function sweatFields(values) {
  return `<details id="sweat-fields"><summary>Estimate sweat loss</summary>
    <p class="caption">Optional · Use the same scale and dry clothing. Enter all four values, including zero for none. Log drinks separately.</p>
    <div class="fields">${Object.entries(measures).map(([k,label])=>`<label class="field">${label}
      <input type="number" inputmode="decimal" name="${k}" value="${values?.[k]??''}" ${k.endsWith('Kg')?'min="20" max="300" step="0.01"':'min="0" max="10000" step="1"'}></label>`).join('')}</div>
    <p class="caption">One session only. Food, wet clothes and scale error affect the estimate. Avoid trying to replace every ml.</p></details>
    <p class="caption" id="sweat-preview" aria-live="polite"></p>`;
}

const timing = (key, label, value) =>
  `<label class="field">${label}<input type="time" name="${key}" required value="${value==null?'':isoTime(value)}" ></label>`;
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
  const base = routineDefaults(s,d.vacation);
  const current = { ...routineDefaults(s,d.vacation,d.routine), ...d.activityToday, ...d.routine };
  const mode = r.gym ? r.activity : d.weekday === 0 ? 'sunday' : 'weekday';
  const gym = p.record?.training ?? record.training;
  modal(
    d.vacation ? 'Today on vacation' : 'Today’s routine',
    `
 <form id="activity-form">
 <label class="option"><input type="checkbox" name="adaptive" ${r.adaptive ? 'checked' : ''}>Adapt today’s suggestions</label>
 <div class="fields">
 ${timing('wake', 'Wake up', r.wake)}${timing('bed', 'Bedtime', r.bed)}
 ${timing('breakfast', 'Breakfast', current.breakfast)}${timing('lunch','Lunch',current.lunch ?? s.nutrition?.times?.lunch ?? 750)}
 ${p.mealRows.filter(m=>/^extra[0-9a-z]+$/.test(m.id)).map((m,i)=>timing(m.id,'Extra meal '+(i+1),current[m.id]??s.nutrition?.times?.[m.id]??m.at)).join('')}
 ${timing('kiwiTime', 'Afternoon snack', current.kiwiTime)}
 ${timing('dinner', 'Dinner', current.dinner ?? r.dinnerGym)}${timing('evening', 'Evening stack', r.evening)}
 <p class="caption" id="routine-note" aria-live="polite"></p>
 </div>
 ${select('heat', 'Weather', { cool: 'Cool', moderate: 'Moderate', hot: 'Hot / humid' }, r.heat)}
 <label class="option"><input type="checkbox" name="mode" value="${mode}" ${r.gym ? 'checked' : ''}>Gym today</label>
 <div id="gym-fields"><div class="fields">${timing('start', 'Gym start', r.start)}${volume('duration', 'Duration (min)', r.duration, 360, 15)}</div>
 <p class="caption" id="gym-note"></p>
 <details><summary>Training conditions</summary><div class="fields">
 ${select('intensity', 'Effort', { light: 'Light', normal: 'Usual', hard: 'Hard' }, r.intensity || 'normal')}
 ${select('sweat', 'Sweating', { normal: 'Usual', heavy: 'Heavy' }, r.sweat || 'normal')}
 ${volume('extra', 'Water change (ml)', r.extra, 600, -600)}
 </div></details></div>

 <label class="option"><input type="checkbox" name="bathroom" ${r.bathroom ? 'checked' : ''}>Bathroom reminder on Home</label>
 <p role="alert" class="warning" id="routine-error"></p>
 <button class="primary">Apply today</button>
 <details><summary>Defaults &amp; adjustments</summary>
 <p class="caption">${d.vacation?'Vacation times stay separate from your regular week.':'Gym changes override the weekly schedule.'}</p>
 <button class="text" name="defaults">${d.vacation?'Save vacation defaults':'Save for future days'}</button>
 ${d.vacation&&Object.keys(s.options?.trip||{}).length?'<button class="text" name="resetVacation" formnovalidate>Restore vacation defaults</button>':''}
 <button class="text" name="resetDay" formnovalidate>Reset today</button>
 <p class="caption">Reset keeps logs, skips and locked times.</p>
 ${undo ? '<button class="text" type="button" data-action="undo-plan">Undo last adjustment</button>' : ''}</details>
 </form>
 ${
   r.gym || gym
     ? `<form id="training-form" data-mode="${mode}"><h3>Training log</h3>
 <div class="fields">${timing('begin', 'Actual start', gym?.start ?? (r.start < now ? r.start : null))}${timing('end', 'Actual finish', gym?.end ?? now)}</div>
 ${sweatFields(gym?.measurements)}
 <button class="text">${gym ? 'Update session' : 'Mark completed'}</button>
 ${gym ? '<button name="remove" class="text" formnovalidate>Delete session log</button>' : '<button name="cancel" class="text" formnovalidate>Cancel today’s session</button>'}
 <p class="warning" role="alert"></p></form>`
     : ''
 }`,
  );
  const form = document.getElementById('activity-form'),
    f = form.elements;
  const edited = new Set();
  const training=document.getElementById('training-form');
  if(training){
    const tf=training.elements;
    training.initialTimes=[tf.begin.value,tf.end.value];
    training.addEventListener('invalid',e=>{
      const panel=e.target.closest('details');
      if(panel)panel.open=true;
    },true);
    training.oninput=()=>{
      const values=trainingValues(tf);
      const start=tf.begin.value?parseTime(tf.begin.value):NaN;
      const end=tf.end.value?nightEnd(parseTime(tf.end.value),start):NaN;
      const result=sweatSummary(values,end-start);
      document.getElementById('sweat-preview').textContent=result?.summary ??
        (values?'Enter both times and all four measurements.':'');
      training.querySelector('.warning').textContent='';
    };
    training.oninput();
  }
  form.edited = edited;
  function preview() {
    const exercise = f.mode.checked;
    const bed = nightEnd(parseTime(f.bed.value), parseTime(f.wake.value));
    if(d.vacation && f.wake.value && !edited.has('breakfast') && d.routine?.breakfast==null && s.options?.trip?.breakfast==null)
      f.breakfast.value=isoTime(Math.min(1380,parseTime(f.wake.value)+30));
    const rawStart=parseTime(f.start.value);
    const start=bed>=1440&&rawStart<=bed-1440?rawStart+1440:rawStart;
    const end = f.start.value ? start + Number(f.duration.value) : 0;
    const gymFields=document.getElementById('gym-fields');
    gymFields.hidden = !exercise;
    for (const el of gymFields.querySelectorAll('input,select')) el.disabled=!exercise;
    const training=document.getElementById('training-form');
    if(training) training.hidden=!exercise&&!gym;
    if(!form.checkValidity()){
      document.getElementById('gym-note').textContent='';
      document.getElementById('routine-note').textContent='';
      return;
    }
    document.getElementById('gym-note').textContent =
      'Ends ' +
      time(end) +
      (end >= 1440 ? ' tomorrow' : '') +
      (end >= bed - 120 ? ' · Near bedtime' : '');
    if (!edited.has('evening') && d.routine?.evening == null && f.adaptive.checked)
      f.evening.value = isoTime((r.evening + bed - r.bed + 1440) % 1440);
    if (!edited.has('dinner') && current.dinner == null) {
      const usual = exercise ? base.dinnerGym : base.dinnerRest;
      f.dinner.value = isoTime(
        exercise &&
          !base.fixedDinner &&
          usual >= start - 60 &&
          usual < end + 20 &&
          f.adaptive.checked
          ? end + 40
          : usual,
      );
    }
    document.getElementById('routine-note').textContent =
      'Taper · ' +
      time(bed - 120) +
      (bed >= 1440 ? ' · Next-day bedtime' : '');
  }
  form.oninput = form.onchange = (e) => {
    edited.add(e.target.name);
    if (e.target === f.mode && !edited.has('start'))
      f.start.value = isoTime(f.mode.value === 'sunday' ? current.sundayStart : current.weekdayStart);
    form.querySelector('.warning').textContent='';
    preview();
  };
  preview();
}

export function saveRoutine(form, action, s, d, record, now) {
  const f = form.elements;
  const fail = (text) => {
    const alert=form.querySelector('.warning');
    alert.textContent = text;
    alert.scrollIntoView({block:'nearest'});
    return false;
  };
  if (form.id === 'training-form') {
    if (action === 'cancel') {
      d.routine = { ...d.routine, activity: 'rest' };
    } else if (action === 'remove') delete record.training;
    else {
      const prior = record.training;
      const sameTimes = prior && form.initialTimes?.[0]===f.begin.value && form.initialTimes?.[1]===f.end.value;
      const begin = parseTime(f.begin.value),
        start = sameTimes ? prior.start : now >= 1440 && begin <= now - 1440 ? begin + 1440 : begin,
        end = sameTimes ? prior.end : nightEnd(parseTime(f.end.value), start);
      if (!Number.isFinite(end-start) || end <= start || (!sameTimes && end > now) || end - start > 720)
        return fail('Check the start and finish. Use a completed session.');
      const measurements=trainingValues(f);
      if(measurements&&!sweatSummary(measurements,end-start)){
        const panel=form.querySelector('#sweat-fields');
        if(panel) panel.open=true;
        return fail('Complete all four measurements or clear them to skip this estimate.');
      }
      record.training = {
        start,
        end,
        activity: form.dataset.mode,
        offset: sameTimes ? prior.offset : new Date().getTimezoneOffset(),
        ...(measurements?{measurements}:{}),
      };
    }
    return true;
  }
  if(action==='resetVacation' && d.vacation){
    delete s.options.trip;
    delete d.activityToday;
    delete d.routine;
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
  if (wake>1020 || !Number.isInteger(wake) || !Number.isInteger(bed)) return fail('Use a wake time by 5 pm and set a bedtime.');
  if (bed - wake < 120 || bed - wake > 1320)
    return fail('Check wake and bedtime. Use a waking window of 2 to 22 hours.');
  const change = {};
  const activity = f.mode.checked ? f.mode.value : 'rest';
  for (const key of form.edited) {
    const el = f[key];
    if (key === 'adaptive' || el.disabled) continue;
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
    const base=routineDefaults(s,d.vacation);
    const trial = { ...base, ...change };
    const hours = nightEnd(trial.bed, trial.wake) - trial.wake;
    if (hours < 120 || hours > 1320) return fail('Update both wake and bedtime to set a valid default.');
    if (change.bed != null && change.evening == null)
      change.evening =
        (nightEnd(trial.bed, trial.wake) - nightEnd(base.bed, base.wake) + base.evening + 1440) %
        1440;
    if(d.vacation){
      const trip=s.options.trip??={};
      if(change.dinner!=null){
        const gym=['sunday','weekday'].includes(activity);
        change[gym?'dinnerGym':'dinnerRest']=change.dinner;
        if(gym) change.fixedDinner=true;
      }
      Object.assign(trip,cleanTrip(change));
      if(change.breakfast!=null) delete trip.breakfastDose;
      delete d.activityToday;
      delete d.routine;
      d.paused=!f.adaptive.checked;
      return true;
    }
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
 <button class="text">Save timing</button>
 ${water ? `<button name="skip" class="text">${entry?.skipped ? 'Unskip' : 'Skip'}</button>` : ''}
 ${entry ? '<button class="text" name="clear" formnovalidate>Use automatic timing</button>' : ''}</form>`;
}
