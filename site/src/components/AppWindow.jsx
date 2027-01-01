import { Fragment } from 'react';
import { colorOf } from '../looks.js';
import { CREW, PROMPT, STEPS } from '../run.js';
import { AgentBlip } from './AgentBlip.jsx';
import { Sheet } from './Sheet.jsx';

/** What an agent is doing at a step: 'done', 'now' or 'waiting'. Agents and steps share the same order. */
export const stateOf = (agent, step) => agent < step ? 'done' : agent === step ? 'now' : 'waiting';
/** The same as eyes and motion for AgentBlip. */
export const lookOf = (agent, step) => ({ mood: { done: 'done', now: STEPS[agent].mood, waiting: 'waiting' }[stateOf(agent, step)], alive: agent === step });

const PauseIcon = ({ stopped }) => <svg className="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">{stopped ? <path d="M4.5 2.6v10.8a.8.8 0 0 0 1.2.7l8.3-5.4a.8.8 0 0 0 0-1.4L5.7 1.9a.8.8 0 0 0-1.2.7z" /> : <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />}</svg>;

/** A simplified drawing of the app's window: the project with its team, the conversation and the work. Below 900 px only the work is left.
 *  A screen reader gets one fixed description and the buttons. What changes every few seconds is hidden from it. */
export const AppWindow = ({ t, roles, lang, step, select, pause }) => <div className="window" role="group" aria-label={t.windowLabel}>
  <p className="sr-only">{t.windowText}</p>
  <div className="window-side">
    <div className="window-new" aria-hidden="true">{t.newProject}</div>
    <div className="window-project">
      <p aria-hidden="true">Snail Mail</p>
      {CREW.map((role, i) => <button key={role} type="button" aria-pressed={i === step} onClick={() => select(i)} style={{ '--a': colorOf(role) }}>
        <AgentBlip role={role} size={34} {...lookOf(i, step)} />
        <span><b>{roles[role].name}</b><span aria-hidden="true" data-state={stateOf(i, step)}>{{ done: t.done, now: STEPS[i].doing[lang], waiting: t.waiting }[stateOf(i, step)]}</span></span>
      </button>)}
    </div>
  </div>

  <div className="window-chat" aria-hidden="true">
    <div className="window-relay">{CREW.map((role, i) => <Fragment key={role}>
      {i > 0 && <i data-state={stateOf(i, step)} style={{ '--from': colorOf(CREW[i - 1]), '--to': colorOf(role) }} />}
      <span data-state={stateOf(i, step)} style={{ '--a': colorOf(role) }}><AgentBlip role={role} size={25} {...lookOf(i, step)} /><b>{roles[role].name}</b></span>
    </Fragment>)}</div>
    <div className="window-talk">
      <p className="window-you">{PROMPT[lang]}</p>
      {/* All messages share one place, so the window is as tall as the longest of them and never jumps. */}
      <div className="grid">{STEPS.map(({ id, role, quote }, i) => <div key={id} className="window-message" data-shown={i === step || undefined} style={{ '--a': colorOf(role ?? 'planner') }}>
        <AgentBlip role={role ?? 'planner'} size={44} mood={role ? STEPS[i].mood : 'done'} alive={Boolean(role) && i === step} />
        <div><b>{roles[role ?? 'planner'].name}</b><p>{quote[lang]}</p></div>
      </div>)}</div>
    </div>
  </div>

  <div className="window-sheet" aria-hidden="true"><Sheet stage={Math.min(step + 1, 4)} lang={lang} /></div>
  {pause && <button type="button" className="window-pause" aria-pressed={pause.stopped} aria-label={pause.stopped ? t.resume : t.pause} onClick={pause.toggle}><PauseIcon stopped={pause.stopped} /></button>}
</div>;
