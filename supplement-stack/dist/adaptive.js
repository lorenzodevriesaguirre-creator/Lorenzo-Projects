import { mealSchedule } from './meals.js?v=7a';
import { plan, planId, entries, TIMES, dayKey, clock, time } from './data.js?v=7a';
import { buildHydration, defaults, foodTotal, waterTotal } from './hydration-plan.js?v=7a';
import { exposure } from './model.js?v=7a';

export const nightEnd = (bed, wake) => (bed < wake ? bed + 1440 : bed);
const gymMode = (a) => a === 'weekday' || a === 'sunday';
const byTime = (a, b) => a.at - b.at;
// Preserve the logged wall time. Project it onto today's local clock after travel.
export function localMinute(at, offset) {
  if (!Number.isFinite(offset) || at == null) return at;
  return Math.min(2879, Math.max(0, at + offset - new Date().getTimezoneOffset()));
}
export function localRecord(record) {
  const project = (v) => ({ ...v, at: localMinute(v.at, v.offset) });
  const training = record.training;
  return {
    ...record,
    water: (record.water || []).map(project),
    other: (record.other || []).map(project),
    meals: Object.fromEntries(Object.entries(record.meals).map(([k, m]) => [k, project(m)])),
    training: training && {
      ...training,
      start: localMinute(training.start, training.offset),
      end: localMinute(training.end, training.offset),
    },
  };
}
export const loggedMinute = (d, id) => localMinute(d.actual?.[id], d.offsets?.[id]) ?? d.assumed?.[id];
const asMl = (n) => Math.max(0, Math.round(n / 5) * 5);

// Keep an overnight session attached to the day that started it.
export function localDay(s, date) {
  const yesterday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1, 12);
  const prior = s.days[dayKey(yesterday)];
  const minute = clock(date);
  const until = prior?.endOfDay ?? nightEnd(s.h.bed, s.h.wake);
  const overnight = minute + 1440 <= until && minute < (s.days[dayKey(date)]?.routine?.wake ?? s.h.wake);
  return { date: overnight ? yesterday : date, minute: minute + (overnight ? 1440 : 0) };
}

export function routine(s, d, record) {
  const changes = d.routine || {};
  const h = { ...s.h, ...d.activityToday, ...changes };
  const adaptive = !d.paused;
  const mode = record.training
    ? record.training.activity === 'sunday'
      ? 'sunday'
      : 'weekday'
    : h.activity === 'auto'
      ? defaults[planId(d)]
      : h.activity;
  const start = record.training?.start ?? (mode === 'sunday' ? h.sundayStart : h.weekdayStart);
  if (record.training) {
    h.duration = record.training.end - start;
    h[mode === 'sunday' ? 'sundayStart' : 'weekdayStart'] = start;
  }
  const bed = nightEnd(h.bed, h.wake);
  const baseBed = nightEnd(s.h.bed, s.h.wake);
  const reasons = [];
  if (h.weight < 55 || h.weight > 60)
    reasons.push(
      'Weight is outside your usual 55–60 kg range. Review your starting examples. Volumes are not scaled by weight.',
    );
  const gym = gymMode(mode);
  const finish = start + h.duration;
  let dinner = changes.dinner ?? (gym ? h.dinnerGym : h.dinnerRest);
  if (bed >= 1440 && dinner <= bed - 1440) dinner += 1440;
  if (
    adaptive &&
    gym &&
    changes.dinner == null &&
    !h.fixedDinner &&
    finish !== 1020 &&
    (mode !== 'sunday' || finish !== 900) &&
    dinner >= start - 60 &&
    dinner < finish + 20
  ) {
    dinner = finish + 40;
    reasons.push('Dinner follows training. Edit the time to keep your own choice.');
  }
  const meal = (key, t) => (adaptive ? (record.meals[key]?.at ?? Math.max(t, h.wake)) : t);
  const breakfast = meal('breakfast', h.breakfast);
  if (breakfast !== s.h.breakfast || changes.breakfast != null)
    reasons.push('Breakfast timing updates meal water and pending breakfast supplements.');
  const evening =
    changes.evening ??
    (adaptive ? bed - (baseBed - nightEnd(s.prefs.times.evening, s.h.wake)) : s.prefs.times.evening);
  const dinnerAt = meal('dinner', dinner);
  if (dinnerAt !== (gym ? s.h.dinnerGym : s.h.dinnerRest))
    reasons.push('Dinner moisture follows the new meal time.');
  if (bed !== baseBed)
    reasons.push(
      'Taper starts at ' + time(bed - 120) + '. Evening doses follow bedtime unless set separately.',
    );
  if (h.wake !== s.h.wake)
    reasons.push('Morning suggestions start at wake-up. Earlier focus doses need review.');
  if (gym) reasons.push('Training water follows the session. Recovery still matters during the taper.');
  const breakfastDose =
    adaptive &&
    (changes.breakfast != null ||
      record.meals.breakfast ||
      (breakfast !== 355 && !s.prefs.fixedBreakfast) ||
      h.wake > s.prefs.times.breakfast)
      ? breakfast
      : s.prefs.times.breakfast;
  return {
    ...h,
    activity: mode,
    bed,
    breakfast,
    kiwiTime: meal('kiwi', h.kiwiTime),
    dinnerGym: dinnerAt,
    dinnerRest: dinnerAt,
    evening: Math.min(2879, Math.max(0, bed >= 1440 && evening < h.wake ? evening + 1440 : evening)),
    breakfastDose,
    start,
    finish,
    gym,
    reasons,
    adaptive,
  };
}

