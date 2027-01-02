// Publishes a new version: builds the installer, checks it and puts it on GitHub Releases. Installed apps then download it themselves.
// npm run release -- --notes="What's new"      First raise "version" in package.json.
// --check   only checks, publishes nothing      --ready   does not build, takes what is in the release folder
import { execFileSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.join(import.meta.dirname, '..'), json = (p: string) => JSON.parse(fs.readFileSync(path.join(HERE, p), 'utf8'));
const option = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), exists = (n: string) => process.argv.includes(`--${n}`);
const stop: (t: string) => never = t => { console.error(`\nNot releasing: ${t}`); process.exit(1); };
const gh = (...a: string[]) => execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
/** A command that ended with an error, with what it printed. */
type Failed = Error & { status?: number | null; code?: string; stdout?: string; stderr?: string };
/** Everything gh said, without the stack of this script. */
const message = (e: Failed) => [`gh ended with code ${e.status ?? e.code}.`, e.stderr, e.stdout].map(x => String(x ?? '').trim()).filter(Boolean).join('\n');
const newer = (a: string, b: string) => { const [x, y] = [a, b].map(w => w.split('.').map(Number)) as [number[], number[]]; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i]! > y[i]!; return false; };

const { version } = json('package.json'), { publish, directories } = json('electron-builder.json'), tag = `v${version}`;
if (!/^\d+\.\d+\.\d+$/.test(version)) stop(`the version number "${version}" must look like 1.2.3.`);
if (publish?.provider !== 'github' || !publish.owner || !publish.repo) stop('electron-builder.json has no repository address (the "publish" field).');
if (publish.token) stop('the "publish" field holds a token. Everyone who downloads the app would get it. Remove it.');
const repo = `${publish.owner}/${publish.repo}`;

let info; try { info = JSON.parse(gh('repo', 'view', repo, '--json', 'visibility')); } catch { stop(`can't see the repository ${repo}. Check "gh auth status".`); }
if (info.visibility !== 'PUBLIC') stop(`the repository ${repo} is not public, so the apps can't download updates from it.`);
const released = (JSON.parse(gh('release', 'list', '-R', repo, '--limit', '100', '--json', 'tagName')) as { tagName: string }[]).map(r => r.tagName);
if (released.includes(tag)) stop(`version ${version} is already released. Raise "version" in package.json.`);
const higher = released.map(t => t.replace(/^v/, '')).find(w => /^\d+\.\d+\.\d+$/.test(w) && !newer(version, w));
if (higher) stop(`the released version is ${higher}, and this one is ${version}. The apps would not download it.`);

// The release number must point to exactly the code the installer was built from.
const git = (...a: string[]) => execFileSync('git', a, { cwd: HERE, encoding: 'utf8' }).trim();
if (git('status', '--porcelain')) stop('there are changes that are not committed.');
git('fetch', '-q', 'origin');
if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) stop('the code on GitHub differs from the code on disk. Run git push.');

if (!exists('ready')) execSync('npm run dist', { cwd: HERE, stdio: 'inherit' });
const release = path.join(HERE, option('folder') ?? directories.output), yml = path.join(release, 'latest.yml');
if (!fs.existsSync(yml)) stop(`missing file ${yml}.`);
const ymlDescription = fs.readFileSync(yml, 'utf8'), field = (n: string) => ymlDescription.match(new RegExp(`^${n}: (.+)$`, 'm'))?.[1]!.replace(/^'|'$/g, '');
if (field('version') !== version) stop(`latest.yml describes version ${field('version')}, but package.json has ${version}.`);
const installer = path.join(release, field('path')!);
if (!fs.existsSync(installer)) stop(`missing installer ${installer}.`);
if (createHash('sha512').update(fs.readFileSync(installer)).digest('base64') !== field('sha512')) stop('the checksum of the installer does not match latest.yml.');
console.log(`\nVersion ${version}: ${path.basename(installer)}, ${Math.round(fs.statSync(installer).size / 1e6)} MB, the checksum matches.`);
if (exists('check')) { console.log('This was only a check, nothing was published.'); process.exit(0); }

// A draft first: apps see the release only once both files are in place.
try { gh('release', 'create', tag, installer, yml, '-R', repo, '--draft', '--title', version, '--notes', option('notes') ?? `Version ${version}`); }
catch (e) { stop(`the draft was not finished, the apps don't see it. ${message(e as Failed)}\nLook at https://github.com/${repo}/releases before the next try.`); }
try { gh('release', 'edit', tag, '-R', repo, '--draft=false', '--latest'); }
catch (e) { stop(`the draft ${tag} has both files, but it was not published. ${message(e as Failed)}\nCheck the draft, then publish it: gh release edit ${tag} -R ${repo} --draft=false --latest`); }
console.log(`Released: https://github.com/${repo}/releases/tag/${tag}`);
