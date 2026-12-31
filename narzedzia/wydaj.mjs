// Wydaje nową wersję: buduje instalator, sprawdza go i wystawia na GitHub Releases. Zainstalowane aplikacje same ją potem pobiorą.
// npm run wydaj -- --opis="Co nowego"      Najpierw podnieś "version" w package.json.
// --sprawdz   tylko sprawdza, niczego nie wystawia      --gotowe   nie buduje, bierze to, co leży w folderze wydania
import { execFileSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const TU = path.join(import.meta.dirname, '..'), json = p => JSON.parse(fs.readFileSync(path.join(TU, p), 'utf8'));
const opcja = n => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), jest = n => process.argv.includes(`--${n}`);
const stop = t => { console.error(`\nNie wydaję: ${t}`); process.exit(1); };
const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const nowsza = (a, b) => { const [x, y] = [a, b].map(w => w.split('.').map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

const { version } = json('package.json'), { publish, directories } = json('electron-builder.json'), tag = `v${version}`;
if (!/^\d+\.\d+\.\d+$/.test(version)) stop(`numer wersji „${version}” musi mieć postać 1.2.3.`);
if (publish?.provider !== 'github' || !publish.owner || !publish.repo) stop('w electron-builder.json nie ma adresu repozytorium (pole "publish").');
if (publish.token) stop('w polu "publish" jest token. Trafiłby do każdego, kto pobierze aplikację. Usuń go.');
const repo = `${publish.owner}/${publish.repo}`;

let info; try { info = JSON.parse(gh('repo', 'view', repo, '--json', 'visibility')); } catch { stop(`nie widzę repozytorium ${repo}. Sprawdź „gh auth status”.`); }
if (info.visibility !== 'PUBLIC') stop(`repozytorium ${repo} nie jest publiczne, więc aplikacje nie pobiorą z niego aktualizacji.`);
const wydane = JSON.parse(gh('release', 'list', '-R', repo, '--limit', '100', '--json', 'tagName')).map(r => r.tagName);
if (wydane.includes(tag)) stop(`wersja ${version} jest już wydana. Podnieś "version" w package.json.`);
const wyzsza = wydane.map(t => t.replace(/^v/, '')).find(w => /^\d+\.\d+\.\d+$/.test(w) && !nowsza(version, w));
if (wyzsza) stop(`wydana jest już wersja ${wyzsza}, a ta ma numer ${version}. Aplikacje by jej nie pobrały.`);

// Numer wydania ma wskazywać dokładnie ten kod, z którego powstał instalator.
const git = (...a) => execFileSync('git', a, { cwd: TU, encoding: 'utf8' }).trim();
if (git('status', '--porcelain')) stop('są zmiany, których nie ma w commicie.');
git('fetch', '-q', 'origin');
if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) stop('kod na GitHubie różni się od tego na dysku. Zrób git push.');

if (!jest('gotowe')) execSync('npm run instalator', { cwd: TU, stdio: 'inherit' });
const wydanie = path.join(TU, opcja('folder') ?? directories.output), yml = path.join(wydanie, 'latest.yml');
if (!fs.existsSync(yml)) stop(`brakuje pliku ${yml}.`);
const opisYml = fs.readFileSync(yml, 'utf8'), pole = n => opisYml.match(new RegExp(`^${n}: (.+)$`, 'm'))?.[1].replace(/^'|'$/g, '');
if (pole('version') !== version) stop(`latest.yml opisuje wersję ${pole('version')}, a w package.json jest ${version}.`);
const instalator = path.join(wydanie, pole('path'));
if (!fs.existsSync(instalator)) stop(`brakuje instalatora ${instalator}.`);
if (createHash('sha512').update(fs.readFileSync(instalator)).digest('base64') !== pole('sha512')) stop('suma kontrolna instalatora nie zgadza się z latest.yml.');
console.log(`\nWersja ${version}: ${path.basename(instalator)}, ${Math.round(fs.statSync(instalator).size / 1e6)} MB, suma kontrolna się zgadza.`);
if (jest('sprawdz')) { console.log('Tylko sprawdzałem, niczego nie wystawiłem.'); process.exit(0); }

// Szkic najpierw: aplikacje zobaczą wydanie dopiero wtedy, gdy oba pliki będą już na miejscu.
gh('release', 'create', tag, instalator, yml, '-R', repo, '--draft', '--title', version, '--notes', opcja('opis') ?? `Wersja ${version}`);
gh('release', 'edit', tag, '-R', repo, '--draft=false', '--latest');
console.log(`Wydane: https://github.com/${repo}/releases/tag/${tag}`);
