import assert from 'node:assert/strict';
import { read, today, waterPlan, units } from './dist/store.js';
import { scenarios } from './dist/data.js';
import { reminderPlan } from './dist/reminder-plan.js';
import { validate, due, dispatch, keys } from './netlify/lib/delivery.mjs';
import { generateRequestDetails } from 'web-push';
import { createECDH, randomBytes } from 'node:crypto';
const now = new Date(2026, 11, 14, 7, 15);
const state = read(null, now);
const { d, record } = today(state, now);
function schedule(water = true, pills = true) {
  return reminderPlan(state, d, waterPlan(state, d, record, now), { water, pills }, now);
}
const at = (time) => schedule().days[7].find(([minute]) => minute === time)?.[1];
for (const item of scenarios) {
  d.id = item.id;
  assert.equal(at(360), undefined);
  assert.equal(at(355), undefined);
  assert.equal(at(1230), 3);
  assert.ok(schedule(false).days[7].every(([_, mask]) => mask === 2));
  assert.ok(schedule(true, false).days[7].every(([_, mask]) => mask === 1));
  const times = schedule().days[7].map(([minute]) => minute);
  assert.equal(times.length, new Set(times).size);
  for (const x of units(d)) d.checks[x.id] = true;
  assert.equal(at(360), undefined);
  assert.equal(at(1230), 1);
  d.checks = {};
}
d.id = 'double';
record.water = [{ at: 435, ml: 250 }];
assert.equal(at(450), 2);
d.checks['caff-am'] = true;
assert.equal(at(450), 2);
d.skip['thea-day'] = true;
assert.equal(at(450), undefined);
record.water = [];
assert.equal(at(450), 1);
d.checks = {};
d.skip = {};
assert.equal(at(450), 3);
const sub = createECDH('prime256v1');
const subscription = {
  endpoint: 'https://web.push.apple.com/test-endpoint',
  keys: { p256dh: sub.generateKeys('base64url'), auth: randomBytes(16).toString('base64url') },
};
const device = {
  ...validate({ ...schedule(), zone: 'Asia/Manila', subscription, rev: Date.now() }),
  sent: [],
};
assert.throws(() =>
  validate({
    ...device,
    subscription: { ...subscription, endpoint: 'https://other.invalid/incorrect' },
  }),
);
const monday = new Date('2026-12-13T23:30:00Z');
assert.equal(due(device, monday).mask, 3);
assert.equal(due(device, new Date('2026-12-15T03:30:00Z')).mask, 1);
assert.equal(due(device, new Date('2026-12-14T03:30:00Z')).mask, 3);
let version = 1;
const rows = { devices: { one: device } };
const store = {
  async get(key) {
    return structuredClone(rows[key]);
  },
  async getWithMetadata(key) {
    return { data: structuredClone(rows[key]), etag: version };
  },
  async setJSON(key, value, opts) {
    if (opts.onlyIfMatch && opts.onlyIfMatch !== version) return { modified: false };
    version++;
    rows[key] = structuredClone(value);
    return { modified: true };
  },
};
let sent = 0;
async function send(store, device, event) {
  const vapidDetails = {
    ...(await keys(store)),
    subject: 'https://lorenzosupplementstack.netlify.app/',
  };
  const details = generateRequestDetails(device.subscription, JSON.stringify(event), {
    TTL: 60,
    topic: event.tag,
    vapidDetails,
  });
  assert.ok(details.body.length > 100);
  sent++;
}
await Promise.all([dispatch(store, monday, send), dispatch(store, monday, send)]);
assert.equal(sent, 1);
await dispatch(store, monday, send);
assert.equal(sent, 1);
rows.devices.one.days[7] = [];
await dispatch(store, new Date('2026-12-14T03:30:00Z'), send);
assert.equal(sent, 1);
console.log(
  'PASS 7 scenarios, grouped and partial checks, water matching, skips, undo, timezone rollover, concurrency, encrypted payload and duplicate suppression.',
);

const overnight = structuredClone(device);
overnight.days[7] = [[1455, 1, 50]];
assert.equal(due(overnight, new Date('2026-12-14T16:15:00Z')).ml, 50);
const beforeBreakfast = new Date(2026, 11, 14, 5, 30);
const initial = today(read(null, beforeBreakfast), beforeBreakfast);
const alarms = reminderPlan(
  state,
  initial.d,
  waterPlan(state, initial.d, initial.record, beforeBreakfast),
  { water: true, pills: true },
  beforeBreakfast,
);
assert.deepEqual(alarms.days[7].slice(0, 2), [
  [355, 1, 150],
  [360, 2, 0],
]);
