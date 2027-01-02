// A skill from a GitHub link: finds the skills in a repository and downloads the text files of the chosen one. Nothing is saved here; SkillLibrary does that after the user agrees.
// It works without signing in. GitHub counts only questions to its API (60 an hour for one address), so there are two per link and the files come from another server.
import { parseSkill, MAX_FILES, MAX_SIZE } from './skills.ts';

import type { Failure } from './shared/common.ts';

/** The part of `fetch` used here, so that Electron's own and a pretend one in tests both fit. */
export type Fetch = (url: string, options: { headers: Record<string, string>; credentials: 'omit'; signal: AbortSignal }) => Promise<Response>;
interface RepoFile { path: string; size: number }
/** GitHub's list of files in a repository. */
interface Tree { tree?: (RepoFile & { type: string; mode: string; sha: string })[]; truncated?: boolean }
/** A skill found behind a link. `text` is the whole SKILL.md, `main` its name, `licenseText` the license of the repository when the skill has none of its own. */
export interface FoundSkill { path: string; name: string; description: string; content: string; text: string; main: string; files: RepoFile[]; license: string | null; licenseText?: string; programs: number; skipped: number; tooLarge: boolean }
export interface FoundSkills { repo: string; commit: string; skills: FoundSkill[] }

const API = 'https://api.github.com/repos', RAW = 'https://raw.githubusercontent.com', WAIT = 20_000, AT_ONCE = 8, MAX_MAIN = 2e5;
export const MAX_FOUND = 30;
const TEXT = /\.(md|markdown|mdx|txt|json|ya?ml|csv|tsv|css|html?|svg)$/i, LICENSE = /^(licen[cs]e|copying|notice)(\.(md|txt))?$/i, MAIN = /(^|\/)skill\.md$/i;
const PROGRAM = /\.(m?js|cjs|jsx|tsx?|py|ps1|psm1|sh|bash|cmd|bat|exe|dll|com|msi|vbs|rb|pl|php|lua|go|rs|java|jar|swift|wasm|node|so|dylib)$/i;
const fail = (reason: string, more: Pick<Failure, 'when' | 'status'> = {}): Failure => Object.assign(new Error(reason), { reason, ...more });

