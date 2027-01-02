// How agents look: the colors and head shapes to choose from. Used by the window and the main process.
/** Name → [head color, name color in the light theme, name color in the dark one]. test/agents.ts guards the contrast. */
export const COLORS = {
  amber: ['#f5b83d', '#8a5a00', '#f5c257'], coral: ['#ff7a4f', '#b83e14', '#ff9573'], green: ['#2fc48b', '#0f7a52', '#54d6a3'], pink: ['#ff7eb6', '#b32a6d', '#ff9bc7'], blue: ['#4fa3ff', '#1763b8', '#7dbbff'],
  violet: ['#a98bff', '#6a43c9', '#bda6ff'], turquoise: ['#35c5d6', '#0b6b78', '#62d5e3'], lime: ['#b4d440', '#566600', '#c3df62'], cherry: ['#ff6b78', '#b8273a', '#ff929c'], sand: ['#d9b38c', '#7c5528', '#e0c09f'], silver: ['#aab6c8', '#4f5d73', '#c2ccda'],
} as const;
export type Color = keyof typeof COLORS;
/** Head shapes, each with its own eyes. The drawings are in renderer/components/blip.tsx. */
export const HEADS = ['soft', 'box', 'ball', 'balloon', 'crystal', 'capsule', 'house', 'bucket', 'cone', 'ears', 'cloud'] as const;
export type Head = typeof HEADS[number];
export const ROLE_LOOKS = {
  planner: { color: 'amber', head: 'soft' }, builder: { color: 'coral', head: 'box' }, coder: { color: 'green', head: 'ball' }, artist: { color: 'pink', head: 'balloon' }, tester: { color: 'blue', head: 'crystal' },
  researcher: { color: 'cherry', head: 'cloud' }, analyst: { color: 'sand', head: 'cone' }, soundDesigner: { color: 'turquoise', head: 'house' }, editor: { color: 'violet', head: 'capsule' }, translator: { color: 'lime', head: 'bucket' }, toolmaker: { color: 'silver', head: 'ears' },
} as const satisfies Record<string, { color: Color; head: Head }>;
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
export type Effort = typeof EFFORTS[number];
export const SIZES = [1, 1.15, 1.3] as const;
export type Size = typeof SIZES[number];
export const THEMES = ['auto', 'light', 'dark'] as const;
export type Theme = typeof THEMES[number];
