// Główny proces: okno, foldery projektów i połączenie interfejsu z silnikiem zespołu.
import { app, BrowserWindow, ipcMain, powerSaveBlocker, protocol, screen, session, shell, nativeTheme, dialog, Notification } from 'electron';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Zespol, wFolderze } from './team.mjs';
import { Przegladarka } from './browser.mjs';
import { Magazyn } from './storage.mjs';
import { Archiwum } from './archive.mjs';
import { Wersje } from './versions.mjs';
import { wskaz, przerwijWskazywanie } from './element-picker.mjs';
import { zapiszZdjecia } from './photos.mjs';
import { zapiszPliki } from './attachments.mjs';
import { fragment } from './search.mjs';
import { obejrzyj, skopiuj } from './folder.mjs';
import { doZrobienia } from './routines.mjs';
import { zapiszZip } from './zip.mjs';
import { Agenci, TRYBY } from './agents.mjs';
import { Umiejetnosci } from './skills.mjs';
import { Modele } from './models.mjs';
import { zbierz, przyjmij, rozmowa } from './settings-backup.mjs';
import { zaIleWznowic } from './update-schedule.mjs';
import { MOTYWY, ROZMIARY } from './appearance.mjs';
import { JEZYKI } from './i18n.mjs';
import { pilnujAktualizacji } from './updates.mjs';
import { Przesiadka, ustawMiejsce } from './update-handover.mjs';

const TU = import.meta.dirname, UKRYTE = process.argv.includes('--ukryte');
// Zainstalowana aplikacja: projekty w Dokumentach, rozmowy w danych aplikacji. Wersja robocza i testy: wszystko w jednym folderze.
const osobno = process.argv.find(a => a.startsWith('--korzen='))?.slice(9), zainstalowana = app.isPackaged && !osobno;
const KORZEN = osobno ?? (zainstalowana ? app.getPath('userData') : path.dirname(TU)), PROJEKTY = zainstalowana ? path.join(app.getPath('documents'), app.getName()) : path.join(KORZEN, 'projekty');
// Osobny profil okna, żeby wersja robocza i testy nie blokowały zainstalowanej aplikacji.
if (osobno) app.setPath('userData', path.join(osobno, 'okno')); else if (!app.isPackaged) app.setPath('userData', path.join(app.getPath('appData'), 'OpenBlips-dev'));
if (zainstalowana) app.setAppUserModelId('app.openblips.desktop');     // ten sam numer ma skrót z instalatora, bez niego Windows nie pokaże powiadomień
const uruchomPlik = promisify(execFile);
const RODZAJE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.txt': 'text/plain; charset=utf-8' };
const CSP = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; form-action 'self'";

protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const foldery = new Map();     // host → folder projektu
function obsluz(s) {
  if (s.protocol.isProtocolHandled('projekt')) return;
  s.protocol.handle('projekt', async zad => {
    const u = new URL(zad.url), folder = foldery.get(u.host), nic = kod => new Response('', { status: kod });
    if (!folder) return nic(404);
    const cel = path.join(folder, decodeURIComponent(u.pathname) === '/' ? 'index.html' : decodeURIComponent(u.pathname));
    if (!wFolderze(folder, cel)) return nic(403);
    try { return new Response(await fs.promises.readFile(cel), { headers: { 'content-type': RODZAJE[path.extname(cel).toLowerCase()] ?? 'application/octet-stream', 'content-security-policy': CSP, 'cache-control': 'no-store' } }); } catch { return nic(404); }
  });
}

const TLO = () => (nativeTheme.shouldUseDarkColors ? '#111013' : '#efedf3'), EKRAN = () => (nativeTheme.shouldUseDarkColors ? '#1c1b1e' : '#ffffff'), BELKA = () => ({ color: '#00000000', symbolColor: nativeTheme.shouldUseDarkColors ? '#a9a6ae' : '#1b1a1f', height: Math.round(52 * ustawienia.rozmiar) });
let okno, claude = null, zamykanie = false, zainstaluj = null, nowaWersja = null;
const dziennik = (...t) => { const l = `${new Date().toISOString().slice(11, 19)} ${t.join(' ')}`; console.log(l); fs.promises.appendFile(path.join(KORZEN, 'dziennik.log'), `${l}\n`).catch(() => {}); };
fs.mkdirSync(PROJEKTY, { recursive: true });
try { const d = path.join(KORZEN, 'dziennik.log'); if (fs.statSync(d).size > 2e6) fs.renameSync(d, `${d}.stary`); } catch {}

/* ── język: wybór użytkownika albo język Windowsa ── */
const PLIK_USTAWIEN = path.join(KORZEN, 'ustawienia.json'), zArgumentu = process.argv.find(a => a.startsWith('--jezyk='))?.slice(8);
/** Domyślne ustawienia i to, jakie wartości wolno zapisać. */
const TAK_NIE = v => typeof v === 'boolean', DOZWOLONE = { powiadomienia: TAK_NIE, dzwiek: TAK_NIE, animacje: TAK_NIE, zapasowy: TAK_NIE, powitane: TAK_NIE, wyglad: v => MOTYWY.includes(v), rozmiar: v => ROZMIARY.includes(v), wysylanie: v => ['enter', 'ctrl'].includes(v),
  szeroko: TAK_NIE, zegar: v => ['auto', '12', '24'].includes(v), oMnie: v => typeof v === 'string' && v.length <= 2000, dostep: v => ['pelny', 'pytaj'].includes(v), internet: TAK_NIE, pytania: v => ['zwykle', 'malo', 'wcale'].includes(v), poprawki: v => [0, 1, 2, 4].includes(v), startSam: TAK_NIE, pamietaj: TAK_NIE, nieUsypiaj: TAK_NIE, wznowSam: TAK_NIE, autostart: TAK_NIE };
