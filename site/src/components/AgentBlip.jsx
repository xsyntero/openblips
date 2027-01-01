import { Blip } from '../../../renderer/components/blip.jsx';
import { colorOf, headOf } from '../looks.js';

/** The app's Blip with the looks of a role. `--a` is its color, also for the antenna wave. */
export const AgentBlip = ({ role, mood, alive, size }) => <span className="block flex-none" style={{ '--a': colorOf(role) }}><Blip head={headOf(role)} mood={mood} alive={alive} size={size} /></span>;
