import { createHmac, timingSafeEqual } from 'node:crypto';
import { estimate } from '../netlify/lib/meal-model.mjs';
const origin = 'https://lorenzosupplementstack.netlify.app';
const lifetime = 180 * 86400;

const signed = (key, text) => createHmac('sha256', key).update(text).digest();
function equal(left, right) {
  return left.length === right.length && timingSafeEqual(Buffer.from(left), Buffer.from(right));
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

function authorize(body, key) {
  const now = Date.now();
  const match = typeof body.token === 'string' && /^(\d{13})\.([a-f0-9]{64})$/.exec(body.token);
  if (
    match &&
    Number(match[1]) > now &&
    equal(match[2], signed(key, 'device:' + match[1]).toString('hex'))
  )
    return body.token;
  const pin = signed(key, 'pair-v1').readUInt32BE().toString().padStart(10, '0');
  if (typeof body.pin !== 'string' || !/^\d{10}$/.test(body.pin) || !equal(body.pin, pin)) return null;
  const expires = now + lifetime * 1000;
  return expires + '.' + signed(key, 'device:' + expires).toString('hex');
}

export default {
  async fetch(request, env) {
    if (request.headers.get('origin') !== origin || new URL(request.url).pathname !== '/meal')
      return new Response(null, { status: 403 });
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      Vary: 'Origin',
      'Cache-Control': 'no-store',
    };
    const fail = (status, error) => Response.json({ error }, { headers, status });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST' || !request.headers.get('content-type')?.startsWith('application/json'))
      return fail(400, 'input');
    if (!env.GEMINI_API_KEY || !env.MEAL_DEVICE_SECRET || !env.LIMITER) return fail(503, 'gateway');
    if (!(await env.LIMITER.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' })).success)
      return fail(429, 'limit');
    if (Number(request.headers.get('content-length')) > 1110000) return fail(413, 'image');
    const body = await request.json().catch(() => null);
    const token = body && authorize(body, env.MEAL_DEVICE_SECRET);
    if (!token) return fail(401, 'pair');
    const input = readMeal(body);
    if (!input) return fail(400, 'input');
    try {
      const meal = await estimate(input, env);
      return Response.json({ ...meal, token }, { headers });
    } catch (error) {
      if (error.status === 429) return fail(429, 'quota');
      if (error.name === 'TimeoutError') return fail(504, 'timeout');
      return fail(502, error.status ? 'gateway' : 'portions');
    }
  },
};
