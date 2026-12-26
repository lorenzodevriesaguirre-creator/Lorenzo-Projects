import { mealSchedule } from './meals.js?v=21n';
import { plan, planId, entries, TIMES, dayKey, clock, time } from './data.js?v=7e';
import { buildHydration, defaults, waterTotal, routineDefaults, sweatSummary } from './hydration-plan.js?v=18';
import { exposure } from './model.js?v=7e';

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
  const base = routineDefaults(s,s.options?.vacation);
  const until = prior?.endOfDay ?? nightEnd(base.bed, base.wake);
  const overnight = minute + 1440 <= until && minute < (s.days[dayKey(date)]?.routine?.wake ?? base.wake);
  return { date: overnight ? yesterday : date, minute: minute + (overnight ? 1440 : 0) };
}

export function routine(s, d, record) {
  const changes = d.routine || {};
  const base = routineDefaults(s,d.vacation);
  const h = { ...routineDefaults(s,d.vacation,changes), ...d.activityToday, ...changes };
  const adaptive = !d.paused;
  const mode = record.training
    ? record.training.activity === 'sunday'
      ? 'sunday'
      : 'weekday'
    : h.activity === 'auto'
      ? defaults[planId(d)]
      : h.activity;
  const bed = nightEnd(h.bed, h.wake);
  const overnight=(at)=>bed>=1440 && at<=bed-1440 ? at+1440 : at;
  const start = record.training?.start ?? overnight(mode === 'sunday' ? h.sundayStart : h.weekdayStart);
  if(gymMode(mode)) h[mode === 'sunday' ? 'sundayStart' : 'weekdayStart'] = start;
  if (record.training) {
    h.duration = Math.max(0,record.training.end - start);
  }
  const baseBed = nightEnd(base.bed, base.wake);
  const reasons = [];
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
    reasons.push('Dinner moved to 40 minutes after training.');
  }
  const meal = (key, t) => (adaptive ? (record.meals[key]?.at ?? Math.max(overnight(t), h.wake)) : t);
  const breakfast = meal('breakfast', h.breakfast);
  const evening =
    changes.evening ??
    (adaptive ? bed - (baseBed - nightEnd(base.evening, base.wake)) : base.evening);
  const dinnerAt = meal('dinner', dinner);
  if (dinnerAt !== (gym ? base.dinnerGym : base.dinnerRest))
    reasons.push('Dinner water moved with the meal.');
  if (bed !== baseBed)
    reasons.push(
      'Taper starts at ' + time(bed - 120) + '. Evening doses follow bedtime unless set separately.',
    );
  if (h.wake !== base.wake)
    reasons.push(d.vacation ? 'Morning water follows the vacation wake time.' : 'Morning suggestions start at wake-up. Earlier focus doses need review.');
  // A separately chosen stack time stays fixed. doseSchedule flags it for
  // review if a later wake time puts it outside waking hours.
  const breakfastDose = d.vacation
    ? (s.options?.trip?.breakfastDose ?? breakfast)
    : adaptive && !s.prefs.fixedBreakfast &&
      (changes.breakfast != null ||
        record.meals.breakfast ||
        breakfast !== 355 ||
        h.wake > s.prefs.times.breakfast)
      ? breakfast
      : s.prefs.times.breakfast;
  if (breakfastDose !== base.breakfastDose && ['creatine','b','d3','k2'].some(id=>!d.checks?.[id] && !d.skip?.[id]))
    reasons.push('Morning doses moved to ' + time(breakfastDose) + ' with breakfast.');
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
  const trip = s.options?.vacation === true;
  if (typeof d.vacation==='boolean' && d.vacation!==trip) {
    // Keep today-only edits independent when switching plans mid-day.
    // Locks, skips, completed exercise and all logs still belong to this date.
    const previous=d.inactiveRoutine;
    const current={...d.activityToday,...d.routine};
    delete d.activityToday;
    if(Object.keys(current).length) d.inactiveRoutine=current;
    else delete d.inactiveRoutine;
    if(previous) d.routine=previous;
    else delete d.routine;
  }
  d.vacation = trip;
  const r = routine(s, d, localRecord(record));
  d.bed = r.bed;
  d.wake = r.wake;
  d.endOfDay = Math.max(r.bed, r.gym ? Math.min(2879,r.finish + 30) : 0);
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
  const measured=record.training?.measurements;
  const sweat=measured && sweatSummary(measured,record.training.end-record.training.start);
  record = localRecord(record);
  const r = routine(s, d, record);
  const p = buildHydration(planId(d), r, markers);

  p.record = record;
  p.now = now;
  p.routine = r;
  p.reasons = r.reasons;
  if (p.gym && !record.training && (p.gym.start<r.wake || p.gym.end > r.bed))
    p.reasons.push('Training overlaps sleep. Check your schedule.');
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
  const moves = d.waterMoves || {};
  const rows = p.water.map((x) => ({ ...x }));
  // Gentle portion scaling around the original profile, never an intake formula.
  const scale=r.adaptive?Math.max(.85,Math.min(1.1,Math.sqrt(r.weight/57.5))):1;
  if(scale!==1) {
    for(const w of rows) if(w.kind==='routine'||w.kind==='recovery') w.ml=Math.min(300,asMl(w.ml*scale));
    p.reasons.push('Drink sizes adjusted for '+r.weight+' kg.');
  }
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
    // Conditions are self-reports. Avoid compounding hot, hard and heavy.
    const pace = high ? 1.1 : light ? 0.75 : r.heat==='cool' ? .9 : 1;
    for (const w of training) {
      const cap=Math.floor(400*(w.to-w.at)/300)*5;
      w.ml = Math.min(cap,asMl(w.ml * Math.min(1.5, r.duration / 120) * pace * scale));
      if (completed) w.cancelled = true;
    }
    if (high && !completed) p.reasons.push('Heat, effort or heavy sweating · check thirst and avoid forced drinking.');
    if (light && !completed) p.reasons.push('Light session · smaller training portions.');
    if (pace===.9 && !completed) p.reasons.push('Cool weather · smaller training portions.');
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
    } else {
      const pre=rows.find(x=>x.slot==='pretraining');
      if(pre) Object.assign(pre,{at:Math.max(r.wake,start-45),name:'Before training'});
    }
    const post = rows.find((w) => w.kind === 'recovery');
    if (post) post.at = r.activity === 'weekday' && end === 1020 ? 1110 : end + 15;
  }
  p.target=waterTotal(rows);
  if (p.gym && record.training) Object.assign(p.gym, record.training, { logged: true });
  if (record.training) {
    // Completion and an unavailable time window also apply when automation is off.
    for(const w of rows) if(w.kind==='exercise') w.cancelled=true;
  }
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
    if (best) {
      best.index = i;
      seen.add(i);
    }
  });
  const recent = [...record.water, ...record.other];
  const inSession=v=>v.at>=p.gym.start&&v.at<=p.gym.end;
  const measuredExtra=sweat ? Math.max(0,measured.fluidMl-
    waterTotal(recent.filter(inSession))-
    p.meals.filter(m=>m.logged&&inSession(m)).reduce((sum,m)=>sum+m.milk,0)) : 0;
  // Only use unlogged session fluids to reduce suggestions, never as a second log.
  if(measuredExtra>0) recent.push({at:p.gym.end,ml:measuredExtra});
  const active = (w) => w.index < 0 && !w.skipped && !w.cancelled && (w.to ? w.to > now : w.at >= now);
  // Each known meal gets its own baseline. Missing breakfast cannot hide a logged soup.
  const typical={breakfast:285,kiwi:65,dinner:530};
  const foodSurplus = p.meals.filter(m=>m.logged).reduce((sum,m)=>
    sum+Math.max(0,m.milk+m.solid-(typical[m.id]??0)),0);
  let budget = Math.max(0, p.target - p.recorded - p.other - measuredExtra - foodSurplus);
  if(foodSurplus) p.reasons.push('Logged meal water beyond the usual portions counts toward the plan.');
  // Split an unusually long gap using the two planned anchors, never the moving clock.
  if (r.adaptive) {
    const anchors = rows
      .filter((w) => !w.cancelled && !w.skipped && !w.slot.startsWith('break-') && w.at >= r.wake && w.at < p.reduced)
      .sort(byTime);
    for (let i = 1; i < anchors.length; i++) {
      const left = anchors[i - 1],
        right = anchors[i];
      const gap=r.heat==='hot'?(d.vacation?90:115):225;
      if (right.at - (left.to ?? left.at) < gap || right.manual || right.kind !== 'routine' || right.index>=0) continue;
      const at = Math.round(((left.to ?? left.at) + right.at) / 10) * 5;
      const slot = 'break-' + right.slot;
      const moved = Math.min(125, asMl(right.ml / 2));
      right.ml -= moved;
      const lockedBreak=rows.find(w=>w.slot===slot);
      if (lockedBreak) {
        lockedBreak.name='Daytime break';
        delete lockedBreak.warning;
        continue;
      }
      if (record.water.some((w) => w.slot === slot)) continue;
      const edit = moves[slot];
      const index=edit?.skipped?-1:record.water.findIndex((v,j)=>
        !seen.has(j)&&!v.slot&&Math.abs(v.at-(edit?.at??at))<=30);
      if(index>=0)seen.add(index);
      rows.push({
        slot,
        at: edit?.at ?? at,
        ml: edit?.ml ?? moved,
        kind: 'routine',
        name: 'Daytime break',
        index,
        manual: !!edit,
        locked: !!edit?.locked,
        skipped: !!edit?.skipped,
      });
      const note=r.heat==='hot'?'Hot weather · long gaps split into smaller portions.':'Long gap · drink split across the day.';
      if(!p.reasons.includes(note)) p.reasons.push(note);
    }
  }
  const future = rows.filter(active);
  // Reduce across the remaining day rather than spending all remaining water
  // on the first few breaks. A missed break never increases the next portion.
  const loggedMeals=p.meals.filter(m=>m.logged);
  const lastCredit=Math.min(now,Math.max(0,...recent.map(v=>v.at),...loggedMeals.map(m=>m.at)));
  const candidates=rows.filter(w=>w.index<0&&!w.cancelled&&!w.skipped&&(w.to??w.at)>=lastCredit);
  const reserve=waterTotal(candidates.filter(w=>w.manual&&!w.warning&&w.ml<=350));
  const autoTotal=waterTotal(candidates.filter(w=>!w.manual));
  const share=(p.recorded+p.other+foodSurplus+measuredExtra)>0?
    Math.max(0, Math.min(1, (budget-reserve)/Math.max(1,autoTotal))) : 1;
  let mealAdjusted = false, drinkAdjusted = false;
  if (Object.values(d.mealSkip || {}).some(Boolean))
    p.reasons.push('Skipped meals excluded.');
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
    const outside = w.at < r.wake || w.at >= r.bed || w.to>r.bed;
    const recoveryHold=sweat && (sweat.massMl<=0 || sweat.rate==null) &&
      (w.kind==='recovery'||(w.at>=p.gym.end&&w.at<p.gym.end+75));
    // This is a prompt limit, not a safe drinking rate. A manual plan is retained for review.
    const nearby=waterTotal(accepted.filter(a=>!a.warning&&Math.abs(Math.max(now,a.at)-referenceTime)<60));
    const headroom=Math.max(0,500-nearby-amount);
    if (w.manual || !r.adaptive) {
      if (
        outside ||
        close ||
        recoveryHold ||
        w.ml>headroom ||
        amount >= 350 ||
        w.ml > budget ||
        w.ml > (w.kind==='exercise'?Math.floor(400*(w.to-referenceTime)/60):350) ||
        (taper && !exercise && w.ml > 50)
      )
        w.warning = 'Review timing or volume. Automatic reminder paused.';
    } else if (r.adaptive) {
      if ((outside && !exercise && w.name!=='Before training') || close || w.cancelled || recoveryHold) w.ml = 0;
      else {
        if(outside) w.warning='Outside waking hours. Automatic reminder paused.';
        if(share<1) w.ml=Math.floor(w.ml*share/5)*5;
        if (taper && !exercise)
          w.ml = w.kind === 'as-needed' || w.name === 'Before training' ? Math.min(w.ml, 50) : 0;
        if(taper && w.kind==='recovery') w.ml=Math.min(w.ml,75);
        if (meal) {
          const cap = meal.milk + meal.solid > 550 ? 75 : 150;
          if (w.ml > cap) mealAdjusted = true;
          w.ml = Math.min(w.ml, cap);
        }
        if (amount) {
          const adjusted = asMl(w.ml * Math.max(0, 1 - amount / 500));
          if (adjusted < w.ml) drinkAdjusted = true;
          w.ml = adjusted;
        }
        if (w.to && w.at < now) w.ml = asMl((w.ml * (w.to - now)) / (w.to - w.at));
        w.ml = Math.min(w.ml, Math.floor(Math.min(headroom,budget) / 5) * 5);
        if (w.ml < 25) w.ml = 0;
      }
    }
    if (w.ml > 0) {
      if(!w.warning) budget = Math.max(0, budget - w.ml);
      accepted.push(w);
    }
  }
  if (mealAdjusted) p.reasons.push('Meal moisture reduced nearby drink sizes.');
  if (drinkAdjusted) p.reasons.push('Reduced planned water within 75 minutes of a logged drink.');
  if(share>0&&share<1) p.reasons.push('Remaining drinks reduced across the day.');
  if (!r.adaptive)
    p.reasons = [];
  if(sweat) {
    p.sweat=sweat;
    p.reasons.push(sweat.summary);
    if(sweat.massMl<=0||sweat.rate==null) p.reasons.push('Automatic recovery drink paused after the session.');
    if(measuredExtra>0) p.reasons.push('Session drinks reduce suggestions. Log them separately for your intake totals.');
  }
  if (r.adaptive && p.recorded + p.other + foodSurplus + measuredExtra >= p.target)
    p.reasons.push('Planned volume covered. Drink to thirst.');
  p.periods = rows.filter((w) => !w.cancelled && (w.ml > 0 || w.skipped) && w.index < 0).sort(byTime);
  p.remaining = p.periods.filter(active);
  p.next = p.remaining.find((w) => !w.warning);
  p.water = [
    ...record.water.map((w) => ({ ...w, logged: true, name: 'Logged water' })),
    ...p.remaining.filter(w=>!w.warning).map((w) => ({ ...w, at: w.to ? Math.max(now, w.at) : w.at })),
  ].sort(byTime);
  p.sleepAt = p.bedtime;
  const plotted = [...p.water, ...p.meals, ...p.markers];
  p.wake = Math.min(p.wake, ...plotted.map((x) => x.at));
  p.bedtime = Math.max(p.bedtime, p.gym?.end ?? 0, ...plotted.map((x) => x.to ?? x.at));
  p.forecast = waterTotal(p.water);
  p.adjusted = r.adaptive;
  return p;
}
