// The microphone next to the message field and the window that downloads the speech model. In the brand's mint, the same in both themes.
import { useEffect, useState, type ComponentProps } from 'react';
import { Check, LoaderCircle, Mic, X } from 'lucide-react';
import { set, useStore } from '../store.ts';
import { dictate, discardDictation, downloadSpeech, stopDownload } from '../dictation.ts';
import { T } from '../text.ts';
import { clsx, Hint, Modal } from './primitives.tsx';
import { BRAND } from './logo.tsx';
import type { SpeechState } from '../../src/shared/ipc.ts';

const MINT = { background: BRAND.mint, color: BRAND.ink }, SOFT = { background: `color-mix(in srgb, ${BRAND.mint} 24%, transparent)`, color: 'var(--ink)' }, megabytes = (b: number) => Math.round(b / 1e6);
function Time({ from }: { from: number }) {
  const [, tick] = useState(0); useEffect(() => { const t = setInterval(() => tick(x => x + 1), 250); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((Date.now() - from) / 1000)); return <span className="tabular-nums" aria-hidden="true">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>;
}
export function Microphone({ disabled, className }: { disabled?: boolean | undefined; className?: string }) {
  const d = useStore(s => s.dictation), speech = useStore(s => s.speech), t = T.dictation, recording = d?.phase === 'recording', busy = d?.phase === 'recognizing', percent = speech?.state === 'downloading' ? Math.floor(speech.done / speech.total * 100) : null;
  const label = recording ? t.finish : busy ? t.recognizing : percent !== null ? t.downloading(percent) : t.dictate;
  return <div className={clsx('flex items-center gap-1', className)}>
    {recording && <Hint t={t.discardHint} side="top"><button type="button" id="discardDictation" className="icon-btn" aria-label={t.discard} onClick={discardDictation}><X size={17} /></button></Hint>}
    <Hint t={label} side="top"><button type="button" id="microphone" aria-label={label} aria-busy={busy || undefined} disabled={(disabled && !d) || busy} style={recording ? MINT : SOFT} className={recording ? 'flex h-10 items-center gap-2 rounded-full pr-3.5 pl-3 text-[14px] font-semibold transition-transform active:scale-95' : 'grid size-10 place-items-center rounded-full transition-transform hover:brightness-95 active:scale-95 disabled:opacity-40'} onClick={dictate}>
      {recording ? <><i className="size-2.5 flex-none animate-pulse rounded-full bg-current" /><Time from={d.from!} /><Check size={17} strokeWidth={2.6} /></> : d ? <LoaderCircle size={18} className="animate-spin" /> : <Mic size={19} />}</button></Hint>
    <span role="status" className="sr-only">{recording ? t.recording : busy ? t.recognizing : ''}</span>
  </div>;
}
export const SpeechProgress = ({ speech }: { speech: SpeechState }) => <div className="w-full"><div id="speechProgress" role="progressbar" aria-label={T.dictation.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(speech.done / speech.total * 100)} className="h-2.5 overflow-hidden rounded-full bg-tint shadow-[inset_0_0_0_1px_var(--line-strong)]"><div className="h-full rounded-full transition-transform duration-300" style={{ transform: `translateX(${(speech.done / speech.total - 1) * 100}%)`, background: BRAND.mint }} /></div>
  <p className="mt-1.5 text-[13.5px] text-quiet tabular-nums">{T.dictation.progress(megabytes(speech.done), megabytes(speech.total))}</p></div>;
export const MintButton = ({ className, ...p }: ComponentProps<'button'>) => <button type="button" {...p} style={MINT} className={clsx('btn hover:brightness-95', className)} />;
/** Asks before the first download. Closing it does not stop a download that is already running. */
export function SpeechDialog() {
  const open = useStore(s => s.speechDialog), speech = useStore(s => s.speech), failed = useStore(s => s.speechProblem), t = T.dictation, running = speech?.state === 'downloading', close = () => set({ speechDialog: false, speechProblem: null });
  useEffect(() => { if (running) set({ speechProblem: null }); }, [running]); if (!speech) return null; const begun = speech.done > 0;
  return <Modal id="speechDialog" open={open} onOpenChange={o => !o && close()} title={running ? t.downloadingTitle : t.askTitle} description={running ? t.downloadingHint : t.ask(megabytes(speech.total))}>
    {(running || begun) && <div className="mt-4"><SpeechProgress speech={speech} /></div>}
    {failed && !running && <p role="alert" className="mt-3 text-[13.5px] text-bad">{t.problems[failed as 'offline'] ?? t.problems.error}</p>}
    <div className="mt-5 flex flex-wrap justify-end gap-2">{running ? <><button type="button" id="stopSpeech" className="btn" onClick={stopDownload}>{t.stop}</button><MintButton id="hideSpeech" onClick={close}>{t.hide}</MintButton></>
      : <><button type="button" id="notNow" className="btn" onClick={close}>{t.later}</button><MintButton id="downloadSpeech" onClick={downloadSpeech}>{begun ? t.resume : t.download}</MintButton></>}</div>
  </Modal>;
}
