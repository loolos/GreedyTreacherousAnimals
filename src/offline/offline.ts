import { useSyncExternalStore } from 'react';
import { parseManifest, planDownload, totalBytes, type OfflineFile, type OfflineManifest } from './manifest';

/**
 * 离线下载：把整个游戏（代码、图片、音乐、音效）存进浏览器的 Cache Storage，
 * 再注册 public/sw.js，断网时由它从缓存里把游戏端出来。
 *
 * 更新：网站发了新版本后，只要有网打开游戏，就自动把离线包更新到新版本
 * （内容没变的文件从旧包里拷，只下载变了的），下载完才切换，中途断网旧包照样能玩。
 */

export type OfflineState =
  | { readonly kind: 'checking' }
  | { readonly kind: 'unsupported' }
  | { readonly kind: 'none'; readonly total: number | null }
  | { readonly kind: 'downloading'; readonly done: number; readonly total: number; readonly update: boolean }
  | { readonly kind: 'ready'; readonly version: string }
  | { readonly kind: 'error'; readonly reason: 'quota' | 'network'; readonly hasPack: boolean };

const META_CACHE = 'gta-offline-meta';
const PACK_PREFIX = 'gta-offline-pack-';
const CONCURRENCY = 4;
const BASE = import.meta.env.BASE_URL;

interface Meta {
  readonly version: string;
  readonly manifest: OfflineManifest;
}

let state: OfflineState = { kind: 'checking' };
const listeners = new Set<() => void>();
let running: Promise<void> | null = null;
let started = false;

function set(next: OfflineState): void {
  state = next;
  for (const fn of listeners) fn();
}

export const getOfflineState = (): OfflineState => state;

export function useOffline(): OfflineState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getOfflineState,
    getOfflineState,
  );
}

function supported(): boolean {
  if (import.meta.env.DEV) return false; // 开发服务器上没有构建产物可存
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    'caches' in window &&
    'serviceWorker' in navigator
  );
}

const absUrl = (path: string): string => new URL(BASE + path, location.href).href;
const metaUrl = (): string => absUrl('__offline_meta__');

async function readMeta(): Promise<Meta | null> {
  try {
    const res = await (await caches.open(META_CACHE)).match(metaUrl());
    if (!res) return null;
    const raw = (await res.json()) as { version?: unknown; manifest?: unknown };
    const manifest = parseManifest(raw.manifest);
    if (!manifest || typeof raw.version !== 'string') return null;
    if (!(await caches.has(PACK_PREFIX + raw.version))) return null;
    return { version: raw.version, manifest };
  } catch {
    return null;
  }
}

async function fetchManifest(): Promise<OfflineManifest | null> {
  try {
    const res = await fetch(`${BASE}offline-manifest.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return parseManifest(await res.json());
  } catch {
    return null;
  }
}

async function registerWorker(): Promise<void> {
  const reg = await navigator.serviceWorker.register(`${BASE}sw.js`, { scope: BASE });
  // 等它接管页面（新装的会 skipWaiting + clients.claim），最多等 10 秒，不影响下载本身。
  if (!reg.active) {
    await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 10_000))]);
  }
}

const isQuota = (e: unknown): boolean =>
  e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);

/**
 * 游戏启动时调用一次：读出离线包状态；已有离线包且网站上有新版本时，在后台自动更新它。
 */
export function initOffline(): void {
  if (started) return;
  started = true;
  if (!supported()) {
    set({ kind: 'unsupported' });
    return;
  }
  void (async () => {
    const meta = await readMeta();
    if (!meta) {
      set({ kind: 'none', total: null });
      return;
    }
    set({ kind: 'ready', version: meta.version });
    registerWorker().catch(() => undefined); // 顺便让浏览器检查 sw.js 有没有更新
    if (!navigator.onLine) return;
    const remote = await fetchManifest();
    if (remote && remote.version !== meta.version) void downloadOffline();
  })();
}

/** 菜单打开时调用：还没下载过的话，先查一下离线包有多大，好显示在按钮上。 */
export async function loadOfflineSize(): Promise<void> {
  if (state.kind !== 'none' || state.total !== null) return;
  const m = await fetchManifest();
  if (m && state.kind === 'none') set({ kind: 'none', total: totalBytes(m.files) });
}

/** 下载（或更新）离线包。进行中再调用会等同一次下载。 */
export function downloadOffline(): Promise<void> {
  if (!supported()) return Promise.resolve();
  running ??= run().finally(() => {
    running = null;
  });
  return running;
}

async function run(): Promise<void> {
  const prev = await readMeta();
  const hasPack = prev !== null;
  try {
    await registerWorker();
    void navigator.storage?.persist?.().catch(() => false); // 请浏览器别在空间紧张时清掉它

    const manifest = await fetchManifest();
    if (!manifest) throw new Error('manifest');
    if (prev && prev.version === manifest.version) {
      set({ kind: 'ready', version: prev.version });
      return;
    }

    const total = totalBytes(manifest.files);
    let done = 0;
    const progress = (n: number) => {
      done += n;
      set({ kind: 'downloading', done: Math.min(done, total), total, update: hasPack });
    };
    progress(0);

    const pack = await caches.open(PACK_PREFIX + manifest.version);
    const oldPack = prev ? await caches.open(PACK_PREFIX + prev.version) : null;
    const plan = planDownload(manifest, prev?.manifest ?? null);
    const toFetch: OfflineFile[] = [...plan.fetch];

    for (const f of plan.reuse) {
      const url = absUrl(f.path);
      const old = await oldPack?.match(url);
      if (old) {
        await pack.put(url, old);
        progress(f.size);
      } else toFetch.push(f);
    }

    // 上次下到一半断了的话，已经存好的文件不用再下。
    const queue: OfflineFile[] = [];
    for (const f of toFetch) {
      if (await pack.match(absUrl(f.path))) progress(f.size);
      else queue.push(f);
    }

    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        const url = absUrl(f.path);
        const res = await fetch(url, { cache: 'reload' });
        if (!res.ok) throw new Error(`${res.status} ${f.path}`);
        await pack.put(url, res);
        progress(f.size);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));

    // 全部存好了才切换到新包，再删掉旧包。
    const meta: Meta = { version: manifest.version, manifest };
    await (await caches.open(META_CACHE)).put(
      metaUrl(),
      new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }),
    );
    for (const name of await caches.keys()) {
      if (name.startsWith(PACK_PREFIX) && name !== PACK_PREFIX + manifest.version) await caches.delete(name);
    }
    set({ kind: 'ready', version: manifest.version });
  } catch (e) {
    set({ kind: 'error', reason: isQuota(e) ? 'quota' : 'network', hasPack });
  }
}

/** 删掉离线包并注销 service worker，回到「未下载」。 */
export async function removeOffline(): Promise<void> {
  if (running) await running.catch(() => undefined);
  try {
    for (const name of await caches.keys()) {
      if (name === META_CACHE || name.startsWith(PACK_PREFIX)) await caches.delete(name);
    }
    for (const reg of await navigator.serviceWorker.getRegistrations()) {
      if (reg.scope === absUrl('')) await reg.unregister();
    }
  } finally {
    set({ kind: 'none', total: null });
    void loadOfflineSize();
  }
}