/** Reads a link to a repository, a folder or a SKILL.md file. `rest` is the branch followed by the path: only GitHub knows where one ends and the other begins. */
export function parseLink(text: unknown) {
  let t = String(text ?? '').trim(); if (/^[\w-]+\/[\w.-]+$/.test(t)) t = `https://github.com/${t}`; else if (/^(www\.)?github\.com\//i.test(t)) t = `https://${t}`;
  let u: URL, parts: string[]; try { u = new URL(t); parts = u.pathname.split('/').filter(Boolean).map(decodeURIComponent); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || !/^(www\.)?github\.com$/i.test(u.hostname) || u.port) return null;
  const [owner, name, kind, ...rest] = parts, repo = name?.replace(/\.git$/i, '');
  if (!/^[\w-]{1,39}$/.test(owner ?? '') || !/^[\w.-]{1,100}$/.test(repo ?? '') || /^\.+$/.test(repo!) || rest.some(x => !x || /^\.+$|[\\/\x00-\x1f]/.test(x))) return null;
  if (kind && !(['tree', 'blob'].includes(kind) && rest.length)) return null;
  if (kind === 'blob') { if (!/^skill\.md$/i.test(rest.at(-1)!) || rest.length < 2) return null; rest.pop(); }
  return { owner: owner!, repo: repo!, rest: kind ? rest : [] };
}

/** A name that Windows can save and that stays inside the folder. */
const safeName = (p: string) => p.split('/').every(x => x && !x.startsWith('.') && x !== 'node_modules' && !/[<>:"|?*\\\x00-\x1f]|[. ]$/.test(x) && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(x));
const address = (p: string) => p.split('/').map(encodeURIComponent).join('/');
const folderOf = (p: string) => p.slice(0, p.lastIndexOf('/') + 1);

async function ask(fetch: Fetch, url: string, headers: Record<string, string> = {}) {
  let r: Response; try { r = await fetch(url, { headers, credentials: 'omit', signal: AbortSignal.timeout(WAIT) }); } catch { throw fail('offline'); }
  if (r.ok) return r;
  if (r.status === 429 || (r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || r.headers.get('retry-after')))) {
    const after = Number(r.headers.get('retry-after')), reset = Number(r.headers.get('x-ratelimit-reset')); throw fail('limited', { when: after ? Date.now() + after * 1000 : reset ? reset * 1000 : null });
  }
  throw r.status >= 500 ? fail('offline') : fail('notFound', { status: r.status });
}
const reading = async <R>(f: () => Promise<R>) => { try { return await f(); } catch (e) { throw (e as Failure).reason ? e : fail('offline'); } };     // the connection may also break while the answer is coming
/** Runs at most a few downloads at once. The first error ends them all. */
async function each<A, B>(list: A[], f: (x: A) => Promise<B>) { const out: B[] = []; let n = 0, broken = false; await Promise.all(Array.from({ length: Math.min(AT_ONCE, list.length) }, async () => { while (n < list.length && !broken) { const i = n++; try { out[i] = await f(list[i]!); } catch (e) { broken = true; throw e; } } })); return out; }

/** A license named for people. Null when nothing says under what terms the skill may be used, '' when there is a license we can't name. */
export function licenseName(t: string | null | undefined): string | null {
  if (!t?.trim()) return null; const h = t.slice(0, 1500).replace(/\s+/g, ' ');
  return ([[/apache license,? version 2/i, 'Apache 2.0'], [/gnu affero/i, 'AGPL'], [/gnu lesser/i, 'LGPL'], [/gnu general public/i, 'GPL'], [/mozilla public license/i, 'MPL 2.0'], [/redistribution and use in source and binary/i, 'BSD'], [/\bMIT License\b|permission is hereby granted, free of charge/i, 'MIT'], [/\bISC License\b/i, 'ISC'], [/cc0 1\.0|creative commons zero/i, 'CC0'], [/this is free and unencumbered software/i, 'Unlicense']] as [RegExp, string][]).find(([r]) => r.test(h))?.[1] ?? '';
}

/** What the link leads to. Returns the skills with their descriptions and everything needed to download one later, always from the same version. */
export async function findSkills(link: unknown, fetch: Fetch): Promise<FoundSkills> {
  const l = parseLink(link); if (!l) throw fail('badLink');
  const base = `${API}/${l.owner}/${l.repo}`; let sha: string | null = null, folder = '';
  // A branch may have "/" in its name, so the shortest one that exists wins.
  for (let n = Math.min(1, l.rest.length); n <= Math.min(3, l.rest.length) && !sha; n++) try { sha = (await reading(async () => (await ask(fetch, `${base}/commits/${address(l.rest.slice(0, n).join('/') || 'HEAD')}`, { accept: 'application/vnd.github.sha' })).text())).trim(); folder = l.rest.slice(n).join('/'); }
  catch (e) { if ((e as Failure).status === 409) throw fail('noSkill'); if ((e as Failure).status !== 422) throw e; }
  if (!/^[0-9a-f]{40,64}$/.test(sha ?? '')) throw fail('notFound');
  const tree: Tree | null = await reading(async () => (await ask(fetch, `${base}/git/trees/${sha}${folder ? `:${address(folder)}` : ''}?recursive=1`, { accept: 'application/vnd.github+json' })).json() as Promise<Tree | null>), inside = folder ? `${folder}/` : '';
  if (!Array.isArray(tree?.tree)) throw fail('offline'); if (tree.truncated) throw fail('hugeRepo');
  const files = tree.tree.filter(x => x.type === 'blob' && x.mode !== '120000' && typeof x.path === 'string'), raw = (p: string) => `${RAW}/${l.owner}/${l.repo}/${sha}/${address(p)}`;
  // Usual places first. Elsewhere there are often copies and examples for tests.
  const all = files.filter(x => MAIN.test(x.path) && x.size > 0 && x.size <= MAX_MAIN), usual = all.filter(x => !x.path.includes('/') || /^(skills|\.claude\/skills|\.agents\/skills)\//.test(x.path)), seen = new Set();
  const found = (usual.length ? usual : all).sort((a, b) => a.path.split('/').length - b.path.split('/').length || (a.path < b.path ? -1 : 1)).filter(x => !seen.has(x.sha) && seen.add(x.sha)).slice(0, MAX_FOUND); if (!found.length) throw fail('noSkill');
  const words = (url: string) => reading(async () => (await ask(fetch, url)).text()), general = files.find(x => !folder && LICENSE.test(x.path) && !/^notice/i.test(x.path));
  const ofRepo = general ? await words(raw(general.path)) : folder ? await words(raw('LICENSE')).catch(e => { if ((e as Failure).reason !== 'notFound') throw e; return ''; }) : '';
  const skills = (await each(found, async m => {
    const own = folderOf(m.path), text = await words(raw(inside + m.path)), d = parseSkill(text); if (!d.content) return null;
    const mine = files.filter(x => x.path.startsWith(own)).map(x => ({ path: x.path.slice(own.length), size: x.size })).filter(x => x.path.split('/').length < 9 && !x.path.split('/').some(y => y.startsWith('.') || y === 'node_modules'));
    const names = new Set<string>(), kept = mine.filter(x => (TEXT.test(x.path) || LICENSE.test(x.path.split('/').at(-1)!)) && safeName(x.path) && !names.has(x.path.toLowerCase()) && names.add(x.path.toLowerCase())), size = kept.reduce((n, x) => n + x.size, 0);
    const license = kept.find(x => LICENSE.test(x.path) && !/^notice/i.test(x.path)), licenseText = license ? await words(raw(inside + own + license.path)) : ofRepo, field = text.match(/^---\r?\n[\s\S]*?^license:[ \t]*["']?([^\r\n"']{1,60})/im)?.[1]!.trim();
    return { path: (inside + own).replace(/\/$/, ''), name: (d.name ?? own.split('/').at(-2) ?? folder.split('/').at(-1) ?? '').slice(0, 60) || l.repo, description: (d.description ?? '').slice(0, 500), content: d.content, text, main: m.path.slice(own.length), files: kept, license: licenseName(licenseText) || field || licenseName(licenseText), ...(!license && ofRepo.trim() && { licenseText: ofRepo }), programs: mine.filter(x => PROGRAM.test(x.path)).length, skipped: mine.length - kept.length, tooLarge: kept.length + 1 > MAX_FILES || size > MAX_SIZE };
  })).filter(Boolean) as FoundSkill[]; if (!skills.length) throw fail('empty');
  return { repo: `${l.owner}/${l.repo}`, commit: sha!, skills };
}

/** Downloads the files of one skill found earlier: path → bytes. Either all of them or an error. */
export async function downloadSkill({ repo, commit }: Pick<FoundSkills, 'repo' | 'commit'>, skill: FoundSkill, fetch: Fetch) {
  if (skill.tooLarge) throw fail('tooLarge');
  const out = new Map([[skill.main, Buffer.from(skill.text)]]), where = skill.path ? `${skill.path}/` : ''; let size = 0;
  await each(skill.files.filter(x => x.path !== skill.main), async x => {
    const b = await reading(async () => Buffer.from(await (await ask(fetch, `${RAW}/${repo}/${commit}/${address(where + x.path)}`)).arrayBuffer())); size += b.length; if (size > MAX_SIZE) throw fail('tooLarge'); out.set(x.path, b);
  });
  if (skill.licenseText) out.set('LICENSE.txt', Buffer.from(skill.licenseText));     // the terms usually require keeping it with a copy
  return out;
}
