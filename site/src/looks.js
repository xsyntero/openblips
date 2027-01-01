// The looks of the agents come from the app, so the site can never show a different color or head.
import { COLORS, ROLE_LOOKS } from '../../src/appearance.mjs';

/** In the order of the "Meet the team" table in the README. */
export const ROLES = ['planner', 'researcher', 'builder', 'coder', 'analyst', 'toolmaker', 'artist', 'soundDesigner', 'editor', 'translator', 'tester'];
export const colorOf = role => COLORS[ROLE_LOOKS[role].color][0];
/** The shade for thin signs and text on dark. */
export const textColorOf = role => COLORS[ROLE_LOOKS[role].color][2];
export const headOf = role => ROLE_LOOKS[role].head;
