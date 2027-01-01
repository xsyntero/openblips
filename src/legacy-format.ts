// Data saved by versions up to 0.7.1 has Polish field names and codes. This module turns it into today's format while it is being read.
// The Polish words below are data, not leftovers: without them the app could not open older projects. New files are always saved in today's format.
import fs from 'node:fs';
import type { Unchecked } from './shared/common.ts';
import type { SavedConversation } from './shared/conversation.ts';

const table = (words: string): Record<string, string> => Object.fromEntries(words.trim().split(/\s*;\s*/).map(pair => pair.split(' ')));

const FIELDS = table(`wersja version; zapisano savedAt; dopisek preface; zmieniono changedAt; stan state; zestaw teamType; etapy stages; zadanie task; uwagi remarks; krok step; kolejka queue; sesje sessions; jezyk language; zmienione changedFiles; wpisy entries;
  faza phase; nazwa name; wlasnaNazwa customName; tytul title; sklad lineup; agenci agents; ma holder; zrobione finished; poprawka isFix; podglad preview; wersje versions; obecna currentVersion; zmiany changes; rutyny routines; czat chat; kluczApi apiKey; przypiety pinned;
  teraz now; od from; czas time; kto who; kod code; tekst text; dla for; nid noteId; ile count; pominiete skipped; odp answer; przerwane interrupted; rutyna routine; zdjecia photos; plik file; zalaczone attached; rozmiar size; cel target; przed before; byla currentBefore; cofniete reverted;
  kiedy when; logowanie signIn; punkty points; nastepne nextIdeas; miniatura thumbnail; pliki files; sprawdzone checked; jak how; do to; skrot summary; opis description; lista list; trwa running; typ type; pytania questions; pytanie question; odpowiedzi answers; czyn action; stale lasting; co what; trwalo lasted; ileKrokow stepCount; zaczyna starts;
  rola role; opcja option; wlaczona enabled; poprawki fixRounds; wznowienie resuming; bezposrednio direct; oddane handedIn; wiadomosc message; prosba request; gotowe_gdy done_when; dni days; godzina time; ostatnio lastRun;
  kolor color; glowa head; wysilek effort; wskazowki wishes; instrukcja instructions; siec web; polecenia commands; umiejetnosci skillIds; zawsze always; usuniety deleted; skad origin;
  tryb mode; modelZespolu teamModel; pamiec memory; powiadomienia notifications; dzwiek sound; animacje animations; zapasowy backupModel; powitane welcomed; wyglad look; wysylanie sending; szeroko wideView; zegar clock; oMnie aboutMe; dostep access; startSam autoStart; pamietaj remember; nieUsypiaj stayAwake; wznowSam autoResume; autostart openWithWindows; godziny fiveHours; tydzien week; odnowa resetsAt;
  ustawienia settings; zespol team; skille skills; miejsce bounds; maks maximized; pelny full; aktywny active; szkice drafts; na toVersion; dane data; szer width; wys height`);

const AGENTS = table('planista planner; badacz researcher; budowniczy builder; programista coder; analityk analyst; narzedziowiec toolmaker; grafik artist; dzwiekowiec soundDesigner; redaktor editor; tlumacz translator');
const STEPS = table(`pisze writes; zapisuje saves; poprawia fixes; czyta reads; przeglada looksThrough; otwieraTel opensPhone; otwieraKomp opensDesktop; klika clicks; trzyma holds; wypelnia fillsIn; klawisze keyboard; ikony icons; czcionka font; czytelnosc readability; ekran screen; uruchamia runs; szuka searches; strona page; umiejetnosc skill;
  czeka waiting; czekaOdp awaitingAnswers; czekaStart awaitingStart; czekaZgoda awaitingPermission; czekaZadanie awaitingTask; zatrzymany stopped; pracuje working; podsumowuje sumsUp; czytaWiad readsMessage; czytaUwagi readsNotes; czytaZadanie readsTask; obmysla plans; mysli thinking; zatwierdzil approved; usterki problemsFound; oddal finishedWork; odpowiedzial answered; oddalZadanie handedTask; oddalPrace handedWork; odeslal sentBack`);
