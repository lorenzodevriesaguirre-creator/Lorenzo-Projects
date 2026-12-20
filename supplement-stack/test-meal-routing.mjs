import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { requestMeal } from './dist/meal-review.js';

const worker = 'https://lorenzo-meal-analysis.lorenzodevriesaguirre.workers.dev/meal';
const original = globalThis.fetch;
const hits = [];
assert.equal(existsSync('netlify/functions/meal.mjs'), false);
try {
  globalThis.fetch = async (url, options) => {
    hits.push(url);
    assert.equal(url, worker);
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    return Response.json({ error: 'quota' }, { status: 429 });
  };
  await assert.rejects(requestMeal({ description: 'Rice' }), /quota/);
  await assert.rejects(requestMeal({ description: 'Rice', correction: 'Half portion' }), /quota/);
  assert.deepEqual(hits, [worker, worker]);
} finally {
  globalThis.fetch = original;
}
console.log('Meal estimates and corrections stay on Cloudflare when the provider is at quota.');
