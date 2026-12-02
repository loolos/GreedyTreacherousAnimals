/**
 * 新版本检测：构建时把版本号写进代码（__APP_VERSION__）并输出 version.json，
 * 游戏运行时定期去取 version.json，和自己的版本号不一样就说明网站上有新版本了。
 */

declare const __APP_VERSION__: string;

/** 当前这份代码的版本号；开发服务器上是 'dev'。 */
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

/** 从 version.json 的内容里读出版本号，格式不对返回 null。 */
export function parseVersion(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = (raw as { version?: unknown }).version;
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null;
}

/** 网站上的版本和自己不同（且读得到）就算有新版本。 */
export function hasNewVersion(current: string, remote: string | null): boolean {
  return remote !== null && remote !== current;
}

/** 取网站上的最新版本号；网络不通或文件不对时返回 null（当作没有新版本）。 */
export async function fetchRemoteVersion(baseUrl: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  try {
    const res = await fetchImpl(`${baseUrl}version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return parseVersion(await res.json());
  } catch {
    return null;
  }
}

/** 更新用的地址：带上新版本号，绕过手机浏览器对 index.html 的缓存；其余参数原样保留。 */
export function updateUrl(href: string, version: string): string {
  const url = new URL(href);
  url.searchParams.set('v', version);
  return url.toString();
}

/** 更新后地址栏里的 ?v=… 没用了，去掉它，原样保留别的参数。 */
export function stripVersionParam(href: string): string | null {
  const url = new URL(href);
  if (!url.searchParams.has('v')) return null;
  url.searchParams.delete('v');
  return url.toString();
}
