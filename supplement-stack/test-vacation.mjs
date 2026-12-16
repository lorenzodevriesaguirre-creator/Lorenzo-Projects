import assert from 'node:assert/strict';
import { scenarios, entries, dayKey, carryEntries, recommended } from './dist/data.js';
import { read, today, schedule, waterPlan, stats, decode, taken } from './dist/store.js';
import { reminderPlan } from './dist/reminder-plan.js';

const start = new Date(2026, 11, 15, 5);
const tomorrow = new Date(2026, 11, 16, 5);
const list = d => entries(schedule(d)).map(x => x.id);
for (const { id } of scenarios) {
  for (const evening of [true, false]) {
    const state = read(null, start);
    state.prefs.evening = evening;
    const { d, record } = today(state, start);
    d.id = id;
    const original = list(d);
    d.checks['caff-am'] = true;
    d.actual['caff-am'] = 285;
    record.water.push({ at: 275, ml: 250 });
    state.options.vacation = true;
    today(state, start);
    assert.equal(waterPlan(state, d, record, start).recorded, 250);
    assert.deepEqual(list(d), ['creatine', 'd3', 'k2', 'b', 'mg']);
    assert.equal(stats(d).count, 4);
    assert.deepEqual(carryEntries(schedule(d)), []);
    assert.equal(taken(d)[0].minute, 285);
    const reminders = () => reminderPlan(state,d,waterPlan(state,d,record,start),{pills:true},start).days;
    const expected = [[d.times.breakfast,2,0],[d.times.evening,2,0]];
    assert.deepEqual(reminders(), Array(8).fill(expected));
    d.checks.mg = true;
    assert.deepEqual(reminders()[7],[expected[0]]);
    const loaded = decode(JSON.stringify(state));
    const next = today(loaded, tomorrow);
    assert.deepEqual(list(next.d), list(d));
    assert.equal(stats(next.d).done, 0);
    loaded.options.vacation = false;
    today(loaded, tomorrow);
    assert.equal(next.d.id, recommended(tomorrow));
    assert.ok(list(next.d).includes('caff-noon'));
    assert.ok(loaded.days[dayKey(start)].vacation);
    state.options.vacation = false;
    today(state, start);
    assert.deepEqual(list(d), original);
    assert.equal(d.checks.mg, true);
  }
}
console.log('PASS travel across all 7 routines, overnight, restoration, logging, reminders and optional doses');