/** Steps whose second word is an agent, not text from the project. */
const STEPS_WITH_AGENT = ['oddalZadanie', 'oddalPrace', 'odeslal'];

const TEAM_TYPES = table('strona page; gra game; narzedzie tool; inne other');
/** Old field → codes it could hold. */
const CODES: Record<string, Record<string, string>> = {
  t: table('ja user; wiad message; pytania questions; zespol team; zgoda permission; kroki steps; przekazanie handover; blad error; wersja version; notatka note; prywatnie private'),
  faza: table('praca work; wolne idle; blad error'),
  stan: table('pracuje working; pyta asks; skończył finished; zatrzymany stopped; czeka waiting'),
  kod: table('zamknieta closed; pozniej later; pozniejKto laterWho; zatrzymany stopped; kluczApi apiKey; nieOddal didNotHandIn; przeciazenie overloaded; inny another'),
  jak: table('nowy created; zmieniony modified'),
  podglad: table('strona page; gra game; inne other; pliki files'), zestaw: TEAM_TYPES, typ: TEAM_TYPES, poprawka: table('sprawdz check'),
  kolor: table('bursztyn amber; koral coral; zielen green; roz pink; blekit blue; fiolet violet; turkus turquoise; limonka lime; wisnia cherry; piasek sand; srebro silver'),
  glowa: table('miekka soft; skrzynka box; kula ball; balon balloon; krysztal crystal; kapsula capsule; domek house; wiadro bucket; stozek cone; uszy ears; chmurka cloud'),
  wyglad: table('jasny light; ciemny dark'), tryb: table('oszczedny light; zalecany recommended; dokladny thorough'), dostep: table('pelny full; pytaj ask'), pytania: table('zwykle normalQuestions; malo fewQuestions; wcale noQuestions'),
};
/** Tool names that agents read in a saved task, so an interrupted piece of work can go on. */
const TOOLS = table('zapytaj ask_user; zaproponuj_zespol propose_team; rozdaj_zadanie assign_task; oglos_wynik announce_result; oddaj hand_in; werdykt verdict; odpowiedz answer; otworz open; czytelnosc readability; zrzut screenshot');

const own = (words: Record<string, string>, k: unknown) => (Object.hasOwn(words, k as string) ? words[k as string]! : k as string), isPlain = (v: unknown): v is Unchecked => Object.prototype.toString.call(v) === '[object Object]';
const KEYED_BY_AGENT = new Set(['sesje', 'agenci', 'zmiany', 'pamiec']), NAMES_AGENT = new Set(['kto', 'od', 'do', 'dla', 'ma', 'sklad', 'etapy', 'start', 'rola', 'czat', 'arg']);

const step = (x: unknown) => (Array.isArray(x) ? [own(STEPS, x[0]), ...x.slice(1).map(a => (STEPS_WITH_AGENT.includes(x[0]) ? own(AGENTS, a) : a))] : x);
/** `field` is the old name of the field that holds `v`. */
function convert(v: Unchecked, field?: string): Unchecked;
function convert(v: unknown, field?: string): unknown;
function convert(v: unknown, field = ''): unknown {
  if (field === 'teraz') return step(v);
  if (typeof v === 'string') return NAMES_AGENT.has(field) ? own(AGENTS, v) : Object.hasOwn(CODES, field) ? own(CODES[field]!, v) : field === 'prompt' ? v.replace(/"([a-z_]+)"/g, (_, w) => `"${own(TOOLS, w)}"`) : v;
  if (Array.isArray(v)) return field === 'lista' ? v.map(step) : v.map(x => (isPlain(x) ? convert(x) : typeof x === 'string' && NAMES_AGENT.has(field) ? own(AGENTS, x) : x));
  if (!isPlain(v)) return v;
  if (KEYED_BY_AGENT.has(field)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [own(AGENTS, k), convert(x)]));
  if (field === 'zmienione') return Object.fromEntries(Object.entries(v).map(([file, how]) => [file, own(CODES.jak!, how)]));
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [own(FIELDS, k), convert(x, k)]));
}
/** What the user answered: the people chosen for the team, or a permission for the whole task. Answers to questions are plain text. */
function entry(w: Unchecked) {
  const n = convert(w);
  if (w.t === 'zespol' && Array.isArray(w.odp)) n.answer = w.odp.map(k => own(AGENTS, k));
  if (w.t === 'wersja') { n.versionDate = w.z; delete n.z; }
  if (w.t === 'zgoda' && w.odp === 'zadanie') n.answer = 'task';
  return n;
}
/** A message waiting in the queue: `t` is the text of the user here, not a code. */
const queued = (x: unknown) => (isPlain(x) ? { chat: own(AGENTS, x.czat), t: x.t, summary: x.skrot } : x);

