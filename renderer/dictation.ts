// Dictation in the window: it only records. The sound goes straight to the main process, and the text comes back to the message field.
import { addText, continueUpdate, current, notify, set } from './store.ts';
import { T } from './text.ts';
import type { Recognized } from '../src/shared/ipc.ts';
import type { Texts } from '../src/i18n.ts';

/** One recording. Until the microphone starts there is only the project the text will go to. */
interface Recording { project: string | null; recorder?: MediaRecorder; stream?: MediaStream; timer?: ReturnType<typeof setTimeout> }
type Problem = keyof Texts['dictation']['problems'];
const api = window.team, RATE = 16000, LIMIT = 300_000;
let session: Recording | null = null;     // { project, recorder, stream, timer }: one recording at a time

const problem = (k: Problem) => notify(T.dictation.problems[k] ?? T.dictation.problems.error, ...(k === 'blocked' ? [() => api.microphoneSettings(), T.dictation.openSettings] : []) as [undo?: () => unknown, label?: string]);
function end(a: Recording) { clearTimeout(a.timer); a.stream?.getTracks().forEach(t => t.stop()); if (session === a) { session = null; set({ dictation: null }); continueUpdate(); } }
/** One button: it starts the recording and ends it. Without the model it asks about downloading. */
export function dictate() {
  if (session) return finishDictation(); if (current().speech?.state !== 'ready') return set({ speechDialog: true });
  return start();
}
/** The end of speaking. While the microphone is still starting there is nothing to recognize yet. */
export function finishDictation() { const a = session; if (!a) return; if (!a.recorder) return end(a); if (a.recorder.state !== 'inactive') a.recorder.stop(); }
export function discardDictation() { const a = session; if (!a || current().dictation?.phase === 'recognizing') return; if (a.recorder) a.recorder.onstop = null; end(a); document.getElementById('field')?.focus(); }

async function start() {
  const a: Recording = session = { project: current().active }; set({ dictation: { phase: 'starting' } }); api.prepareSpeech();     // the model loads while the user speaks
  try { a.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { if (session !== a) return; end(a); return problem(({ NotFoundError: 'noMicrophone', NotAllowedError: 'blocked', NotReadableError: 'busy' } as Record<string, Problem>)[(e as Error).name] ?? 'error'); }
  if (session !== a) return end(a);     // given up in the meantime
  const parts: Blob[] = [], r = a.recorder = new MediaRecorder(a.stream); r.ondataavailable = e => parts.push(e.data); r.onstop = () => recognize(a, new Blob(parts, { type: r.mimeType }));
  r.start(); a.timer = setTimeout(finishDictation, LIMIT); set({ dictation: { phase: 'recording', from: Date.now() } });
}
async function recognize(a: Recording, sound: Blob) {
  clearTimeout(a.timer); a.stream!.getTracks().forEach(t => t.stop()); set({ dictation: { phase: 'recognizing' } });
  // A very short click records nothing that could be decoded.
  const samples = await sound.arrayBuffer().then(b => new OfflineAudioContext(1, 1, RATE).decodeAudioData(b)).then(b => b.getChannelData(0), () => null);
  const r: Recognized = samples ? await api.recognizeSpeech(samples).catch(() => ({ error: 'error' as const })) : { text: '' };
  if (r.text) addText(a.project, r.text); end(a); if (r.error) problem(r.error); else if (!r.text) problem('nothing');
}

export async function downloadSpeech() {
  const r = await api.downloadSpeech(); if (r === 'stopped') return;
  if (r === 'ready') { set({ speechDialog: false }); notify(T.dictation.ready); } else set({ speechProblem: r });
}
export const stopDownload = () => api.stopDownload(), deleteSpeech = async () => { discardDictation(); await api.deleteSpeech(); notify(T.dictation.deleted); };

// Esc throws the recording away, unless something on top of the conversation should close first.
addEventListener('keydown', e => { const s = current(); if (e.key !== 'Escape' || !session || s.section || s.preview || s.speechDialog || document.getElementById('menu')) return; e.preventDefault(); e.stopPropagation(); discardDictation(); }, true);
