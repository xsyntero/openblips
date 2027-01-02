// Skills: short instructions an agent reads only when it needs them. Built-in ones are in src/skills, the user's own are copied to the app data.
// The format is the same as in Claude Code: SKILL.md with `name` and `description` at the top. Names of the built-in ones for people are in i18n.ts (the `skills` field).
import fs from 'node:fs';
import path from 'node:path';
import { readSkillInfo } from './legacy-format.ts';
import type { OwnSkill } from './shared/agents.ts';
import type { Failure, Log } from './shared/common.ts';

/** Where a skill from GitHub came from. `license`: null when nothing says under what terms it may be used, '' when it can't be named. */
export interface SkillOrigin { repo: string; path: string; commit: string; license: string | null }
/** What an agent hears about a skill. */
export interface SkillDescription { name: string; description: string | null; custom: boolean; fromWeb?: boolean }
interface Skill { id: string; name: string; description: string; source: { repo: string } | null; addedAt: number; content: string; files: string[] }
type Added = { id: string } | { id?: undefined; reason: string };

const HERE = path.join(import.meta.dirname, 'skills');
export const MAX_FILES = 300, MAX_SIZE = 5e6, MAX_READ = 60000, MAX_OWN = 30;

/** Separates the description at the top of the file from the content. The description may be quoted or wrapped over several lines. */
export function parseSkill(t: string) {
  t = String(t).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); const m = t.match(/^---\n([\s\S]*?)\n---(?:\n|$)/), fields: Record<string, string> = {}; let field: string | null = null;
  for (const l of m?.[1]!.split('\n') ?? []) {
    const k = l.match(/^([\w-]+):\s*(.*)$/);
    if (k) { field = k[1]!.toLowerCase(); fields[field] = /^[>|][+-]?$/.test(k[2]!.trim()) ? '' : k[2]!.trim(); } else if (field && /^\s+\S/.test(l)) fields[field] = `${fields[field]} ${l.trim()}`.trim();
  }
  const clean = (x: string | undefined) => x?.replace(/^(["'])([\s\S]*)\1$/, '$2').replace(/\s+/g, ' ').trim() || null;
  return { name: clean(fields.name), description: clean(fields.description), content: (m ? t.slice(m[0].length) : t).trim() };
}

export const BUILT_IN: Record<string, { description: string | null; content: string }> = Object.fromEntries(fs.readdirSync(HERE).filter(f => f.endsWith('.md')).sort().map(f => { const d = parseSkill(fs.readFileSync(path.join(HERE, f), 'utf8')); return [f.slice(0, -3), { description: d.description, content: d.content }]; }));

/** The files of a folder, relative and without links. Stops when there are too many, before anything is copied. */
function index(folder: string) {
  const files: string[] = []; let size = 0;
  const walk = (where: string) => { for (const e of fs.readdirSync(path.join(folder, where), { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.isSymbolicLink()) continue; const s = where ? `${where}/${e.name}` : e.name;
    if (e.isDirectory()) { if (s.split('/').length < 8) walk(s); } else if (e.isFile()) { files.push(s); size += fs.statSync(path.join(folder, s)).size; }
    if (files.length > MAX_FILES || size > MAX_SIZE) throw Object.assign(new Error('too big'), { reason: 'tooLarge' });
  } };
  walk(''); return files.sort();
}
const MAIN_FILE = /^skill\.md$/i;

export class SkillLibrary {
  declare folder: string; declare log: Log; declare own: Map<string, Skill>;
  constructor(folder: string, log: Log = () => {}) { this.folder = folder; this.log = log; this.own = new Map(); this.load(); }
  load() {
    this.own.clear(); let list: fs.Dirent[] = []; try { list = fs.readdirSync(this.folder, { withFileTypes: true }); } catch { return; }
    for (const e of list) if (e.isDirectory() && /^m-[a-z0-9]{4,12}$/.test(e.name)) try {
      const where = path.join(this.folder, e.name), files = index(where), mainFile = files.find(p => MAIN_FILE.test(p)), d = parseSkill(fs.readFileSync(path.join(where, mainFile!), 'utf8')); let info: { folder?: unknown; addedAt?: unknown; source?: { repo: string } } = {}; try { info = readSkillInfo(JSON.parse(fs.readFileSync(path.join(where, '.info.json'), 'utf8'))); } catch {}
      this.own.set(e.name, { id: e.name, name: (d.name ?? String(info.folder ?? e.name)).slice(0, 60), description: (d.description ?? '').slice(0, 500), source: info.source ?? null, addedAt: Number(info.addedAt) || 0, content: d.content, files: files.filter(p => p !== mainFile) });
    } catch (x) { this.log('skill skipped', e.name, (x as Error).message); }
  }
  /** The user's own skills, without content. `source`: the GitHub repository it came from, or null for a folder on the disk. */
  list(): OwnSkill[] { return [...this.own.values()].sort((a, b) => a.addedAt - b.addedAt).map(({ id, name, description: describe, files, source }) => ({ id, name, description: describe, files: files.length, source: source?.repo ?? null })); }
  known() { return [...Object.keys(BUILT_IN), ...this.own.keys()]; }
  /** Name and description for the agent. */
  description(id: string): SkillDescription | null { const m = this.own.get(id); return m ? { name: m.name, description: m.description || 'The user added this skill without a description.', custom: true, fromWeb: !!m.source } : Object.hasOwn(BUILT_IN, id) ? { name: id, description: BUILT_IN[id]!.description, custom: false } : null; }
  files(id: string) { return this.own.get(id)?.files ?? []; }
  /** The content of a skill or of one of its files. Only what is in the index, so the path cannot leave the folder. */
  text(id: string, file: string | null = null) {
    if (!file) return this.own.get(id)?.content ?? (Object.hasOwn(BUILT_IN, id) ? BUILT_IN[id]!.content : null);
    const p = this.files(id).find(x => x === String(file).replaceAll('\\', '/').replace(/^\.\//, '')); if (!p) return null;
    try { const b = fs.readFileSync(path.join(this.folder, id, p)); return b.includes(0) ? null : b.toString('utf8').slice(0, MAX_READ); } catch { return null; }
  }
  /** Copies a skill from the user's folder. The original is not touched. `origin`: { repo, path, commit, license } of a skill from GitHub. */
  add(source: string, origin: SkillOrigin | null = null): Added {
    if (this.own.size >= MAX_OWN) return { reason: 'tooMany' };
    let files: string[] | undefined, target: string | null = null; try {
      files = index(source); const mainFile = files.find(p => MAIN_FILE.test(p)); if (!mainFile) return { reason: 'fileMissing' };
      if (!parseSkill(fs.readFileSync(path.join(source, mainFile), 'utf8')).content) return { reason: 'empty' };
      let id; do id = `m-${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`; while (fs.existsSync(path.join(this.folder, id)));
      target = path.join(this.folder, id); for (const p of files) { const d = path.join(target, p); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(source, p), d); }
      fs.writeFileSync(path.join(target, '.info.json'), JSON.stringify({ folder: origin ? path.posix.basename(origin.path || origin.repo) : path.basename(source), addedAt: Date.now(), ...(origin && { source: origin }) })); this.load(); return this.own.has(id) ? { id } : { reason: 'error' };
    } catch (e) {
      if ((e as Failure).reason) return { reason: (e as Failure).reason! }; if (!files) return { reason: 'fileMissing' };
      this.log('skill not added', (e as Error).message); if (target) try { this.stash(path.basename(target)); } catch {} return { reason: 'error' };
    }
  }
  /** Adds a downloaded skill: path → bytes. The files wait in a temporary folder until all of them are there. */
  addDownloaded(files: Map<string, Buffer>, origin: SkillOrigin): Added {
    let tmp: string | null = null; try {
      fs.mkdirSync(this.folder, { recursive: true }); tmp = fs.mkdtempSync(path.join(this.folder, '_download-'));
      for (const [p, b] of files) { const d = path.resolve(tmp, p); if (!d.startsWith(tmp + path.sep)) return { reason: 'error' }; fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, b); }
      return this.add(tmp, origin);
    } catch (e) { this.log('downloaded skill not saved', (e as Error).message); return { reason: 'error' }; } finally { if (tmp) try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} }
  }
  /** The user's own skills for a settings backup, with the content of their files. */
  pack() { return [...this.own.keys()].map(id => { const where = path.join(this.folder, id); return { id, files: Object.fromEntries([...index(where), '.info.json'].filter(p => fs.existsSync(path.join(where, p))).map(p => [p, fs.readFileSync(path.join(where, p)).toString('base64')])) }; }); }
  /** Adds skills from a backup. Those already here stay unchanged. */
  unpack(list: ({ id?: unknown; files?: Record<string, string> } | null)[]) {
    for (const s of list.slice(0, MAX_OWN)) try {
      const entries = Object.entries(s?.files ?? {}), where = path.join(this.folder, String(s?.id)); if (!/^m-[a-z0-9]{4,12}$/.test(s?.id as string) || fs.existsSync(where) || this.own.size >= MAX_OWN) continue;
      if (!entries.some(([p]) => MAIN_FILE.test(p)) || entries.length > MAX_FILES + 1 || entries.some(([p, t]) => typeof t !== 'string' || /(^|[\\/])\.\.([\\/]|$)|^[\\/]|[:\x00-\x1f]/.test(p)) || entries.reduce((n, [, t]) => n + t.length, 0) > MAX_SIZE * 1.4) continue;
      for (const [p, t] of entries) { const d = path.join(where, p); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, Buffer.from(t, 'base64')); }
    } catch (e) { this.log('skill not loaded from the backup', (e as Error).message); }
    this.load();
  }
  stash(id: string) { const a = path.join(this.folder, '_archive'); fs.mkdirSync(a, { recursive: true }); fs.renameSync(path.join(this.folder, id), path.join(a, `${id}-${Date.now()}`)); }
  /** Takes a skill off the list. Its files stay in the archive. */
  remove(id: string) { if (!this.own.has(id)) return false; try { this.stash(id); } catch (e) { this.log('skill not removed', (e as Error).message); return false; } this.own.delete(id); return true; }
}
