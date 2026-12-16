import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { estimate } from '../lib/meal-model.mjs';

export const config = { rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ['ip'] } };
const lifetime = 180 * 86400;
const cookieName = '__Host-stack-meals';
const signed = (key, text) => createHmac('sha256', key).update(text).digest();
function equal(left, right) {
  return left.length === right.length && timingSafeEqual(Buffer.from(left), Buffer.from(right));
}
function authorized(request, key, now) {
  const token = request.headers
    .get('cookie')
    ?.match(/(?:^|; )__Host-stack-meals=(\d+)\.([a-f0-9]{64})(?:;|$)/);
  return token && +token[1] > now && equal(token[2], signed(key, 'device:' + token[1]).toString('hex'));
}
function reply(status, payload, cookie) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (cookie) headers['Set-Cookie'] = cookie;
  return Response.json(payload, { status, headers });
}
const failure = (status, error) => reply(status, { error });
function access(request, key, body) {
  const now = Math.floor(Date.now() / 1000);
  if (authorized(request, key, now)) return '';
  const pin = signed(key, 'pair-v1').readUInt32BE().toString().padStart(10, '0');
  if (typeof body.pin !== 'string' || !/^\d{10}$/.test(body.pin) || !equal(body.pin, pin)) return null;
  const expires = now + lifetime;
  const token = expires + '.' + signed(key, 'device:' + expires).toString('hex');
  return (
    cookieName + '=' + token + '; Path=/; Max-Age=' + lifetime + '; HttpOnly; Secure; SameSite=Strict'
  );
}

// Only timestamps and usage estimates are kept server-side. Reserve before
// inference so simultaneous scans cannot each consume the remaining allowance.
const day = 86400000;
async function changeUsage(store, fn) {
  for (let i = 0; i < 5; i++) {
    const entry = await store.getWithMetadata('usage', { type: 'json' });
    const recent = (entry?.data || []).filter((x) => Date.now() - x.at < 31 * day);
    const result = fn(recent);
    if (!result) return;
    const saved = await store.setJSON(
      'usage',
      recent,
      entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true },
    );
    if (saved.modified) return result;
  }
  throw Error('busy');
}
async function reserve(store, id) {
  return changeUsage(store, (list) => {
    const used = list.reduce((sum, x) => sum + x.cost, 0);
    if (used >= 120 || list.filter((x) => !x.failed && Date.now() - x.at < day).length >= 12) return;
    const web = used < 114;
    list.push({ id, cost: web ? 6 : 3, at: Date.now() });
    return { web };
  });
}
async function settle(store, id, result) {
  // Conservative local guard, separate from Netlify's team-wide credit meter.
  const cost = result
    ? 180 *
        ((0.75 * (result.usage?.input_tokens ?? 3200)) / 1e6 +
          (4.5 * (result.usage?.output_tokens ?? 1000)) / 1e6) +
      (result.meal.searched ? 2 : 0) +
      0.06
    : null;
  await changeUsage(store, (list) => {
    const slot = list.find((x) => x.id === id);
    if (!slot) return;
    if (cost != null) slot.cost = Math.ceil(cost * 100) / 100;
    slot.failed = !result;
    return true;
  });
}
function readMeal(body) {
  const { description = '', correction = '', previous = '', image = '', forceSearch = false } = body;
  if (
    typeof description !== 'string' ||
    description.length > 1500 ||
    typeof previous !== 'string' ||
    previous.length > 1500 ||
    typeof correction !== 'string' ||
    correction.length > 600 ||
    typeof image !== 'string' ||
    image.length > 1100000 ||
    (image && !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(image)) ||
    !(description.trim() || image || correction.trim())
  )
    return;
  return { description, previous, correction, image, forceSearch: forceSearch === true };
}

export default async function meal(request) {
  if (
    request.method !== 'POST' ||
    request.headers.get('origin') !== new URL(request.url).origin ||
    !request.headers.get('content-type')?.startsWith('application/json')
  )
    return failure(403, 'origin');
  if (Number(request.headers.get('content-length')) > 1110000) return failure(413, 'image');
  const key = process.env.MEAL_DEVICE_SECRET;
  if (!key || !process.env.OPENAI_BASE_URL || !process.env.OPENAI_API_KEY)
    return failure(503, 'gateway');
  const body = await request.json().catch(() => null);
  if (!body) return failure(400, 'input');
  const cookie = access(request, key, body);
  if (cookie === null) return failure(401, 'pair');
  const input = readMeal(body);
  if (!input) return failure(400, 'input');
  const store = getStore({ name: 'meal-inference-v1', consistency: 'strong' });
  const id = randomUUID();
  let budget;
  try {
    budget = await reserve(store, id);
  } catch {
    return failure(503, 'counter');
  }
  if (!budget) return failure(429, 'allowance');
  let result;
  try {
    result = await estimate(input, budget.web);
    return reply(200, result.meal, cookie);
  } catch (e) {
    if (e.status === 429 || e.status === 402) return failure(429, 'quota');
    if (e.status === 401 || e.status === 403) return failure(503, 'gateway');
    if (e.status === 400 || e.status === 422) return failure(502, 'unsupported');
    if (e.status) return failure(502, 'provider');
    if (
      e instanceof SyntaxError ||
      ['Check units', 'Missing energy', 'Invalid portion', 'Unexpected meal size'].includes(e.message)
    )
      return failure(422, 'portions');
    return failure(504, 'timeout');
  } finally {
    await settle(store, id, result).catch(() => {
      /* The initial reservation stays in place. */
    });
  }
}
