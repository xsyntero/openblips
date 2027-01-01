// Finding the installer. Its file name has the version in it, so there is no fixed link: GitHub is asked for the newest release.
export const RELEASES = 'https://github.com/OpenBlips/openblips/releases/latest';
const API = 'https://api.github.com/repos/OpenBlips/openblips/releases/latest';

/** The address of the installer in a release from the GitHub API, or null when the release doesn't have one (yet). */
export const pickInstaller = release => release?.assets?.find(a => /^OpenBlips-Setup-.+\.exe$/.test(a.name))?.browser_download_url ?? null;

/** Never throws and never takes longer than the timeout: when anything goes wrong, the releases page still has the file. */
export const installerUrl = async ({ fetch = globalThis.fetch, timeoutMs = 2000 } = {}) => {
  let timer;
  const ask = async () => { const response = await fetch(API); return response.ok ? pickInstaller(await response.json()) : null; };
  const timeout = new Promise(resolve => { timer = setTimeout(resolve, timeoutMs, null); });
  try { return await Promise.race([ask(), timeout]) ?? RELEASES; }
  catch { return RELEASES; }
  finally { clearTimeout(timer); }
};

/** 'windows' | 'mac' | 'linux' | 'phone'. An iPad introduces itself as a Mac, only the touch points give it away. */
export const platformOf = (userAgent, maxTouchPoints = 0) => {
  if (/iPhone|iPad|iPod|Android/i.test(userAgent)) return 'phone';
  if (/Macintosh/.test(userAgent)) return maxTouchPoints > 1 ? 'phone' : 'mac';
  return /Windows/.test(userAgent) ? 'windows' : 'linux';
};