/** A saved conversation before it is checked: today's fields and the Polish ones from versions up to 0.7.1. */
interface ConversationFile { version?: unknown; entries?: unknown; state?: { agents?: unknown; finished?: unknown }; queue?: unknown; wersja?: unknown; wpisy?: unknown; stan?: { agenci?: unknown; zrobione?: unknown }; kolejka?: unknown }
export const FORMAT = 2;
/** A conversation in today's format, or null when this is not one. */
export function readConversation(d: ConversationFile | null): SavedConversation | null {
  if (d?.version === FORMAT) return Array.isArray(d.entries) && d.state?.agents ? d as SavedConversation : null;
  if (d?.wersja !== 1 || !Array.isArray(d.wpisy) || !d.stan?.agenci) return null;
  const n: ConversationFile = { ...convert(d) as Unchecked, version: FORMAT, entries: d.wpisy.map(entry) };
  if (Array.isArray(d.stan.zrobione)) n.state!.finished = d.stan.zrobione.map(k => own(AGENTS, k));
  if (Array.isArray(d.kolejka)) n.queue = d.kolejka.map(queued);
  return n as SavedConversation;
}
/** Name of a project in the archive. Only these two fields matter there, so damaged entries can still be listed. */
export const readTitle = (d: { state?: unknown; stan?: unknown }) => { const s = (d.state ?? convert(d.stan)) as { name?: string; title: string }; return s.name || s.title; };
/** Settings, without checking the values: the app does that itself. */
export const readSettings = (d: unknown) => (isOldSettings(d) ? convert(d) : d);
export const isOldSettings = (d: unknown): d is Unchecked => isPlain(d) && Object.keys(d).some(k => ['wyglad', 'jezyk', 'powitane', 'agenci', 'tryb', 'dostep'].includes(k));
export const readBackup = (d: Unchecked | null): unknown => (d?.openblips === 1 && isPlain(d.ustawienia) ? { openblips: FORMAT, version: d.wersja, when: d.kiedy, settings: convert(d.ustawienia), team: isPlain(d.zespol) ? convert(d.zespol) : undefined, skills: Array.isArray(d.skille) ? d.skille.map((s: { id?: unknown; pliki?: unknown } | null) => ({ id: s?.id, files: s?.pliki })) : undefined } : d);
/** Where the user was before the update, written by the previous version. */
export const readHandover = (d: unknown): unknown => { if (!isPlain(d) || !('kiedy' in d)) return d; const { z, ...rest } = d; return { fromVersion: z, ...convert(rest) }; };
export const readModels = (d: Unchecked) => ({ when: d.when ?? d.kiedy, answer: d.answer ?? d.odp });
export const readSkillInfo = (d: Unchecked) => ({ folder: d.folder, addedAt: d.addedAt ?? d.dodano, ...(isPlain(d.source) && { source: { ...d.source, repo: String(d.source.repo ?? '').slice(0, 140) } }) });

/** Keeps the original next to the new file, in case someone goes back to an older version of the app. Never overwrites an earlier copy. */
export function keepOriginal(file: string, copy: string) { try { fs.copyFileSync(file, copy, fs.constants.COPYFILE_EXCL); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e; } }
