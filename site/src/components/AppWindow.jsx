import { Fragment } from 'react';
import { colorOf } from '../looks.js';
import { CREW, PROMPT, STEPS } from '../run.js';
import { AgentBlip } from './AgentBlip.jsx';
import { Sheet } from './Sheet.jsx';

/** What an agent is doing at a step: 'done', 'now' or 'waiting'. Agents and steps share the same order. */
export const stateOf = (agent, step) => agent < step ? 'done' : agent === step ? 'now' : 'waiting';
/** The same as eyes and motion for AgentBlip. */
export const lookOf = (agent, step) => ({ mood: { done: 'done', now: STEPS[agent].mood, waiting: 'waiting' }[stateOf(agent, step)], alive: agent === step });

/** A simplified drawing of the app's window: the project with its team, the conversation and the work. Below 900 px only the work is left. */
export const AppWindow = ({ t, roles, lang, step, select }) => <div className="window" role="group" aria-label={t.windowLabel}>
  <div className="window-side">
    <div className="window-new" aria-hidden="true">{t.newProject}</div>
    <div className="window-project">
      <p>Snail Mail</p>
      {CREW.map((role, i) => <button key={role} type="button" aria-pressed={i === step} onClick={() => select(i)} style={{ '--a': colorOf(role) }}>
        <AgentBlip role={role} size={34} {...lookOf(i, step)} />
        <span><b>{roles[role].name}</b><span data-state={stateOf(i, step)}>{{ done: t.done, now: STEPS[i].doing[lang], waiting: t.waiting }[stateOf(i, step)]}</span></span>
      </button>)}
    </div>
  </div>

  <div className="window-chat">
    <div className="window-relay" aria-hidden="true">{CREW.map((role, i) => <Fragment key={role}>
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

  <div className="window-sheet"><Sheet stage={Math.min(step + 1, 4)} lang={lang} /></div>
</div>;
