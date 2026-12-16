import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root = new URL('./dist/', import.meta.url);
const scope = 'https://planner.example/';
const listeners = {};
const files = new Map();
const cache = {
  async addAll(paths) {
    for (const path of paths) {
      const url = new URL(path.url || path, scope);
      const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      files.set(url.href, fs.readFileSync(new URL(name, root), 'utf8'));
    }
  },
  async match(item) {
    return files.get(typeof item === 'string' ? new URL(item, scope).href : item.url);
  },
};
vm.runInNewContext(fs.readFileSync(new URL('sw.js', root), 'utf8'), {
  Request,
  self: {
    skipWaiting() {},
    registration: { scope },
    addEventListener: (type, listener) => (listeners[type] = listener),
  },
  caches: { open: async () => cache },
  fetch: async () => {
    throw Error('Offline');
  },
  URL,
});
let pending;
listeners.install({ waitUntil: (value) => (pending = value) });
await pending;
const fulfill = (request) => {
  pending=undefined;
  listeners.fetch({ request, respondWith: (value) => (pending = value) });
  return pending;
};
const html = await fulfill({ method: 'GET', mode: 'navigate', url: scope });
assert.match(html, /id="hydration"/);
const modules = new Set();
async function check(path) {
  if (modules.has(path)) return;
  modules.add(path);
  const source = await fulfill({ method: 'GET', mode: 'cors', url: new URL(path, scope).href });
  assert.ok(source, path + ' must load from cache');
  for (const match of source.matchAll(/from ['"]([^'"]+)['"]/g)) await check(match[1]);
}
const main = html.match(/src="(app\.js\?v=[^"]+)"/)[1];
await check(main);
assert.ok(modules.has('./nutrition.js?' + main.split('?')[1]));
assert.ok(modules.has('./survey.js'));
console.log('Offline fetch verified for app shell and all imported app modules.');
