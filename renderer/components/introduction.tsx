// First run: a show of how the team works, then connecting Claude. The second step also comes back later, when Claude stops being available.
import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Download, FileText, LoaderCircle, RotateCcw, UserRound, type LucideIcon } from 'lucide-react';
import { useStore, signInNow, installClaude, checkClaude, finishIntroduction, page, changeLanguage } from '../store.ts';
import { capitalize, T } from '../text.ts';
import { LANGUAGES } from '../../src/i18n.ts';
import { clsx, AgentName, STILL, Face, Choice } from './primitives.tsx';
import { Wordmark, LogoMark } from './logo.tsx';
import type { StepCode, NowCode } from '../../src/shared/conversation.ts';

type Who = 'planner' | 'builder' | 'artist' | 'tester';
const ORDER: Who[] = ['planner', 'builder', 'artist', 'tester'], DOING: Record<Who, StepCode | NowCode> = { planner: 'plans', builder: 'writes', artist: 'fixes', tester: 'screen' }, END = ORDER.length;
const Layer = ({ visible, children }: { visible: boolean; children: ReactNode }) => <motion.g initial={false} animate={{ opacity: visible ? 1 : 0 }} transition={{ duration: .5 }}>{children}</motion.g>;
const Leaf = ({ x, y, rotation, d = 26 }: { x: number; y: number; rotation: number; d?: number }) => <path d={`M0 0C${d * .5} ${-d * .55} ${d * .5} ${-d * 1.2} 0 ${-d * 1.7}C${-d * .5} ${-d * 1.2} ${-d * .5} ${-d * .55} 0 0Z`} transform={`translate(${x} ${y}) rotate(${rotation})`} />;
/** A page being built before your eyes: first a sketch, then blocks, colors and a check. */
function Page({ stage }: { stage: number }) {
  return <svg viewBox="0 0 340 196" className="block w-full" aria-hidden="true">
    <defs><clipPath id="corner"><rect width="340" height="196" rx="16" /></clipPath></defs>
    <g clipPath="url(#corner)"><rect width="340" height="196" fill="#fdfdfb" />
      <Layer visible={stage === 0}><g fill="none" stroke="#a9a49b" strokeWidth="1.8" strokeDasharray="5 5"><rect x="24" y="22" width="60" height="12" rx="4" /><rect x="24" y="62" width="140" height="22" rx="5" /><path d="M24 101h128M24 116h108" /><rect x="24" y="140" width="84" height="28" rx="14" /><rect x="196" y="22" width="120" height="152" rx="14" /></g></Layer>
      <Layer visible={stage === 1}><g fill="#dcd9d2"><rect x="24" y="22" width="60" height="12" rx="4" /><rect x="24" y="60" width="140" height="13" rx="4" /><rect x="24" y="78" width="104" height="13" rx="4" /><rect x="24" y="104" width="136" height="6" rx="3" /><rect x="24" y="116" width="112" height="6" rx="3" /><rect x="24" y="140" width="84" height="28" rx="14" /><rect x="196" y="22" width="120" height="152" rx="14" /></g></Layer>
      <Layer visible={stage >= 2}><rect width="340" height="196" fill="#eef3e4" /><g fill="#23452f"><rect x="24" y="22" width="60" height="12" rx="4" /><rect x="24" y="60" width="140" height="13" rx="4" /><rect x="24" y="78" width="104" height="13" rx="4" /></g><g fill="#7f9582"><rect x="24" y="104" width="136" height="6" rx="3" /><rect x="24" y="116" width="112" height="6" rx="3" /></g>
        <rect x="24" y="140" width="84" height="28" rx="14" fill="#23452f" /><rect x="44" y="151" width="44" height="6" rx="3" fill="#eef3e4" /><rect x="196" y="22" width="120" height="152" rx="14" fill="#cfe0b8" />
        <g fill="#3a8453"><Leaf x={256} y={130} rotation={0} d={38} /><Leaf x={256} y={130} rotation={-46} d={32} /><Leaf x={256} y={130} rotation={46} d={32} /></g><g fill="#5fa86f"><Leaf x={256} y={132} rotation={-78} d={23} /><Leaf x={256} y={132} rotation={78} d={23} /><Leaf x={256} y={130} rotation={22} d={27} /></g><path d="M230 126h52l-6 34a6 6 0 0 1-6 5h-28a6 6 0 0 1-6-5z" fill="#d9774a" /><rect x="226" y="122" width="60" height="11" rx="4" fill="#c4633a" /></Layer>
      {stage === 3 && <motion.g initial={{ x: 150, y: 24 }} animate={{ x: 78, y: 152 }} transition={{ duration: .9, ease: [.4, 0, .2, 1] }}><motion.circle r="16" fill="none" stroke="#1763b8" strokeWidth="2.5" initial={{ opacity: 0, scale: .3 }} animate={{ opacity: [0, 1, 0], scale: [.3, 1, 1.5] }} transition={{ delay: .9, duration: .6 }} /><path d="M0 0l0 21 5.5-5 4 9 4.5-2-4-8.5 7.5-.5z" fill="#1b1a1f" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /></motion.g>}
    </g></svg>;
}
/** Plays once and stays on the finished page. Clicking an agent shows its part. */
function Scene() {
  const roles = useStore(s => s.roles), without = STILL || useStore(s => s.settings.animations === false) || matchMedia('(prefers-reduced-motion:reduce)').matches, [stage, setStage] = useState(without ? END : 0), [alone, setAlone] = useState(!without), who = ORDER[stage];
  useEffect(() => { if (!alone || stage >= END) return; const t = setTimeout(() => setStage(stage + 1), stage === 3 ? 2300 : 1900); return () => clearTimeout(t); }, [stage, alone]);
  return <div role="group" aria-label={T.sceneHint} className="mx-auto w-full max-w-[430px]">
    <div className="relative mx-auto w-[300px] rounded-2xl shadow-[0_0_0_1px_var(--line-strong),0_22px_50px_-22px_rgb(0_0_0/.5)]"><Page stage={Math.min(stage, 3) === 3 && stage === END ? 4 : stage} />
      <AnimatePresence>{stage === END && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -top-3 -right-3 grid size-9 place-items-center rounded-full bg-good text-surface"><Check size={20} strokeWidth={3} /></motion.span>}</AnimatePresence></div>
    <div className="mt-6 flex justify-between px-1">{ORDER.map((k, i) => { const user = i === stage; return <button key={k} type="button" className="scene-agent relative rounded-2xl p-1.5" aria-pressed={user} aria-label={`${roles[k]!.name} ${T.scene[k]}`} onClick={() => { setAlone(false); setStage(i); }}>
      {user && <motion.span layoutId="scene-note" transition={{ type: 'spring', stiffness: 130, damping: 18 }} className="absolute -top-2 -left-1 z-10 grid h-7 w-[23px] place-items-center rounded-[6px] bg-solid text-on-solid shadow-[0_2px_8px_rgb(0_0_0/.35)]"><FileText size={15} strokeWidth={2.4} /></motion.span>}
      <motion.span className="block" animate={{ y: user ? -5 : 0, opacity: user || stage === END ? 1 : .55 }}><Face k={k} size={70} state={user ? 'working' : stage === END ? 'finished' : 'waiting'} now={user ? [DOING[k]] : undefined} /></motion.span></button>; })}</div>
    <p role="status" className="mt-3 flex h-6 items-center justify-center gap-3 text-[15px]">{who ? <span key={who} className="rise"><AgentName k={who} /> {T.scene[who]}</span> : <><span className="rise">{T.sceneEnd}</span><button type="button" className="icon-btn size-7!" aria-label={T.showAgain} title={T.showAgain} onClick={() => { setAlone(true); setStage(0); }}><RotateCcw size={15} /></button></>}</p>
  </div>;
}

interface PointProps { Icon: LucideIcon; title: string; done: boolean; dimmed?: boolean; description: string; children: ReactNode }
const Point = ({ Icon, title, done, dimmed, description: describe, children }: PointProps) => <li className={clsx('flex items-start gap-4 py-4 transition-opacity', dimmed && 'opacity-50')}><span className={clsx('grid size-10 flex-none place-items-center rounded-full', done ? 'bg-good text-surface' : 'bg-tint')}>{done ? <Check size={20} strokeWidth={2.8} /> : <Icon size={18} />}</span><div className="min-w-0 flex-1"><h3 className="text-[15.5px] font-semibold">{title}</h3><p className="text-quiet text-pretty">{describe}</p>{children && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">{children}</div>}</div></li>;
const Waiting = ({ t }: { t: string }) => <p role="status" className="flex items-center gap-2 text-[13.5px]"><LoaderCircle size={15} className="flex-none animate-spin" />{t}</p>;
/** The program and the account. After a click it checks every few seconds, and otherwise each time the user returns to the window. */
export function Connect() {
  const claude = useStore(s => s.claude), checking = useStore(s => s.checking), [waiting, setWaiting] = useState<'program' | 'account' | null>(null), missing = (claude as { reason?: string }).reason === 'missing', { ok } = claude;
  useEffect(() => { setWaiting(null); }, [(claude as { reason?: string }).reason, ok]);
  useEffect(() => { if (ok) return; const f = () => checkClaude(); addEventListener('focus', f); const t = waiting && setInterval(f, 4000); return () => { removeEventListener('focus', f); clearInterval(t!); }; }, [ok, waiting]);
  return <><ul id="connect" className="divide-y divide-line text-left">
    <Point Icon={Download} title={T.program} done={!missing} description={missing ? T.programMissing : T.programReady}>{missing && (waiting === 'program' ? <Waiting t={T.installing} /> : <><button type="button" id="install" className="btn primary" onClick={() => { installClaude(); setWaiting('program'); }}>{T.install}</button><button type="button" className="link" onClick={() => page('claude')}>{T.claudePage}</button></>)}</Point>
    <Point Icon={UserRound} title={T.account} done={ok} dimmed={missing} description={ok ? T.accountReady(capitalize((claude as { plan: string }).plan)) : missing ? T.accountLater : T.accountMissing}>{!ok && !missing && (waiting === 'account' ? <Waiting t={T.signingIn} /> : <><button type="button" id="signInNow" className="btn primary" onClick={() => { signInNow(); setWaiting('account'); }}>{T.signInNow}</button><button type="button" className="link" onClick={() => page('plans')}>{T.plans}</button></>)}</Point>
  </ul>{!ok && <button type="button" id="checkClaude" className="link mt-1 text-[13.5px]" disabled={checking} onClick={checkClaude}>{T.check}</button>}</>;
}
const Screen = ({ id, children }: { id: string; children: ReactNode }) => <section id={id} className="drag-region fixed inset-0 z-30 overflow-y-auto bg-surface"><div className="grid min-h-full place-items-center px-6 pt-14 pb-20">{children}</div></section>;
const TITLE = 'text-[30px] leading-[1.15] font-semibold tracking-[-.025em] text-balance';

/** Claude disappeared or signed out although the app has been used before. */
export const Blocker = () => <Screen id="blocker"><div className="no-drag w-full max-w-[480px]"><h2 className={TITLE}>{T.connect}</h2><p className="mt-2.5 mb-3 text-quiet text-pretty">{T.connectHint}</p><Connect /></div></Screen>;
export function Introduction() {
  const [step, setStep] = useState(1), { ok } = useStore(s => s.claude), language = useStore(s => s.language);
  return <Screen id="intro"><AnimatePresence mode="wait" initial={false}><motion.div key={step} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28, transition: { duration: .12 } }} className="no-drag w-full max-w-[520px] text-center">
    {step === 1 ? <><Scene /><h2 className={`${TITLE} mt-8`}>{T.hello}</h2><p className="mx-auto mt-3 max-w-[46ch] text-[15.5px] text-quiet text-pretty">{T.helloHint}</p><button type="button" id="next" className="btn primary mt-6 h-11! px-7!" onClick={() => setStep(2)}>{T.next}</button></>
      : <div className="mx-auto max-w-[460px]"><h2 className={TITLE}>{ok ? T.connected : T.connect}</h2><p className="mt-2.5 mb-4 text-[15.5px] text-quiet text-pretty">{ok ? T.connectedHint : T.connectHint}</p><Connect />
        {ok && <><ul className="mt-1 grid gap-1 border-t border-line pt-4 text-left text-[13.5px] text-quiet">{T.worthKnowing.map(t => <li key={t} className="flex gap-2.5"><i className="mt-[9px] size-1.5 flex-none rounded-full bg-quiet" />{t}</li>)}</ul><button type="button" id="getStarted" className="btn primary mt-7 h-11! px-7!" onClick={finishIntroduction}>{T.getStarted}</button></>}</div>}
  </motion.div></AnimatePresence>
    <div className="drag-region fixed top-0 left-0 flex h-13 items-center gap-2.5 px-4"><LogoMark /><Wordmark /></div>
    <div className="no-drag fixed bottom-5 left-5"><Choice name="introLanguage" label={T.language} value={language!.language} change={changeLanguage} options={Object.entries(LANGUAGES).map(([k, x]) => [k, x.languageName])} /></div>
    <p className="fixed right-6 bottom-7 text-[13px] text-quiet">{T.stepOf(step, 2)}</p></Screen>;
}