const DOMYSLNE = { jezyk: 'auto', wyglad: 'auto', rozmiar: 1, animacje: true, wysylanie: 'enter', powiadomienia: true, dzwiek: true, zapasowy: true, powitane: false, limit: null,
  szeroko: false, zegar: 'auto', oMnie: '', dostep: 'pelny', internet: true, pytania: 'zwykle', poprawki: 2, startSam: false, pamietaj: true, nieUsypiaj: true, wznowSam: false, autostart: false };
/** Co trafia do kopii ustawień. Start z Windowsem i to, co dotyczy tylko tego komputera, zostaje. */
const DO_KOPII = [...Object.keys(DOZWOLONE).filter(k => !['autostart', 'powitane'].includes(k)), 'jezyk'];
let ustawienia = { ...DOMYSLNE }; try { ustawienia = { ...ustawienia, ...JSON.parse(fs.readFileSync(PLIK_USTAWIEN, 'utf8')) }; } catch {}
for (const [k, ok] of Object.entries(DOZWOLONE)) if (!ok(ustawienia[k])) ustawienia[k] = DOMYSLNE[k];
if (zArgumentu) ustawienia.jezyk = zArgumentu;
const jezyk = () => (JEZYKI[ustawienia.jezyk] ? ustawienia.jezyk : /^pl\b/i.test(app.getPreferredSystemLanguages()[0] ?? '') ? 'pl' : 'en'), T = () => JEZYKI[jezyk()];
/** Zapis dat i godzin. Angielski bierze zwyczaje z Windowsa (AM/PM albo 24 godziny). */
const oJezyku = () => ({ wybor: JEZYKI[ustawienia.jezyk] ? ustawienia.jezyk : 'auto', jezyk: jezyk(), lokal: jezyk() === 'pl' ? 'pl-PL' : /^en\b/i.test(app.getSystemLocale()) ? app.getSystemLocale() : 'en-GB' });
function zapiszUstawienia() {
  try { fs.writeFileSync(`${PLIK_USTAWIEN}.nowy`, JSON.stringify(ustawienia)); fs.renameSync(`${PLIK_USTAWIEN}.nowy`, PLIK_USTAWIEN); } catch (e) { dziennik('nie zapisano ustawień', e.message); }
}
const umiejetnosci = new Umiejetnosci(path.join(KORZEN, 'umiejetnosci'), dziennik), modele = new Modele(path.join(KORZEN, 'modele.json'), { log: dziennik, folder: KORZEN }), agenci = new Agenci(ustawienia, zapiszUstawienia, { skille: () => umiejetnosci.znane(), modele: () => modele.znane() });
/** Pyta Claude Code o modele konta. Gdy lista jest nowa, okno od razu ją dostaje. */
async function odswiezModele() { if (await modele.odswiez(claude) && okno && !okno.isDestroyed()) okno.webContents.send('zdarzenie', 'modele', modele.lista(), null); }
const przesiadka = new Przesiadka({ korzen: KORZEN, most: osobno ? path.join(KORZEN, 'most') : path.join(app.getPath('temp'), `${app.getName()}-update`), log: dziennik });
/** Skąd wracamy po aktualizacji. `--updated` dopisuje instalator, także gdy poprzednia wersja nie umiała jeszcze niczego zapamiętać. */
const powrot = przesiadka.odbierz(app.getVersion()) ?? (process.argv.includes('--updated') ? { z: null, swieze: true, udana: true } : null), poAktualizacji = !!powrot?.swieze;
/** Tło okna. Po udanej aktualizacji okno otwiera się pod zasłoną, więc dopóki się nie pokaże, ma jej kolor. Inaczej przed pierwszym obrazem mignęłoby inne. */
let podZaslona = poAktualizacji && !!powrot.udana; const TLO_OKNA = () => (podZaslona ? EKRAN() : TLO());
if (powrot) dziennik('po aktualizacji', `${powrot.z ?? '?'} → ${app.getVersion()}`);
nativeTheme.themeSource = { jasny: 'light', ciemny: 'dark' }[ustawienia.wyglad] ?? 'system';
/** Jedno ustawienie z okna. Motyw i rozmiar działają od razu. */
function ustaw(klucz, v) {
  if (!Object.hasOwn(DOZWOLONE, klucz) || !DOZWOLONE[klucz](v)) return ustawienia[klucz];
  ustawienia[klucz] = v; zapiszUstawienia();
  if (klucz === 'wyglad') nativeTheme.themeSource = { jasny: 'light', ciemny: 'dark' }[v] ?? 'system';
  if (klucz === 'rozmiar') powieksz(); if (klucz === 'autostart' && zainstalowana) app.setLoginItemSettings({ openAtLogin: v });
  if (klucz === 'nieUsypiaj') czuwaj(); if (klucz === 'wznowSam') for (const id of projekty.keys()) planujWznowienie(id);
  if (klucz === 'internet') rozeslijAgentow(); return v;
}
const powieksz = () => { if (!okno || okno.isDestroyed()) return; okno.webContents.setZoomFactor(ustawienia.rozmiar); okno.setTitleBarOverlay(BELKA()); };
/** Ile limitu zużyto. Claude Code podaje to przy każdej pracy, więc liczba jest z ostatniej tury. */
function zapamietajLimit(i) {
  const o = i?.unifiedWindows; if (!o) return; const pole = x => (typeof x?.utilization === 'number' ? { ile: Math.min(1, Math.max(0, x.utilization)), odnowa: x.resetsAt ?? null } : null);
  ustawienia.limit = { kiedy: Date.now(), godziny: pole(o.five_hour), tydzien: pole(o.seven_day) }; zapiszUstawienia(); if (okno && !okno.isDestroyed()) okno.webContents.send('zdarzenie', 'limit', ustawienia.limit, null);
}
function zmienJezyk(j) { ustawienia.jezyk = JEZYKI[j] ? j : 'auto'; zapiszUstawienia(); return oJezyku(); }
const magazyn = new Magazyn(path.join(KORZEN, 'rozmowy'), dziennik);
const archiwum = new Archiwum(zainstalowana ? path.join(PROJEKTY, '_archive') : path.join(KORZEN, '_archiwum', 'projekty'));
const wersje = new Wersje(zainstalowana ? path.join(PROJEKTY, '_versions') : path.join(KORZEN, 'wersje'));
const projekty = new Map();    // id → { zespol, przegladarka, adres }; zespoły pracują niezależnie od tego, który projekt widać

