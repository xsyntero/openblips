import { Blip } from '../../../renderer/components/blip.jsx';
import { colorOf, headOf, textColorOf } from '../looks.js';

/** The app's Blip with the looks of a role. With `gaze` its eyes follow the pointer (useGaze in motion.js). */
export const AgentBlip = ({ role, mood, alive, size, gaze }) => <span className={`block flex-none ${gaze ? 'gaze' : ''}`} style={{ '--a': colorOf(role), '--at': textColorOf(role) }}><Blip head={headOf(role)} mood={mood} alive={alive} size={size} /></span>;
