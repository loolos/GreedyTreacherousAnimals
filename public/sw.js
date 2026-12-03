/*
 * 离线游玩用的 service worker（菜单里点了「离线下载」才会注册，见 src/offline/offline.ts）。
 *
 * - 离线包存在 Cache Storage 的 `gta-offline-pack-<版本>` 里，当前用哪个版本记在 `gta-offline-meta`。
 * - 有网时照常走网络（拿到的永远是网站上的最新版本），网络不通才从离线包里取。
 * - 构建产物 assets/xxx-<哈希>.js/css 内容不会变，离线包里有就直接用，省流量。
 * - version.json 永远走网络，「有新版本」提示照常工作。
 * - <audio> 会发 Range 请求，Safari 要求回 206，所以从离线包取音频时按 Range 切片。
 */
const META_CACHE = 'gta-offline-meta';
const PACK_PREFIX = 'gta-offline-pack-';
const SCOPE = self.registration.scope;
const META_URL = SCOPE + '__offline_meta__';
const NAV_TIMEOUT_MS = 6000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function activePack() {
  try {
    const meta = await caches.open(META_CACHE);
    const res = await meta.match(META_URL);
    if (!res) return null;
    const { version } = await res.json();
    const name = PACK_PREFIX + version;
    return (await caches.has(name)) ? caches.open(name) : null;
  } catch {
    return null;
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (v) => (clearTimeout(timer), resolve(v)),
      (e) => (clearTimeout(timer), reject(e)),
    );
  });
}

async function sliceRange(request, response) {
  const range = request.headers.get('range');
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) return response;
  const buf = await response.arrayBuffer();
  const size = buf.byteLength;
  let start;
  let end;
  if (m[1] === '') {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  const headers = new Headers();
  headers.set('Content-Type', response.headers.get('Content-Type') || 'application/octet-stream');
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(buf.slice(start, end + 1), { status: 206, headers });
}

async function fromPack(pack, request, isNav) {
  const key = isNav ? SCOPE + 'index.html' : request.url;
  const hit = await pack.match(key, { ignoreSearch: true });
  return hit ? sliceRange(request, hit) : null;
}

async function handle(request, isNav, immutable) {
  const pack = await activePack();
  if (!pack) return fetch(request);

  if (immutable || !self.navigator.onLine) {
    const hit = await fromPack(pack, request, isNav);
    if (hit) return hit;
  }
  try {
    const net = fetch(request);
    return await (isNav ? withTimeout(net, NAV_TIMEOUT_MS) : net);
  } catch (err) {
    const hit = await fromPack(pack, request, isNav);
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  const path = new URL(request.url).pathname.slice(new URL(SCOPE).pathname.length);
  if (path === 'version.json' || path === 'offline-manifest.json' || path === 'sw.js') return;
  const isNav = request.mode === 'navigate';
  // Vite 的构建产物直接放在 assets/ 下、文件名带哈希；public 里的素材都在 assets/<子目录>/ 里。
  const immutable = /^assets\/[^/]+$/.test(path);
  event.respondWith(handle(request, isNav, immutable));
});