export function applyDay(s, d, record) {
  d.vacation = s.options?.vacation === true;
  const r = routine(s, d, localRecord(record));
  d.bed = r.bed;
  d.wake = r.wake;
  d.endOfDay = Math.max(r.bed, r.gym ? r.finish + 30 : 0);
  d.times = { ...s.prefs.times, breakfast: r.breakfastDose, evening: r.evening };
  d.early = s.prefs.early;
  d.evening = s.prefs.evening;
  d.half = s.prefs.half;

  return r;
}

export function doseSchedule(d) {
  const result = [];
  const slots = d.moves || {};
  const actual = Object.fromEntries(Object.keys(d.actual || {}).map((id) => [id, loggedMinute(d, id)]));
  const logged = d.checks || {};
  const base = plan(planId(d), d);
  const caffeine = entries(base).filter((x) => x.supplement === 'caffeine');
  const otherCaf = ['caff-am', 'caff-noon'].filter((id) => logged[id]);
  const at = (id, initial) => slots[id]?.at ?? initial;
  const first = actual['caff-am'] ?? at('caff-am', d.times?.morning ?? 450);
  for (const group of base) {
    for (const x of group.doses) {
      const key = x.id === 'k2' ? 'd3' : x.id;
      const manual = slots[key];
      let t = at(key, x.minute);
      if (key === 'thea-day' && !manual && caffeine.length && !d.paused) {
        const paired = caffeine[0];
        t = at(paired.id, paired.minute);
      }
      const review = [];
      const focus = x.carry;
      if (t < (d.wake ?? 0) || t >= (d.bed ?? 1290)) review.push('Outside waking hours.');
      if (group.title === 'Breakfast' && d.mealSkip?.breakfast)
        review.push('Breakfast skipped. Review meal timing.');
      if (focus && t < d.times?.breakfast)
        review.push('Before your updated breakfast. Review the original time.');
      if (focus && t > TIMES.midday) review.push('Later than the usual focus window.');
      if (focus && t >= d.bed - 360) review.push('Close to bedtime. Review before taking.');
      if (x.supplement === 'caffeine') {
        if (otherCaf.length >= caffeine.length) review.push('Scenario caffeine already logged.');
        if (
          key === 'caff-noon' &&
          (logged['caff-am'] || (caffeine.length === 2 && !d.skip?.['caff-am'])) &&
          t - first < 240
        )
          review.push('Less than your usual four hours after morning caffeine.');
        if (key === 'caff-am' && logged['caff-noon']) review.push('Midday caffeine already logged.');
        if (
          otherCaf.reduce((n, id) => n + (d.amounts?.[id] ?? 100), 0) + x.amount >
          100 * caffeine.length
        )
          review.push('Would exceed today’s scenario amount.');
        const test = [
          ...otherCaf.map((id) => ({
            supplement: 'caffeine',
            minute: actual[id] ?? d.times.morning,
            amount: d.amounts?.[id] ?? 100,
          })),
          { ...x, minute: t },
        ];
        const residual = exposure(test, 'caffeine', d.bed, d.half);
        if (residual >= 50)
          review.push(
            'Model estimates ~' +
              Math.round(residual) +
              ' mg at bedtime with this dose. Review sleep timing.',
          );
      }
      if (
        x.id === 'thea-night' &&
        logged['thea-day'] &&
        (actual['thea-day'] >= t - 60 || !caffeine.length || d.amounts?.['thea-day'] > 200)
      )
        review.push('Check prior theanine timing and amount before the evening entry.');
      if (x.id === 'thea-day' && logged['thea-night']) review.push('Evening theanine already logged.');
      const item = {
        ...x,
        minute: t,
        manual: !!manual,
        locked: !!manual?.locked,
        review: logged[x.id] || d.skip?.[x.id] ? '' : review.join(' '),
      };
      let target = result.find((e) => e.minute === t && e.title === group.title);
      if (!target) {
        target = { minute: t, title: group.title, doses: [] };
        result.push(target);
      }
      target.doses.push(item);
    }
  }
  return result.sort((a, b) => a.minute - b.minute);
}

