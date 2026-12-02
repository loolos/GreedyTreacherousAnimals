import { describe, expect, it } from 'vitest';
import { fetchRemoteVersion, hasNewVersion, parseVersion, stripVersionParam, updateUrl } from '../../src/update/version';

describe('new-version check', () => {
  it('reads the version out of version.json', () => {
    expect(parseVersion({ version: 'abc' })).toBe('abc');
    expect(parseVersion({ version: '' })).toBeNull();
    expect(parseVersion({})).toBeNull();
    expect(parseVersion(null)).toBeNull();
    expect(parseVersion('abc')).toBeNull();
  });

  it('only reports a new version when the site has a different one', () => {
    expect(hasNewVersion('a', 'b')).toBe(true);
    expect(hasNewVersion('a', 'a')).toBe(false);
    expect(hasNewVersion('a', null)).toBe(false);
  });

  it('treats network errors and bad responses as no update', async () => {
    const boom = (async () => { throw new Error('offline'); }) as unknown as typeof fetch;
    expect(await fetchRemoteVersion('/x/', boom)).toBeNull();
    const notFound = (async () => new Response('nope', { status: 404 })) as unknown as typeof fetch;
    expect(await fetchRemoteVersion('/x/', notFound)).toBeNull();
    let asked = '';
    const ok = (async (u: string) => { asked = u; return Response.json({ version: 'v2' }); }) as unknown as typeof fetch;
    expect(await fetchRemoteVersion('/x/', ok)).toBe('v2');
    expect(asked).toMatch(/^\/x\/version\.json\?t=\d+$/);
  });

  it('builds a cache-busting reload URL that keeps other params, and cleans it up afterwards', () => {
    const u = updateUrl('https://h.io/G/?chapter=1#a', 'v2');
    expect(u).toBe('https://h.io/G/?chapter=1&v=v2#a');
    expect(stripVersionParam(u)).toBe('https://h.io/G/?chapter=1#a');
    expect(stripVersionParam('https://h.io/G/')).toBeNull();
  });
});