/** Szuka oficjalnego Claude Code i pyta je o logowanie. Aplikacja nie dotyka danych logowania. */
async function sprawdzClaude() {
  const kandydaci = [path.join(os.homedir(), '.local', 'bin', 'claude.exe')];
  try { kandydaci.push(...(await uruchomPlik('where.exe', ['claude'], { windowsHide: true })).stdout.split(/\r?\n/).filter(x => x.toLowerCase().endsWith('.exe'))); } catch {}
  claude = kandydaci.find(k => fs.existsSync(k)) ?? null;
  if (!claude) return { ok: false, powod: 'brak' };
  try { const s = JSON.parse((await uruchomPlik(claude, ['auth', 'status', '--json'], { windowsHide: true, timeout: 20000 })).stdout); return s.loggedIn ? { ok: true, plan: typeof s.subscriptionType === 'string' ? s.subscriptionType.slice(0, 30) : null } : { ok: false, powod: 'logowanie' }; }
  catch { return { ok: false, powod: 'logowanie' }; }
}

/** Otwiera oficjalne logowanie Claude Code w osobnym oknie. Hasło i kod widzi tylko Claude Code. */
function zaloguj() {
  if (!claude) return false;
  wOknie(T().logowanieOkno, `"${claude}" auth login`); return true;
}
const wOknie = (tytul, polecenie) => spawn('cmd.exe', ['/d', '/s', '/c', `"start "${tytul}" ${polecenie}"`], { windowsVerbatimArguments: true, windowsHide: true, detached: true, stdio: 'ignore' }).unref();
/** Oficjalne polecenie ze strony code.claude.com/docs/en/setup, w widocznym oknie, które zostaje otwarte, żeby było widać ewentualny błąd. */
function zainstalujClaude() { dziennik('instalacja Claude Code'); wOknie(T().instalacjaOkno, `powershell.exe -NoLogo -NoProfile -NoExit -Command "irm https://claude.ai/install.ps1 | iex"`); }

