import { describe, expect, it } from 'vitest';
import { formatMB, parseManifest, planDownload, totalBytes } from '../../src/offline/manifest';

const m = (version: string, files: [string, number, string][]) => ({
  version,
  files: files.map(([path, size, hash]) => ({ path, size, hash })),
});

describe('offline manifest', () => {
  it('reads a well-formed manifest', () => {
    const raw = m('abc', [['index.html', 10, 'h1'], ['assets/music/01.mp3', 2000, 'h2']]);
    expect(parseManifest(raw)).toEqual(raw);
    expect(totalBytes(parseManifest(raw)!.files)).toBe(2010);
  });

  it('rejects broken or unsafe manifests', () => {
    expect(parseManifest(null)).toBeNull();
    expect(parseManifest({ version: '', files: [] })).toBeNull();
    expect(parseManifest({ version: 'v', files: 'x' })).toBeNull();
    expect(parseManifest(m('v', [['/etc/passwd', 1, 'h']]))).toBeNull();
    expect(parseManifest(m('v', [['../x', 1, 'h']]))).toBeNull();
    expect(parseManifest({ version: 'v', files: [{ path: 'a', size: -1, hash: 'h' }] })).toBeNull();
  });

  it('an update re-downloads only files whose content changed', () => {
    const prev = m('v1', [['index.html', 1, 'a'], ['assets/x.png', 5, 'same'], ['assets/gone.png', 3, 'g']]);
    const next = m('v2', [['index.html', 1, 'b'], ['assets/x.png', 5, 'same'], ['assets/new.png', 7, 'n']]);
    const plan = planDownload(next, prev);
    expect(plan.reuse.map((f) => f.path)).toEqual(['assets/x.png']);
    expect(plan.fetch.map((f) => f.path)).toEqual(['index.html', 'assets/new.png']);
  });

  it('a first download fetches everything', () => {
    const next = m('v1', [['index.html', 1, 'a'], ['b', 2, 'b']]);
    expect(planDownload(next, null).fetch).toHaveLength(2);
  });

  it('formats sizes for the button', () => {
    expect(formatMB(33 * 1024 * 1024)).toBe('33 MB');
    expect(formatMB(1.25 * 1024 * 1024)).toBe('1.3 MB');
  });
});
