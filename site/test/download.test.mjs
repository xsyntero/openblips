import test from 'node:test';
import assert from 'node:assert/strict';
import { RELEASES, installerUrl, pickInstaller, platformOf } from '../src/download.js';

const INSTALLER = { name: 'OpenBlips-Setup-0.7.1.exe', browser_download_url: 'U' };
const answer = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 403, json: async () => body });

test('pickInstaller finds the installer among the other files', () => {
  assert.equal(pickInstaller({ assets: [{ name: 'latest.yml', browser_download_url: 'Y' }, { name: 'OpenBlips-Setup-0.7.1.exe.blockmap', browser_download_url: 'B' }, INSTALLER] }), 'U');
});

test('pickInstaller returns null when there is no installer', () => {
  for (const release of [{ assets: [{ name: 'latest.yml' }] }, {}, null, undefined, 'text']) assert.equal(pickInstaller(release), null);
});

test('installerUrl returns the address of the newest installer', async () => {
  let asked;
  const url = await installerUrl({ fetch: async address => { asked = address; return { ok: true, status: 200, json: async () => ({ assets: [INSTALLER] }) }; } });
  assert.equal(url, 'U');
  assert.equal(asked, 'https://api.github.com/repos/OpenBlips/openblips/releases/latest');
});

test('installerUrl falls back to the releases page and never throws', async () => {
  const cases = {
    'rate limit': answer({ message: 'API rate limit exceeded' }, false),
    'release without an installer': answer({ assets: [{ name: 'latest.yml' }] }),
    'answer that is not JSON': async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('no JSON'); } }),
    'no connection': async () => { throw new TypeError('Failed to fetch'); },
    'fetch that throws at once': () => { throw new Error('blocked'); },
  };
  for (const [name, fetch] of Object.entries(cases)) assert.equal(await installerUrl({ fetch }), RELEASES, name);
});

test('installerUrl does not wait for an answer that never comes', async () => {
  const never = () => new Promise(() => {});
  for (const fetch of [never, async () => ({ ok: true, status: 200, json: never })]) {
    const start = performance.now();
    assert.equal(await installerUrl({ fetch, timeoutMs: 20 }), RELEASES);
    assert.ok(performance.now() - start < 200);
  }
});

test('platformOf tells computers from phones', () => {
  const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15';
  assert.equal(platformOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), 'phone');
  assert.equal(platformOf('Mozilla/5.0 (Linux; Android 15; Pixel 9)', 5), 'phone');
  assert.equal(platformOf(MAC, 5), 'phone', 'an iPad says it is a Mac');
  assert.equal(platformOf(MAC, 0), 'mac');
  assert.equal(platformOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 0), 'windows');
  assert.equal(platformOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10), 'windows', 'a laptop with a touch screen');
  assert.equal(platformOf('Mozilla/5.0 (X11; Linux x86_64)', 0), 'linux');
});
