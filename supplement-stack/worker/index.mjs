import calculator from './calculator-bundle.mjs';
import { page } from './page.mjs';
import { estimate } from '../netlify/lib/meal-model.mjs';
const origin = 'https://lorenzosupplementstack.netlify.app';
const lifetime = 180 * 86400;

const encoder = new TextEncoder();
async function sign(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
}
async function signature(key, expires) {
  const bytes = await sign(key, 'device:' + expires);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
function equal(left, right) {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}
// Dashboard deployments can lack the Wrangler binding. Limit each isolate
// separately in that case, including a ceiling across rotating client IPs.
let minute = 0;
const counts = new Map();
async function allowed(limiter, key) {
  if (limiter) return (await limiter.limit({ key })).success;
  const current = Math.floor(Date.now() / 60000);
  if (current !== minute) {
    minute = current;
    counts.clear();
  }
  if (counts.size >= 256) return false;
  const count = (counts.get(key) || 0) + 1;
  counts.set(key, count);
  return count <= 12;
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

async function authorize(body, key) {
  const now = Date.now();
  const match = typeof body.token === 'string' && /^(\d{13})\.([a-f0-9]{64})$/.exec(body.token);
  if (match && Number(match[1]) > now && equal(match[2], await signature(key, match[1])))
    return body.token;
  const pin = new DataView((await sign(key, 'pair-v1')).buffer).getUint32(0).toString().padStart(10, '0');
  if (typeof body.pin !== 'string' || !/^\d{10}$/.test(body.pin) || !equal(body.pin, pin)) return null;
  const expires = now + lifetime * 1000;
  return expires + '.' + (await signature(key, expires));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/calculator.js')
      return new Response(calculator, {
        headers: { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-cache' },
      });
    if (request.method === 'GET' && url.pathname === '/')
      return new Response(page, {
        headers: {
          'Content-Type': 'text/html;charset=utf-8',
          'Cache-Control': 'no-store',
          'Content-Security-Policy':
            "default-src 'none'; img-src blob: data:; connect-src 'self'; script-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'",
        },
      });
    const from = request.headers.get('origin');
    if ((from !== origin && from !== url.origin) || url.pathname !== '/meal')
      return new Response(null, { status: 403 });
    const headers = {
      'Access-Control-Allow-Origin': from,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      Vary: 'Origin',
      'Cache-Control': 'no-store',
    };
    const fail = (status, error) => Response.json({ error }, { headers, status });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST' || !request.headers.get('content-type')?.startsWith('application/json'))
      return fail(400, 'input');
    if (!env.GEMINI_API_KEY || !env.MEAL_DEVICE_SECRET) return fail(503, 'gateway');
    if (!(await allowed(env.LIMITER, request.headers.get('CF-Connecting-IP') || 'unknown')))
      return fail(429, 'limit');
    if (Number(request.headers.get('content-length')) > 1110000) return fail(413, 'image');
    const body = await request.json().catch(() => null);
    const token = body && (await authorize(body, env.MEAL_DEVICE_SECRET));
    if (!token) return fail(401, 'pair');
    const input = readMeal(body);
    if (!input) return fail(400, 'input');
    try {
      const meal = await estimate(input, env);
      return Response.json({ ...meal, token }, { headers });
    } catch (error) {
      if (error.status === 429) return fail(429, 'quota');
      if (['AbortError', 'TimeoutError'].includes(error.name)) return fail(504, 'timeout');
      return fail(502, error.status ? 'gateway' : 'portions');
    }
  },
};