// Practical distribution heuristics, not estimates of absorption, sweat or retained water.
export function adaptWater(s, d, record, now, markers) {
  record = localRecord(record);
  const r = routine(s, d, record);
  const p = buildHydration(planId(d), r, markers);

  p.record = record;
  p.now = now;
  p.routine = r;
  p.reasons = r.reasons;
  if (p.gym && !record.training && p.gym.end >= r.bed)
    p.reasons.push('Training extends past bedtime. Check your sleep time and allow recovery fluids.');
  p.mealRows = mealSchedule(p.meals,s,d,r,record);
  p.meals = p.mealRows.filter((m) => !m.skipped && (m.logged || m.at >= now));
  p.markers = markers.map((e) => ({
    at: e.minute,
    doses: e.doses,
    name: e.doses.map((x) => x.name).join(', '),
    caffeine: e.doses.some((x) => x.supplement === 'caffeine'),
    logged: e.doses.every((x) => x.logged),
  }));
  p.recorded = waterTotal(record.water);
  p.other = waterTotal(record.other);
  p.target = waterTotal(p.water);
  const moves = d.waterMoves || {};
  const rows = p.water.map((x) => ({ ...x }));
  const evening = rows.find((x) => x.slot === 'evening');
  const eveningDoses = markers
    .flatMap((x) => x.doses)
    .filter((x) => !x.logged && ['mg', 'thea-night'].includes(x.id));
  if (evening && eveningDoses.length && r.adaptive)
    evening.at = Math.min(...eveningDoses.map((x) => x.minute));
  if (r.adaptive)
    for (const w of rows) {
      if (w.slot === 'dinner') w.at = r.dinnerGym;
      if (w.slot === 'breakfast') w.at = r.breakfast;
      if (w.slot === 'kiwi') w.at = r.kiwiTime;
    }

  if (r.adaptive && p.gym) {
    const { start, end } = p.gym;
    const completed = record.training;
    const training = rows.filter((w) => w.kind === 'exercise');
    const light = r.intensity === 'light' && r.heat !== 'hot' && r.sweat !== 'heavy';
    const high = r.sweat === 'heavy' || r.heat === 'hot' || r.intensity === 'hard';
    const pace = light ? 0.75 : 1;
    for (const w of training) {
      w.ml = asMl(w.ml * Math.min(1.5, r.duration / 120) * pace);
      if (completed) w.cancelled = true;
    }
    if (high)
      p.reasons.push(
        'Heat or high effort: check thirst and sweat loss during training. Adjust training water if needed.',
      );
    if (light) p.reasons.push('Lighter training reduces the example amount.');
    if (r.activity === 'weekday') {
      const pre = rows.find((x) => x.slot === 'kiwi');
      if (Math.abs(pre.at - (start - 45)) > 90) {
        pre.ml = 125;
        rows.push({
          slot: 'pretraining',
          at: Math.max(r.wake, start - 45),
          ml: 125,
          name: 'Before training',
          kind: 'routine',
        });
      } else Object.assign(pre, { at: Math.max(r.wake, start - 45), name: 'Before training' });
      const post = rows.find((x) => x.slot === '1110');
      Object.assign(post, { name: 'After training', kind: 'recovery' });
    }
    const post = rows.find((w) => w.kind === 'recovery');
    if (post) post.at = r.activity === 'weekday' && end === 1020 ? 1110 : end + 15;
    p.target = waterTotal(rows);
  }
  if (p.gym && record.training) Object.assign(p.gym, record.training, { logged: true });
  // A time lock survives even when its template disappears.
  for (const [slot, move] of Object.entries(moves)) {
    if (move.locked && /^[a-z0-9-]+$/.test(slot) && !rows.some((w) => w.slot === slot)) {
      rows.push({
        slot,
        kind: 'routine',
        name: 'Locked water',
        warning: 'Original activity changed. Review this lock.',
      });
    }
  }
  const seen = new Set();
  for (const w of rows) {
    const override = moves[w.slot];
    if (override) {
      if (w.to) w.to = override.at + w.to - w.at;
      Object.assign(w, {
        at: override.at,
        ml: override.ml,
        manual: true,
        skipped: !!override.skipped,
        locked: !!override.locked,
      });
      if (w.locked && w.cancelled) {
        w.cancelled = false;
        w.warning = 'Session ended. Review this lock.';
      }
    }
    const legacy = w.kind + '-' + w.at + '-0';
    w.index = record.water.findIndex((x, i) => !seen.has(i) && (x.slot === w.slot || x.slot === legacy));
    if (w.index >= 0) seen.add(w.index);
  }
  record.water.forEach((v, i) => {
    if (seen.has(i) || v.slot) return;
    const distance = (w) => (v.at >= w.at && v.at < w.to ? 0 : Math.abs(w.at - v.at));
    const best = rows
      .filter((w) => !w.skipped && !w.cancelled && w.index < 0 && distance(w) <= 30)
      .sort((a, b) => distance(a) - distance(b) || b.at - a.at)[0];
    if (best) best.index = i;
  });
  const recent = [...record.water, ...record.other];
  const missed = rows.filter((w) => w.at < now && w.index < 0 && !w.skipped && w.kind === 'routine');
  const active = (w) => w.index < 0 && !w.skipped && !w.cancelled && (w.to ? w.to > now : w.at >= now);
  const foodSurplus = Math.max(0, foodTotal(p.meals) - 880);
  let budget = Math.max(0, p.target - p.recorded - p.other - foodSurplus);
  // Split an unusually long gap using the two planned anchors, never the moving clock.
  if (r.adaptive) {
    const anchors = rows
      .filter((w) => !w.cancelled && !w.skipped && w.at >= r.wake && w.at < p.reduced)
      .sort(byTime);
    for (let i = 1; i < anchors.length; i++) {
      const left = anchors[i - 1],
        right = anchors[i];
      if (right.at - (left.to ?? left.at) < 225 || right.manual || right.kind !== 'routine') continue;
      const at = Math.round(((left.to ?? left.at) + right.at) / 10) * 5;
      const slot = 'break-' + right.slot;
      if (rows.some((w) => w.slot === slot) || record.water.some((w) => w.slot === slot)) continue;
      const moved = Math.min(125, asMl(right.ml / 2));
      const edit = moves[slot];
      rows.push({
        slot,
        at: edit?.at ?? at,
        ml: edit?.ml ?? moved,
        kind: 'routine',
        name: 'Daytime break',
        index: -1,
        manual: !!edit,
        locked: !!edit?.locked,
        skipped: !!edit?.skipped,
      });
      right.ml -= moved;
      p.reasons.push('A long daytime gap splits one drink into smaller opportunities.');
    }
  }
  const future = rows.filter(active);
  const scheduled = waterTotal(future);
  const extra = r.adaptive
    ? Math.min(50, asMl(Math.min(waterTotal(missed), budget - scheduled) / Math.max(1, future.length)))
    : 0;
  if (r.adaptive && recent.length) {
    const latest = [...recent].sort(byTime).at(-1);
    p.reasons.push(
      'Logged ' + latest.ml + ' ml at ' + time(latest.at) + '. Recent drinks ease nearby suggestions.',
    );
  }
  let redistributed = false;
  if (Object.keys(record.meals).length)
    p.reasons.push('Meal water uses logged portions and times. Larger meals can ease nearby drinks.');
  if (Object.values(d.mealSkip || {}).some(Boolean))
    p.reasons.push('Skipped meal water excluded. No automatic replacement.');
  const priority = (w) =>
    w.manual
      ? 0
      : w.kind === 'exercise'
        ? 1
        : w.kind === 'recovery'
          ? 2
          : w.name === 'Before training'
            ? 3
            : 4;
  const accepted = [];
  for (const w of future.sort((a, b) => priority(a) - priority(b) || byTime(a, b))) {
    const exercise = ['exercise', 'recovery'].includes(w.kind);
    const taper = w.at >= p.reduced;
    const referenceTime = Math.max(w.at, now);
    const near = recent.filter((v) => v.at <= referenceTime && referenceTime - v.at < 75);
    const amount = waterTotal(near);
    const close = accepted.some(
      (a) => Math.abs(w.at - a.at) < 35 || (a.to && w.at >= a.at && w.at < a.to),
    );
    const meal = p.meals.find((m) => Math.abs(w.at - m.at) <= 30 && m.milk + m.solid >= 250);
    const outside = w.at < r.wake || (w.at >= r.bed && w.name !== 'Before training');
    if (w.manual) {
      if (
        outside ||
        close ||
        amount >= 350 ||
        w.ml > budget ||
        w.ml > 350 ||
        (taper && !exercise && w.ml > 50)
      )
        w.warning = 'Review timing or volume. Automatic reminder paused.';
    } else if (r.adaptive) {
      if ((outside && !exercise) || close || w.cancelled) w.ml = 0;
      else {
        const routine = w.kind === 'routine';
        if (routine && !taper && !meal && w.at < p.reduced - 120 && !amount && w.ml < 300 && extra > 0) {
          w.ml = Math.min(300, w.ml + extra);
          redistributed = true;
        }
        if (taper && !exercise)
          w.ml = w.kind === 'as-needed' || w.name === 'Before training' ? Math.min(w.ml, 50) : 0;
        if (meal && !exercise) w.ml = Math.min(w.ml, meal.milk + meal.solid > 550 ? 75 : 150);
        if (amount) w.ml = asMl(w.ml * Math.max(0, 1 - amount / 500));
        if (w.to && w.at < now) w.ml = asMl((w.ml * (w.to - now)) / (w.to - w.at));
        w.ml = Math.min(w.ml, Math.floor(budget / 5) * 5);
        if (w.ml < 25) w.ml = 0;
      }
    }
    if (w.ml > 0) {
      budget = Math.max(0, budget - w.ml);
      accepted.push(w);
    }
  }
  if (redistributed)
    p.reasons.push('Earlier gaps spread over daytime breaks, up to ' + extra + ' ml extra each.');
  if (!r.adaptive)
    p.reasons = ['Adaptive suggestions paused for today. Logs and safety checks still apply.'];
  if (r.adaptive && p.recorded + p.other >= p.target)
    p.reasons.push('Starting estimate covered. Follow thirst and recovery needs.');
  if (r.adaptive && r.gym && now >= r.start - 60 && now < r.finish + 90 && r.heat === 'hot')
    p.reasons.push('Hot conditions: take breaks and check thirst more often.');
  if (r.adaptive && r.gym && now >= r.finish - 30 && now < r.finish + 90)
    p.reasons.push(
      'After training, replenish according to thirst and sweat losses, including during the taper.',
    );
  p.periods = rows.filter((w) => !w.cancelled && (w.ml > 0 || w.skipped) && w.index < 0).sort(byTime);
  p.remaining = p.periods.filter(active);
  p.next = p.remaining.find((w) => !w.warning);
  p.water = [
    ...record.water.map((w) => ({ ...w, logged: true, name: 'Logged water' })),
    ...p.remaining.map((w) => ({ ...w, at: w.to ? Math.max(now, w.at) : w.at })),
  ].sort(byTime);
  p.sleepAt = p.bedtime;
  const plotted = [...p.water, ...p.meals, ...p.markers];
  p.wake = Math.min(p.wake, ...plotted.map((x) => x.at));
  p.bedtime = Math.max(p.bedtime, p.gym?.end ?? 0, ...plotted.map((x) => x.to ?? x.at));
  p.forecast = waterTotal(p.water);
  p.adjusted = r.adaptive;
  return p;
}