/** Wiersz listy projektów. */
function wiersz(id) {
  const { stan, zmieniono } = projekty.get(id).zespol, kto = Object.keys(stan.agenci).find(k => ['pracuje', 'pyta'].includes(stan.agenci[k].stan));
  return { id, nazwa: stan.nazwa || stan.tytul, faza: stan.faza, kto: stan.faza === 'praca' ? kto ?? 'planista' : null, pyta: stan.faza === 'praca' && stan.agenci[kto]?.stan === 'pyta', sklad: stan.sklad, gotowy: stan.sklad.length > 1 && stan.sklad.every(k => stan.zrobione.includes(k)), przypiety: stan.przypiety === true, rutyny: stan.rutyny ?? [], zmieniono };
}
/** Powiadomienie Windows, gdy zespół skończył albo o coś pyta, a okno jest schowane. */
function powiadom(id) {
  if (!ustawienia.powiadomienia || !okno || okno.isDestroyed() || (okno.isFocused() && !UKRYTE)) return;
  const { stan, wpisy } = projekty.get(id).zespol, w = wiersz(id), ost = wpisy.findLast(x => !['info', 'kroki'].includes(x.t));
  const body = w.pyta ? T().powPyta : stan.faza === 'limit' ? T().limitTytul : stan.faza === 'blad' ? T().przerwaneTytul : ost?.t === 'final' ? T().powGotowe : ost?.kto && ost.kto !== 'planista' ? T().powOdpowiedzZespolu : T().powOdpowiedz;
  dziennik('powiadomienie', id, body); if (UKRYTE) return;
  okno.flashFrame(true); if (!Notification.isSupported()) return;
  const n = new Notification({ title: w.nazwa, body, silent: !ustawienia.dzwiek }); powiadomienia.add(n);
  n.on('click', () => { powiadomienia.delete(n); if (!okno || okno.isDestroyed()) return; if (okno.isMinimized()) okno.restore(); okno.show(); okno.focus(); okno.webContents.send('zdarzenie', 'pokaz', null, id); }); n.on('close', () => powiadomienia.delete(n));
  n.on('show', () => dziennik('powiadomienie pokazane', id)); n.on('failed', (_e, b) => { powiadomienia.delete(n); dziennik('powiadomienie nie wyszło', id, b); }); n.show();
}
/** Komputer nie zasypia, dopóki któryś zespół pracuje. Ekran może zgasnąć. */
let czuwa = null;
function czuwaj() {
  const trzeba = ustawienia.nieUsypiaj && !zamykanie && [...projekty.values()].some(p => p.zespol.stan.faza === 'praca');
  if (trzeba && czuwa === null) czuwa = powerSaveBlocker.start('prevent-app-suspension'); else if (!trzeba && czuwa !== null) { powerSaveBlocker.stop(czuwa); czuwa = null; }
}
/** Po limicie zespół może wrócić do pracy sam, o ile użytkownik to włączył i w tym czasie niczego nie zmienił. */
const wznowienia = new Map();
function planujWznowienie(id) {
  clearTimeout(wznowienia.get(id)); wznowienia.delete(id); const { zespol } = projekty.get(id) ?? {}; if (!ustawienia.wznowSam || zespol?.stan.faza !== 'limit') return;
  const za = zaIleWznowic(zespol.wpisy.findLast(w => w.t === 'limit')?.kiedy); if (za === null) return; dziennik('wznowię sam', id, `za ${Math.round(za / 60000)} min`);
  const t = setTimeout(() => { wznowienia.delete(id); if (ustawienia.wznowSam && projekty.get(id)?.zespol.stan.faza === 'limit') projekty.get(id).zespol.wznow(); }, za); t.unref(); wznowienia.set(id, t);
}
/** Agenci projektu po zmianach zrobionych tylko w nim. */
const agenciProjektu = id => agenci.dlaOkna(projekty.get(id)?.zespol.stan.zmiany ?? {});
/** Po zmianie, która dotyczy wszystkich, okno musi na nowo poznać agentów. */
function rozeslijAgentow() { if (okno && !okno.isDestroyed()) okno.webContents.send('zdarzenie', 'agenci', agenci.dlaOkna(), null); }
const powiadomienia = new Set();     // bez tego system sprząta powiadomienie, zanim ktoś w nie kliknie
function dodajProjekt(id, tytul, dane) {
  const folder = path.join(PROJEKTY, id), host = `p-${id}`, adres = `projekt://${host}/`; foldery.set(host, folder);
  const przegladarka = new Przegladarka({ adres, obsluz });
  let byl = null, zmianyByly = JSON.stringify(dane?.stan?.zmiany ?? {});
  const wyslij = (typ, d) => {
    if (zamykanie || !projekty.has(id)) return;
    if (okno && !okno.isDestroyed()) { okno.webContents.send('zdarzenie', typ, d, id); if (typ === 'stan') okno.webContents.send('zdarzenie', 'projekt', wiersz(id), id); }
    if (typ !== 'mysli') magazyn.zapisz(id, () => zespol.zapis());
    if (typ !== 'stan') return;
    if (d.faza !== 'praca') przegladarka.zamknij(); czuwaj(); const zm = JSON.stringify(d.zmiany ?? {}); if (zm !== zmianyByly) { zmianyByly = zm; okno?.webContents.send('zdarzenie', 'agenciProjektu', agenci.dlaOkna(d.zmiany), id); }
    const { pyta, faza } = wiersz(id), warto = (pyta && !byl?.pyta) || (byl?.faza === 'praca' && !['praca', 'stop'].includes(faza)); if (faza !== byl?.faza) planujWznowienie(id); byl = { pyta, faza }; if (warto) powiadom(id);
  };
  const zespol = new Zespol({ folder, claude: () => claude, przegladarka, wyslij, tytul, jezykAplikacji: () => T().dlaAgentow, role: () => agenci.role(zespol.stan.zmiany), umiejetnosci, pamiec: { zapamietaj: (...a) => { const n = agenci.zapamietaj(...a); rozeslijAgentow(); return n; }, zapomnij: (...a) => { const r = agenci.zapomnij(...a); if (r) rozeslijAgentow(); return r; } }, opcje: () => ustawienia, zapasowy: () => ustawienia.zapasowy, naLimit: zapamietajLimit, zapiszWersje: async nr => { await wersje.zapisz(id, nr, folder); return wersje.lista(id); }, log: (...t) => dziennik(`[${id}]`, ...t) });
  if (dane) { zespol.odtworz(dane); zespol.stan.zmiany = agenci.oczyscProjekt(zespol.stan.zmiany); }
  zespol.stan.wersje = wersje.lista(id);
  projekty.set(id, { zespol, przegladarka, adres });
}
function wolneId(slowo) { let id = slowo, n = 1; while (fs.existsSync(path.join(PROJEKTY, id)) || magazyn.jest(id) || wersje.jest(id)) id = `${slowo}-${++n}`; return id; }
const wTrakcieUsuwania = new Set();
async function usunProjekt(id) {
  const p = projekty.get(id); if (!p || wTrakcieUsuwania.has(id)) return { ok: false };
  wTrakcieUsuwania.add(id);
  try {
    p.zespol.stop(); await p.zespol.koniec; p.przegladarka.zamknij();
    magazyn.zapisz(id, () => p.zespol.zapis()); magazyn.teraz(id);
    const nazwa = await archiwum.schowaj(id, p.zespol.folder, magazyn.plik(id), wersje.gdzie(id));
    projekty.delete(id); dziennik('do archiwum', nazwa);
    return { ok: true, archiwum: nazwa };
  } catch (e) { dziennik('nie usunięto', id, e.message); return { ok: false, powod: 'zajete' }; }
  finally { wTrakcieUsuwania.delete(id); }
}
async function cofnijUsuniecie(nazwa) {
  const stare = archiwum.id(nazwa); if (!stare) return null;
  const id = wolneId(stare);
  try { await archiwum.przywroc(nazwa, path.join(PROJEKTY, id), magazyn.plik(id), wersje.gdzie(id)); } catch (e) { dziennik('nie przywrócono', nazwa, e.message); return null; }
  dodajProjekt(id, '', JSON.parse(fs.readFileSync(magazyn.plik(id), 'utf8'))); return wiersz(id);
}
/** Wraca do wersji z karty wyniku. Stan sprzed powrotu zostaje, więc „Cofnij" działa tak samo. */
async function wrocDoWersji(id, nr) {
  const p = projekty.get(id); if (!p || p.zespol.stan.faza === 'praca' || wTrakcieUsuwania.has(id)) return { ok: false };
  wTrakcieUsuwania.add(id);     // w tym czasie nikt inny nie rusza projektu
  try {
    p.przegladarka.zamknij(); const skad = p.zespol.wpisy.find(w => w.id === nr || w.przed === nr), przed = await wersje.przywroc(id, nr, p.zespol.folder);
    p.zespol.poPowrocie({ wersja: nr, z: skad?.czas ?? Date.now(), przed, wersje: wersje.lista(id) }); return { ok: true };
  } catch (e) { dziennik('nie przywrócono wersji', id, nr, e.message); return { ok: false }; }
  finally { wTrakcieUsuwania.delete(id); }
}
/** Pyta, gdzie zapisać, i pokazuje gotowy plik w folderze. */
async function zip(id) {
  const p = projekty.get(id), nazwa = wiersz(id).nazwa.replace(/[<>:"/\\|?*\x00-\x1f]+/g, ' ').trim() || id;
  const { canceled, filePath } = await dialog.showSaveDialog(okno, { defaultPath: path.join(app.getPath('downloads'), `${nazwa}.zip`), filters: [{ name: 'ZIP', extensions: ['zip'] }] });
  if (canceled || !filePath) return null;
  try { await zapiszZip(p.zespol.folder, filePath); shell.showItemInFolder(filePath); return true; } catch (e) { dziennik('nie zapisano ZIP', id, e.message); return false; }
}
/** Pliki projektu do zakładki „Pliki": ścieżki względne, bez ukrytych, najwyżej 500. */
function plikiProjektu(folder) {
  const w = [], idz = (gdzie, ile) => { let lista; try { lista = fs.readdirSync(path.join(folder, gdzie), { withFileTypes: true }); } catch { return; }
    for (const e of lista.sort((a, b) => a.isDirectory() - b.isDirectory() || a.name.localeCompare(b.name))) { if (w.length >= 500 || e.name.startsWith('.') || e.isSymbolicLink()) continue; const s = gdzie ? `${gdzie}/${e.name}` : e.name;
      if (e.isDirectory()) { if (ile < 6) idz(s, ile + 1); } else try { const st = fs.statSync(path.join(folder, s)); w.push({ sciezka: s, rozmiar: st.size, zmieniono: st.mtimeMs }); } catch {} } };
  idz('', 0); return w;
}
/** Projekt ze starszej aplikacji nie ma zapisanych wersji. Zapisujemy go przed pierwszą zmianą, żeby było do czego wrócić. */
async function zapiszStary(id) {
  const { stan, wpisy, folder } = projekty.get(id).zespol, ost = wpisy.findLast(w => w.t === 'final'); if (!ost || stan.faza !== 'wolne' || wersje.jest(id)) return;
  try { await wersje.zapisz(id, ost.id, folder); stan.wersje = wersje.lista(id); stan.obecna = ost.id; } catch (e) { dziennik('nie zapisano wersji', id, e.message); }
}
function nowyProjekt(prosba, zmiany) {
  const slowo = prosba.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').split('-').filter(x => x.length > 2).slice(0, 4).join('-').slice(0, 60) || 'project';
  const id = wolneId(slowo);
  fs.mkdirSync(path.join(PROJEKTY, id), { recursive: true });
  dodajProjekt(id, prosba.replace(/\s+/g, ' ').slice(0, 60)); projekty.get(id).zespol.stan.zmiany = agenci.oczyscProjekt(zmiany); dziennik('nowy projekt', id);
  return id;
}

/** Istniejący folder jako nowy projekt. Pracujemy na kopii, a jej pierwszy stan jest od razu wersją, do której można wrócić. */
async function otworzFolder() {
  const { canceled, filePaths } = await dialog.showOpenDialog(okno, { title: T().otworzIstniejacy, properties: ['openDirectory'] }); if (canceled || !filePaths[0]) return null;
  const o = obejrzyj(filePaths[0], PROJEKTY); if (!o.ok) return { powod: o.powod };
  const nazwa = path.basename(filePaths[0]).slice(0, 60), id = nowyProjekt(nazwa), { zespol } = projekty.get(id);
  try { await skopiuj(filePaths[0], zespol.folder, o.pliki); } catch (e) { dziennik('nie skopiowano folderu', id, e.message); await usunProjekt(id); return { powod: 'blad' }; }
  zespol.zastane(nazwa, o.pliki, o.pominiete); try { await wersje.zapisz(id, 'w0', zespol.folder); zespol.pokaz({ wersje: wersje.lista(id), obecna: 'w0' }); } catch (e) { dziennik('nie zapisano wersji', id, e.message); }
  return { id };
}
/* ── rutyny ── */
let spoznione = '[]';
/** Rutyna o czasie rusza sama, o ile zespół nie stoi i na nic nie czeka. Każda inna pyta: „Uruchomić teraz?”. */
function sprawdzRutyny() {
  if (zamykanie || !claude || aktualizuje) return; const teraz = Date.now(), lista = [];
  for (const [id, p] of projekty) for (const { r, termin, spozniona } of doZrobienia(p.zespol.stan.rutyny, teraz)) {
    const { pyta, faza, nazwa } = wiersz(id), wolny = ['wolne', 'praca'].includes(faza) && !pyta;
    if (!spozniona) { if (wolny) { dziennik('rutyna', id, r.id); p.zespol.uruchomRutyne(r.id, termin); } } else lista.push({ projekt: id, id: r.id, nazwa, tekst: r.tekst, termin });
  }
  const s = JSON.stringify(lista); if (s !== spoznione && okno && !okno.isDestroyed()) { spoznione = s; okno.webContents.send('zdarzenie', 'spoznione', lista, null); }
}
/** Zapamiętane miejsce okna, o ile ten monitor nadal jest podłączony. */
function naEkranie(b) { if (!b || ![b.x, b.y, b.width, b.height].every(Number.isInteger)) return null; const e = screen.getDisplayMatching(b).workArea; return b.x < e.x + e.width - 80 && b.x + b.width > e.x + 80 && b.y >= e.y - 20 && b.y < e.y + e.height - 80 ? b : null; }
let pokazane = false;
/** Po aktualizacji okno pojawia się dopiero narysowane i dopiero wtedy znika okno zastępcze. */
function pokaz() {
  if (pokazane || !poAktualizacji || !okno || okno.isDestroyed()) return; pokazane = true;
  if (!UKRYTE) { powieksz(); if (powrot.pelny) okno.setFullScreen(true); else if (powrot.maks) okno.maximize(); okno.setOpacity(0); okno.show(); setTimeout(() => { if (okno && !okno.isDestroyed()) okno.setOpacity(1); }, 250); }     // przezroczyste do pierwszego obrazu, inaczej mignęłoby puste
  setTimeout(() => { przesiadka.jestem(); podZaslona = false; if (okno && !okno.isDestroyed()) okno.setBackgroundColor(TLO_OKNA()); if (!UKRYTE) setTimeout(() => { if (okno && !okno.isDestroyed()) okno.focus(); }, 400); }, 450); setTimeout(() => przesiadka.sprzatnij().catch(e => dziennik('nie sprzątnięto po aktualizacji', e.message)), 8000);
}
const pracujace = () => [...projekty.keys()].map(wiersz).filter(p => p.faza === 'praca');
let aktualizuje = false, oddany = false;
/** Tylko pierwsze narysowanie okna wraca na miejsce. Ponowne wczytanie widoku ma być zwyczajne. */
const oddajPowrot = () => { const p = oddany ? null : powrot; oddany = true; return p; };
/** Najpierw zapis i okno zastępcze, potem zwykłe zamknięcie i instalator. Gdy zespół pracuje, nic nie robi: okno poczeka i zapyta drugi raz. */
async function aktualizuj(d) {
  if (aktualizuje) return 'trwa'; if (!zainstaluj || !nowaWersja) return 'brak'; if (pracujace().length) return 'praca'; aktualizuje = true;
  const maks = okno.isMaximized(), pelny = okno.isFullScreen(), miejsce = okno.getNormalBounds(), szkice = Array.isArray(d?.szkice) ? d.szkice : [], aktywny = d?.aktywny ?? null;
  try {
    przesiadka.zapamietaj({ z: app.getVersion(), na: nowaWersja, miejsce, maks, pelny, aktywny, szkice });
    const zastepcze = !UKRYTE && await przesiadka.otworz({ miejsce, maks, pelny, rozmiar: ustawienia.rozmiar, motyw: nativeTheme.themeSource, tlo: EKRAN(), belka: BELKA(), dziennik: path.join(KORZEN, 'dziennik.log'), dlaOkna: { na: nowaWersja, jezyk: oJezyku(), modele: modele.lista(), agenci: agenci.dlaOkna(), ustawienia: { animacje: ustawienia.animacje } } });
    if (pracujace().length || !okno || okno.isDestroyed()) { if (zastepcze) przesiadka.zamknij(); przesiadka.zapomnij(); return 'praca'; }
    zainstaluj.teraz = true; okno.close(); if (okno && !zamykanie) { zainstaluj.teraz = false; przesiadka.zamknij(); przesiadka.zapomnij(); return 'praca'; }
    return 'trwa';
  } catch (e) { dziennik('aktualizacja nie ruszyła', e.message); przesiadka.zamknij(); return 'blad'; } finally { aktualizuje = false; }
}

// Drugie uruchomienie pokazuje już otwarte okno.
if (!UKRYTE && !app.requestSingleInstanceLock()) app.exit(0);
app.on('second-instance', () => { if (okno?.isMinimized()) okno.restore(); okno?.focus(); });

app.whenReady().then(() => {
  for (const d of magazyn.wczytaj()) try { dodajProjekt(d.id, '', d); } catch (e) { projekty.delete(d.id); dziennik('nie odtworzono', d.id, e.message); }
  for (const id of projekty.keys()) planujWznowienie(id);
  setTimeout(sprawdzRutyny, 3000).unref(); setInterval(sprawdzRutyny, 20000).unref();
  obsluz(session.defaultSession);
  session.defaultSession.setPermissionRequestHandler((_w, _p, ok) => ok(false));
  okno = new BrowserWindow({
    width: 1360, height: 860, ...(poAktualizacji && naEkranie(powrot.miejsce)), minWidth: 900, minHeight: 580, show: !UKRYTE && !poAktualizacji, title: 'OpenBlips', backgroundColor: TLO_OKNA(),
    titleBarStyle: 'hidden', titleBarOverlay: BELKA(),
    webPreferences: { preload: path.join(TU, 'window', 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: !UKRYTE },
  });
  if (poAktualizacji && naEkranie(powrot.miejsce)) ustawMiejsce(okno, powrot.miejsce);
  okno.webContents.on('did-finish-load', powieksz); if (poAktualizacji) setTimeout(pokaz, 10000); else setTimeout(() => przesiadka.sprzatnij().catch(() => {}), 20000).unref();
  okno.on('focus', () => okno.flashFrame(false));
  okno.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  okno.webContents.on('will-navigate', e => { if (e.url !== okno.webContents.getURL()) e.preventDefault(); });     // wolno tylko wczytać to samo okno jeszcze raz
  okno.on('close', e => {
    const pracuja = pracujace();
    if (pracuja.length && !UKRYTE && dialog.showMessageBoxSync(okno, { type: 'question', title: 'OpenBlips', message: pracuja.length === 1 ? T().jeszczePracuje(pracuja[0].nazwa) : T().jeszczePracuja(pracuja.length), detail: T().poZamknieciu, buttons: [T().zamknijO, T().zostaje], defaultId: 1, cancelId: 1, noLink: true })) return e.preventDefault();
    // Zapis musi pokazywać pracę w toku, dopiero potem zatrzymujemy agentów.
    for (const p of pracuja) magazyn.zapisz(p.id, () => projekty.get(p.id).zespol.zapis());
    magazyn.wszystko(); zamykanie = true; czuwaj();
    for (const { zespol, przegladarka } of projekty.values()) { zespol.stop(); przegladarka.zamknij(); }
  });
  nativeTheme.on('updated', () => { if (okno && !okno.isDestroyed()) { okno.setTitleBarOverlay(BELKA()); okno.setBackgroundColor(TLO_OKNA()); } });
  okno.on('closed', () => { okno = null; if (!zainstaluj?.teraz) return app.quit();
    zainstaluj(); setTimeout(() => { dziennik('instalator nie ruszył, otwieram aplikację z powrotem'); app.relaunch(); app.exit(0); }, 15000);     // gdy się uda, tego programu już wtedy nie ma
  });
  okno.loadFile(path.join(TU, 'window', 'dist', 'index.html'), UKRYTE ? { query: { spokoj: '1' } } : undefined);     // w testach bez animacji

  pilnujAktualizacji({ log: dziennik, gotowa: n => { nowaWersja = n; okno?.webContents.send('zdarzenie', 'aktualizacja', n, null); } }).then(f => { zainstaluj = f; }).catch(e => dziennik('aktualizacje nie działają', e.message));

  const dlaOkna = () => Object.fromEntries(['wyglad', 'rozmiar', 'animacje', 'wysylanie', 'powiadomienia', 'dzwiek', 'zapasowy', 'powitane', 'tryb', 'limit', 'modelZespolu', 'szeroko', 'zegar', 'oMnie', 'dostep', 'internet', 'pytania', 'poprawki', 'startSam', 'pamietaj', 'nieUsypiaj', 'wznowSam', 'autostart'].map(k => [k, ustawienia[k]]));
  const z = id => (wTrakcieUsuwania.has(String(id)) ? null : projekty.get(String(id))), tresc = t => String(t).trim().slice(0, 4000);
  const obsluga = {
    start: async () => { const c = await sprawdzClaude(); if (c.ok) odswiezModele(); return { claude: c, modele: modele.lista(), agenci: agenci.dlaOkna(), skille: umiejetnosci.lista(), jezyk: oJezyku(), ustawienia: dlaOkna(), wersja: app.getVersion(), projekty: [...projekty.keys()].map(wiersz), nowaWersja, folder: PROJEKTY, powrot: oddajPowrot() && { z: powrot.z, swieze: powrot.swieze, udana: powrot.udana, aktywny: powrot.aktywny ?? null, szkice: powrot.szkice ?? [] } }; },
    narysowane: pokaz,
    claude: async () => { const c = await sprawdzClaude(); if (c.ok && !modele.znane()) odswiezModele(); return c; }, zainstalujClaude,
    ustaw: (k, v) => ustaw(String(k), v),
    // Każda zmiana zespołu zwraca całą listę agentów, więc okno nigdy nie zgaduje, co się zapisało.
    tryb: t => { if (Object.hasOwn(TRYBY, t)) agenci.tryb(t); return { tryb: ustawienia.tryb, modelZespolu: ustawienia.modelZespolu, agenci: agenci.dlaOkna() }; },
    modelZespolu: m => { agenci.model(m === null ? null : String(m)); return { modelZespolu: ustawienia.modelZespolu, agenci: agenci.dlaOkna() }; },
    instrukcja: (k, id) => agenci.instrukcja(String(k), z(id)?.zespol.stan.zmiany),
    zmienAgenta: (k, z) => { agenci.zmien(String(k), z); return agenci.dlaOkna(); },
    dodajAgenta: d => { const k = agenci.dodaj(d); return { k, agenci: agenci.dlaOkna() }; },
    zapomnij: (k, nid) => { agenci.zapomnij(String(k), String(nid)); return agenci.dlaOkna(); },
    zapamietaj: (k, n) => { agenci.zapamietaj(String(k), n?.tekst, n?.skad); return agenci.dlaOkna(); },
    usunAgenta: k => { agenci.usun(String(k)); return agenci.dlaOkna(); },
    cofnijAgenta: k => { agenci.cofnij(String(k)); return agenci.dlaOkna(); },
    przywrocAgenta: k => { agenci.przywroc(String(k)); return agenci.dlaOkna(); },
    /** Własny skill: użytkownik pokazuje folder, aplikacja go kopiuje i włącza agentowi, z którego ekranu przyszedł. */
    dodajSkill: async k => {
      const { canceled, filePaths } = await dialog.showOpenDialog(okno, { title: T().dodajSkill, properties: ['openDirectory'] }); if (canceled || !filePaths[0]) return null;
      const w = umiejetnosci.dodaj(filePaths[0]), r = agenci.role()[String(k)]; if (w.id && r) agenci.zmien(String(k), { umiejetnosci: [...r.umiejetnosci, w.id] });
      return { ...w, skille: umiejetnosci.lista(), agenci: agenci.dlaOkna() };
    },
    usunSkill: id => { umiejetnosci.usun(String(id)); return { skille: umiejetnosci.lista(), agenci: agenci.dlaOkna() }; },
    trescSkilla: id => umiejetnosci.tekst(String(id)),
    /** Agenci z poprawkami jednego projektu. Dla projektu, którego jeszcze nie ma, okno podaje same poprawki. */
    agenciProjektu: (id, zmiany) => (z(id) ? agenciProjektu(String(id)) : agenci.dlaOkna(agenci.oczyscProjekt(zmiany))),
    /** Zmienia agenta („*”: cały zespół) tylko w tym projekcie. Null w polu albo w całej zmianie wraca do ustawień. */
    zmienWProjekcie: (id, k, zmiana) => {
      const p = z(id); if (!p) return null; const stare = p.zespol.stan.zmiany ?? {}, n = { ...stare }; k = String(k);
      if (zmiana === null) delete n[k]; else n[k] = Object.fromEntries(Object.entries({ ...n[k], ...zmiana }).filter(([, v]) => v !== null));
      p.zespol.ustawZmiany(agenci.oczyscProjekt(n)); return agenciProjektu(String(id));
    },
    zapiszKopie: async () => {
      const { canceled, filePath } = await dialog.showSaveDialog(okno, { defaultPath: path.join(app.getPath('documents'), `OpenBlips ${new Date().toLocaleDateString('sv-SE')}.json`), filters: [{ name: 'OpenBlips', extensions: ['json'] }] }); if (canceled || !filePath) return null;
      try { fs.writeFileSync(filePath, JSON.stringify(zbierz(ustawienia, umiejetnosci, DO_KOPII, app.getVersion()), null, 1)); return true; } catch (e) { dziennik('nie zapisano kopii ustawień', e.message); return false; }
    },
    wczytajKopie: async () => {
      const { canceled, filePaths } = await dialog.showOpenDialog(okno, { properties: ['openFile'], filters: [{ name: 'OpenBlips', extensions: ['json'] }] }); if (canceled || !filePaths[0]) return null;
      try { if (fs.statSync(filePaths[0]).size > 3e8) return false; const w = przyjmij(JSON.parse(fs.readFileSync(filePaths[0], 'utf8')), agenci, umiejetnosci); if (!w.ok) return false; for (const k of DO_KOPII) if (k === 'jezyk') zmienJezyk(w.ustawienia.jezyk); else if (Object.hasOwn(w.ustawienia, k)) ustaw(k, w.ustawienia[k]); return { jezyk: oJezyku(), ustawienia: dlaOkna(), agenci: agenci.dlaOkna(), skille: umiejetnosci.lista() }; } catch (e) { dziennik('nie wczytano kopii ustawień', e.message); return false; }
    },
    zapiszRozmowe: async id => {
      const p = z(id); if (!p) return null; const nazwa = wiersz(String(id)).nazwa, role = agenci.role(p.zespol.stan.zmiany), { canceled, filePath } = await dialog.showSaveDialog(okno, { defaultPath: path.join(app.getPath('documents'), `${nazwa.replace(/[<>:"/\\|?*\x00-\x1f]+/g, ' ').trim() || id}.md`), filters: [{ name: 'Markdown', extensions: ['md'] }] }); if (canceled || !filePath) return null;
      try { fs.writeFileSync(filePath, rozmowa({ nazwa, wpisy: p.zespol.wpisy }, k => role[k]?.wlasnaNazwa ?? T().role[k]?.nazwa ?? T().dawnyAgent, T(), oJezyku().lokal)); shell.showItemInFolder(filePath); return true; } catch (e) { dziennik('nie zapisano rozmowy', e.message); return false; }
    },
    sklad: (id, lista) => z(id)?.zespol.zmienSklad(Array.isArray(lista) ? lista.map(String) : []) ?? false,
    sprawdzAktualizacje: async () => (nowaWersja ? 'gotowa' : zainstaluj ? zainstaluj.sprawdz() : 'wylaczone'),
    folderProjektow: () => shell.openPath(PROJEKTY),
    strona: n => { const u = { claude: 'https://claude.com/claude-code', github: 'https://github.com/xsyntero/openblips', nowosci: 'https://github.com/xsyntero/openblips/releases', plany: 'https://claude.com/pricing' }[n]; if (u) shell.openExternal(u); },
    utworz: (t, zmiany) => nowyProjekt(tresc(t) || T().nowyProjekt, zmiany),
    otworz: id => { const p = z(id); return p ? { stan: p.zespol.stan, wpisy: p.zespol.wpisy, mysli: p.zespol.mysli, agenci: agenciProjektu(String(id)) } : null; },
    napisz: async (id, t, d) => {
      if (z(id)) await zapiszStary(String(id)); const p = z(id); if (!p) return; const zdjecia = zapiszZdjecia(p.zespol.folder, d?.zdjecia), pliki = zapiszPliki(p.zespol.folder, d?.pliki), cel = typeof d?.cel?.opis === 'string' ? { nazwa: String(d.cel.nazwa).slice(0, 40), opis: d.cel.opis.slice(0, 500) } : null;
      if (tresc(t) || zdjecia.length || pliki.length) p.zespol.napisz(tresc(t), { zdjecia, pliki, cel, czat: typeof d?.czat === 'string' ? d.czat.slice(0, 40) : null });
    },
    wskaz: id => (z(id) ? wskaz(okno, z(id).adres) : null), nieWskazuj: id => { if (z(id)) przerwijWskazywanie(okno, z(id).adres); },
    wersja: (id, nr) => wrocDoWersji(String(id), String(nr)),
    zip: id => (z(id) ? zip(String(id)) : null),
    odpowiedz: (id, w, odp) => z(id)?.zespol.odpowiedz(String(w), odp) ?? false,
    stop: id => { z(id)?.zespol.stop(); },
    wznow: id => { z(id)?.zespol.wznow(); },
    otworzFolder, spoznione: () => JSON.parse(spoznione),
    ustawRutyne: (id, r) => !!z(id)?.zespol.ustawRutyne(r) && (sprawdzRutyny(), true),
    usunRutyne: (id, r) => { z(id)?.zespol.usunRutyne(String(r)); sprawdzRutyny(); },
    uruchomRutyne: (id, r, t) => { z(id)?.zespol.uruchomRutyne(String(r), Number(t) || Date.now()); sprawdzRutyny(); },
    pominRutyne: (id, r, t) => { z(id)?.zespol.pominRutyne(String(r), Number(t) || Date.now()); sprawdzRutyny(); },
    przypnij: (id, tak) => { z(id)?.zespol.pokaz({ przypiety: tak === true }); },
    szukaj: q => Object.fromEntries([...projekty].map(([id, p]) => [id, fragment(p.zespol.wpisy, String(q).slice(0, 80))]).filter(([, f]) => f)),
    nazwij: (id, n) => { n = String(n).replace(/\s+/g, ' ').trim().slice(0, 60); if (n) z(id)?.zespol.nazwij(n); },
    usun: id => usunProjekt(String(id)),
    cofnij: n => cofnijUsuniecie(String(n)),
    archiwum: () => archiwum.lista(),
    podglad: id => { const p = z(id); return p && fs.existsSync(path.join(p.zespol.folder, 'index.html')) ? p.adres : null; },
    wPrzegladarce: id => z(id) && shell.openPath(path.join(z(id).zespol.folder, 'index.html')),
    aktualizuj,
    jezyk: zmienJezyk,
    zaloguj,
    folder: id => z(id) && shell.openPath(z(id).zespol.folder),
    plikiProjektu: id => (z(id) ? { adres: z(id).adres, pliki: plikiProjektu(z(id).zespol.folder) } : null),
    pokazPlik: (id, s) => { const p = z(id), cel = p && path.join(p.zespol.folder, String(s)); if (cel && wFolderze(p.zespol.folder, cel) && fs.existsSync(cel)) shell.showItemInFolder(cel); },
  };
  for (const [n, fn] of Object.entries(obsluga)) ipcMain.handle(n, (e, ...a) => { if (e.senderFrame !== okno?.webContents.mainFrame) throw new Error('Niedozwolone.'); return fn(...a); });
});
