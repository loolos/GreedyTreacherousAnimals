/**
 * 离线包清单（构建时由 vite.config.ts 写出 offline-manifest.json）：
 * 版本号 + dist 里每个文件的路径、大小和内容哈希。这里只放纯函数，方便单元测试。
 */

export interface OfflineFile {
  readonly path: string;
  readonly size: number;
  readonly hash: string;
}

export interface OfflineManifest {
  readonly version: string;
  readonly files: readonly OfflineFile[];
}

/** 读清单，格式不对返回 null。 */
export function parseManifest(raw: unknown): OfflineManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const { version, files } = raw as { version?: unknown; files?: unknown };
  if (typeof version !== 'string' || version === '' || !Array.isArray(files)) return null;
  const out: OfflineFile[] = [];
  for (const f of files) {
    if (!f || typeof f !== 'object') return null;
    const { path, size, hash } = f as { path?: unknown; size?: unknown; hash?: unknown };
    if (typeof path !== 'string' || path === '' || path.startsWith('/') || path.includes('..')) return null;
    if (typeof size !== 'number' || !Number.isFinite(size) || size < 0) return null;
    if (typeof hash !== 'string') return null;
    out.push({ path, size, hash });
  }
  return { version, files: out };
}

export const totalBytes = (files: readonly OfflineFile[]): number => files.reduce((n, f) => n + f.size, 0);

/**
 * 更新离线包时，内容没变的文件（路径和哈希都一样）直接从旧包里拷，只下载变了的。
 */
export function planDownload(
  next: OfflineManifest,
  prev: OfflineManifest | null,
): { readonly reuse: readonly OfflineFile[]; readonly fetch: readonly OfflineFile[] } {
  const old = new Map((prev?.files ?? []).map((f) => [f.path, f.hash]));
  const reuse: OfflineFile[] = [];
  const fetch: OfflineFile[] = [];
  for (const f of next.files) (old.get(f.path) === f.hash && f.hash !== '' ? reuse : fetch).push(f);
  return { reuse, fetch };
}

/** 显示用的大小：「12.3 MB」。 */
export function formatMB(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} MB`;
}
