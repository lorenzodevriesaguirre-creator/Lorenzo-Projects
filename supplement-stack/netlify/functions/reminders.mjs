import { getStore } from '@netlify/blobs';
import { keys, digest, send, update, validate } from '../lib/delivery.mjs';

const reply = (status, data = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
export default async function reminders(request) {
  const store = getStore({ name: 'phone-reminders-v1', consistency: 'strong' });
  if (request.method === 'GET') return reply(200, { publicKey: (await keys(store)).publicKey });
  if (
    request.method !== 'POST' ||
    request.headers.get('origin') !== new URL(request.url).origin ||
    !request.headers.get('content-type')?.startsWith('application/json')
  )
    return reply(403);
  const body = await request.text();
  if (body.length > 12000) return reply(413);
  let input;
  try {
    input = JSON.parse(body);
  } catch {
    return reply(400);
  }
  if (typeof input?.token !== 'string' || !/^[a-f0-9]{64}$/.test(input.token)) return reply(400);
  const id = digest(input.token);
  if (input.action === 'stop') {
    await update(store, (devices) => {
      if (devices[id]) {
        delete devices[id];
        return true;
      }
    });
    return reply(200, { ok: true });
  }
  if (input.action === 'test') {
    const device = await update(store, (devices) => {
      const d = devices[id];
      if (!d || Date.now() - (d.lastTest || 0) < 15000) return;
      d.lastTest = Date.now();
      return d;
    });
    if (!device) return reply(429);
    try {
      await send(store, device, { tag: 'stack-test', test: true });
    } catch {
      return reply(502);
    }
    return reply(200, { ok: true });
  }
  if (input.action !== 'sync') return reply(400);
  let next;
  try {
    next = validate(input);
  } catch {
    return reply(400);
  }
  const saved = await update(store, (devices) => {
    const old = devices[id];
    if (old && old.rev > next.rev) return;
    if (!old && Object.keys(devices).length >= 12) return;
    if (
      Object.entries(devices).some(
        ([other, d]) => other !== id && d.subscription.endpoint === next.subscription.endpoint,
      )
    )
      return;
    devices[id] = { ...next, sent: old?.sent ?? [], lastTest: old?.lastTest ?? 0 };
    return true;
  });
  return saved ? reply(200, { ok: true }) : reply(409);
}
export const config = { rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip'] } };
