import { createHash, ECDH } from 'node:crypto';
import { generateVAPIDKeys, sendNotification } from 'web-push';

export const digest = (token) => createHash('sha256').update(token).digest('hex');

export async function keys(store) {
  const existing = await store.get('keys', { type: 'json' });
  if (existing) return existing;
  const next = generateVAPIDKeys();
  const result = await store.setJSON('keys', next, { onlyIfNew: true });
  return result.modified ? next : store.get('keys', { type: 'json' });
}

// One small private registry for this personal app. Every write is conditional,
// including scheduler claims, so a concurrent log cannot be overwritten.
export async function update(store, change) {
  for (let i = 0; i < 6; i++) {
    const snapshot = await store.getWithMetadata('devices', { type: 'json' });
    const devices = snapshot?.data ?? {};
    const value = change(devices);
    if (!value) return;
    const options = snapshot ? { onlyIfMatch: snapshot.etag } : { onlyIfNew: true };
    const saved = await store.setJSON('devices', devices, options);
    if (saved.modified) return value;
  }
  throw Error('Try again');
}

function subscription(input) {
  const url = new URL(input.endpoint);
  const hosts = ['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com'];
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    !hosts.includes(url.hostname) ||
    url.href.length > 2500 ||
    url.pathname.length < 8
  )
    throw Error('Invalid endpoint');
  const { auth, p256dh } = input.keys;
  if (!/^[\w-]{22}$/.test(auth) || !/^[\w-]{87}$/.test(p256dh)) throw Error('Invalid keys');
  ECDH.convertKey(Buffer.from(p256dh, 'base64url'), 'prime256v1');
  return { endpoint: url.href, keys: { auth, p256dh } };
}

export function validate(input) {
  const { zone, date, days, rev } = input;
  if (
    typeof zone !== 'string' ||
    zone.length > 70 ||
    !Number.isSafeInteger(rev) ||
    Math.abs(Date.now() - rev) > 86400000 ||
    !/^\d{4}-\d\d-\d\d$/.test(date)
  )
    throw Error('Invalid time');
  new Intl.DateTimeFormat('en', { timeZone: zone });
  if (!Array.isArray(days) || days.length !== 8) throw Error('Invalid schedule');
  for (const day of days) {
    if (!Array.isArray(day) || day.length > 30) throw Error('Invalid day');
    for (const [minute, mask, ml = 0] of day) {
      if (
        !Number.isInteger(minute) ||
        minute < 0 ||
        minute > 2879 ||
        !Number.isInteger(ml) ||
        ml < 0 ||
        ml > 50000 ||
        ![1, 2, 3].includes(mask)
      )
        throw Error('Invalid reminder');
    }
  }
  return { zone, date, days, rev, subscription: subscription(input.subscription) };
}

export function due(device, stamp) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: device.zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(stamp);
  const t = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const date = `${t.year}-${t.month}-${t.day}`;
  const minute = +t.hour * 60 + +t.minute;
  const current = new Date(date + 'T12:00:00Z');
  const yesterday = new Date(current.getTime() - 86400000);
  const list = (dt) => device.days[dt.toISOString().slice(0, 10) === device.date ? 7 : dt.getUTCDay()];
  const matches = [
    ...list(current).filter(([at]) => at === minute),
    ...(device.date === date ? [] : list(yesterday)).filter(([at]) => at === minute + 1440),
  ];
  if (matches.length)
    return {
      tag: 'stack-' + date + '-' + minute,
      mask: matches.reduce((m, row) => m | row[1], 0),
      ml: matches[0][2] || 0,
      minute,
      date,
    };
}

export async function send(store, device, payload) {
  const vapid = await keys(store);
  return sendNotification(device.subscription, JSON.stringify(payload), {
    TTL: 60,
    urgency: 'high',
    topic: payload.tag,
    timeout: 4800,
    vapidDetails: { ...vapid, subject: 'https://lorenzosupplementstack.netlify.app/' },
  });
}

export async function dispatch(store, stamp, deliver = send) {
  const claims = await update(store, (devices) => {
    const jobs = [];
    for (const [id, device] of Object.entries(devices)) {
      const event = due(device, stamp);
      if (!event || device.sent.includes(event.tag)) continue;
      device.sent = [...device.sent.slice(-63), event.tag];
      jobs.push({ id, tag: event.tag });
    }
    return jobs.length ? jobs : null;
  });
  if (!claims) return 0;
  await Promise.all(
    claims.map(async ({ id, tag }) => {
      // Re-read after the claim, in case a log, opt-out or plan edit just landed.
      const device = (await store.get('devices', { type: 'json' }))[id];
      const event = device && due(device, stamp);
      if (event?.tag !== tag) return;
      try {
        await deliver(store, device, event);
      } catch (error) {
        if ([404, 410].includes(error.statusCode)) {
          await update(store, (devices) => {
            if (devices[id]?.subscription.endpoint !== device.subscription.endpoint) return;
            delete devices[id];
            return true;
          });
        } else console.warn('Reminder delivery failed', Number(error.statusCode) || 0);
      }
    }),
  );
  return claims.length;
}
