const api = './.netlify/functions/reminders';
const prefKey = 'stack-phone-1';
const tokenKey = 'stack-device-1';
const $ = (id) => document.getElementById(id);
export const notificationSettings = `<details id="phone">
  <summary>Notifications <span id="phone-label">Off</span></summary>
  <div id="phone-options">
    <label class="option"><input id="ping-pills" type="checkbox" checked>Supplements</label>
    <label class="option"><input id="ping-water" type="checkbox" checked>Water</label>
    <button id="allow-push" class="primary">Enable notifications</button>
    <div id="push-actions" hidden><button class="primary" id="try-push">Send test notification</button>
    <button class="text" id="stop-push">Turn off notifications</button></div>
  </div>
  <p role="status" id="push-message" class="caption"></p>
  <p class="caption" id="phone-info">Unlogged items only. Times, amounts and categories sync with Netlify. Reopen online after travel.</p>
  <label class="option" id="foreground-option"><input type="checkbox" id="reminders">In-app supplement alerts</label>
</details>`;

export function setupPhone(plan, notify, canSync = () => true) {
  const capable = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const needsIcon = ios && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
  let choices, token;
  try {
    choices = JSON.parse(localStorage.getItem(prefKey));
    token = localStorage.getItem(tokenKey);
  } catch {}
  const on = () => !!choices?.on;
  const status = (label, message) => {
    $('phone-label').textContent = label;
    $('phone').dataset.state=label.toLowerCase();
    $('push-message').textContent = message;
  };
  function paint() {
    $('allow-push').hidden = on();
    $('foreground-option').hidden = on();
    $('push-actions').hidden = !on();
    $('ping-pills').checked = choices?.pills ?? true;
    $('ping-water').checked = choices?.water ?? true;
    const blocked=!on() && capable && Notification.permission==='denied';
    $('phone-options').hidden = needsIcon || !capable || blocked;
    $('phone-info').hidden = $('phone-options').hidden;
    if (needsIcon)
      status(
        'Set up',
        'In Safari, tap Share → Add to Home Screen. Enable Open as Web App, then open that icon.',
      );
    else if (!capable) status('Unavailable', ios ? 'Open the Home Screen app to check notification support.' : 'Push notifications are unavailable in this browser.');
    else if (on()) status('Syncing', 'Connecting…');
    else if (Notification.permission === 'denied')
      status(
        'Blocked',
        ios ? 'Allow notifications for this app in iPhone Settings → Notifications, then reopen it.' : 'Allow notifications in this site’s browser settings, then reload.',
      );
    else status('Off', '');
  }
  paint();
  const prefs = () => ({ on: true, pills: $('ping-pills').checked, water: $('ping-water').checked });
  const readSubscription = async () =>
    (await navigator.serviceWorker.ready).pushManager.getSubscription();
  async function request(action, data = {}) {
    const res = await fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      keepalive: true,
      body: JSON.stringify({ token, action, ...data }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw Error(String(res.status));
    return res.json();
  }

  let last = '',
    revision = 0,
    sequence = Promise.resolve(),
    retry,
    busy = false;
  function sync(force = false) {
    if (!canSync() || !on() || !capable || needsIcon || busy) return sequence;
    if (navigator.onLine === false) {
      last = '';
      clearTimeout(retry);
      status('Offline', 'Your last synced reminders may still arrive. Reconnect to update them.');
      return sequence;
    }
    const snapshot = plan(choices);
    const serialized = JSON.stringify(snapshot);
    if (!force && serialized === last) return sequence;
    last = serialized;
    revision = Math.max(Date.now(), revision + 1);
    const rev = revision;
    clearTimeout(retry);
    status('Syncing', 'Saving reminder times…');
    sequence = sequence
      .then(async () => {
        if (rev !== revision || !on() || !canSync()) return;
        if (Notification.permission !== 'granted') throw Error('permission');
        const sub = await readSubscription();
        if (!sub) throw Error('permission');
        await request('sync', { ...snapshot, subscription: sub, rev });
        if (rev === revision && navigator.onLine !== false) status('On', 'Synced. Logged and skipped items stay quiet.');
      })
      .catch((error) => {
        if (rev !== revision) return;
        last = '';
        if (error.message === 'permission') {
          choices.on = false;
          localStorage.setItem(prefKey, JSON.stringify(choices));
          paint();
          status('Off', 'Check notification access in Settings, then enable again.');
        } else if (navigator.onLine === false) {
          status('Offline', 'Reconnect to sync your changes.');
        } else {
          status('Retry', 'Check your connection. Changes haven’t synced yet.');
          notify('Reminders haven’t synced. Reconnect to update.');
          retry = setTimeout(() => sync(true), 60000);
        }
      });
    return sequence;
  }
  function lock(value) {
    busy = value;
    for (const el of document.querySelectorAll('#phone-options button,#phone-options input'))
      el.disabled = value;
  }
  $('allow-push').onclick = async () => {
    const selected = prefs();
    if (!selected.water && !selected.pills) return status('Off', 'Choose at least one reminder.');
    lock(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        paint();
        return;
      }
      status('Syncing', 'Connecting this phone…');
      token ||= Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
        byte.toString(16).padStart(2, '0'),
      ).join('');
      localStorage.setItem(tokenKey, token);
      const response = await fetch(api, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      const { publicKey } = await response.json();
      const key = Uint8Array.from(atob(publicKey.replaceAll('-', '+').replaceAll('_', '/') + '='), (c) =>
        c.charCodeAt(0),
      );
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (sub && new Uint8Array(sub.options.applicationServerKey).join() !== key.join()) {
        await sub.unsubscribe();
        sub = null;
      }
      if (!sub) await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      localStorage.setItem(prefKey, JSON.stringify(selected));
      choices = selected;
      paint();
    } catch {
      status('Off', 'Couldn’t connect. Check your connection and try again.');
    } finally {
      lock(false);
    }
    if (on()) await sync(true);
  };
  for (const id of ['ping-water', 'ping-pills'])
    $(id).onchange = () => {
      if (!on()) return;
      const selected = prefs();
      if (!selected.water && !selected.pills) {
        $(id).checked = true;
        status('On', 'Use Turn off notifications to silence both.');
        return;
      }
      choices = selected;
      localStorage.setItem(prefKey, JSON.stringify(choices));
      sync();
    };
  $('stop-push').onclick = async () => {
    lock(true);
    clearTimeout(retry);
    try {
      await sequence;
      await request('stop');
      choices.on = false;
      localStorage.setItem(prefKey, JSON.stringify(choices));
      paint();
      const sub = await readSubscription();
      await sub?.unsubscribe().catch(() => {});
    } catch {
      status(on() ? 'Retry' : 'Off', 'Check your connection and retry.');
    } finally {
      lock(false);
    }
  };
  $('try-push').onclick = async () => {
    if (!last) await sync(true);
    lock(true);
    try {
      await sequence;
      if (!last || !on() || !canSync() || navigator.onLine === false) return;
      await request('test');
      status('On', 'Test sent. Check Notification Center.');
    } catch {
      status('Retry', 'Wait 15 seconds and try again. Check notification permissions.');
    } finally {
      lock(false);
    }
  };
  window.addEventListener('offline', () => sync(true));
  window.addEventListener('online', () => sync(true));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync(true);
  });
  return { sync, on };
}
