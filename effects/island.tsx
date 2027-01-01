// A React element inside an ordinary page. It lives in its own shadow root, so the page's styles and the element's styles don't touch. Its words come from the page's HTML, which stays visible without the script.
import { createContext, useContext, type ComponentType } from 'react'; import { createRoot } from 'react-dom/client'; import { flushSync } from 'react-dom'; import { LayoutGroup, MotionConfig } from 'motion/react';
import { each, onStill, still, style } from './shared.ts';
const Root = createContext<ShadowRoot | null>(null); export const useRoot = () => useContext(Root)!;
// Colors: --fx-surface (cards), --fx-ink (text), --fx-accent, --fx-on-accent, set by the page on the element. The rest is mixed from them.
const BASE = `:host{display:block;font-family:inherit;-webkit-text-size-adjust:100%}
.fx{--surface:var(--fx-surface,#fff);--ink:var(--fx-ink,#262626);--accent:var(--fx-accent,#262626);--on-accent:var(--fx-on-accent,#fff);--panel:var(--fx-panel,color-mix(in srgb,var(--ink) 5%,var(--surface)));--soft:color-mix(in srgb,var(--ink) 76%,var(--surface));--line:color-mix(in srgb,var(--ink) 16%,var(--surface));--mark:color-mix(in srgb,var(--ink) 50%,var(--surface));color:var(--ink);font-size:16px;line-height:1.4;letter-spacing:normal;text-align:start;text-transform:none;font-weight:400}
.fx *,.fx ::before,.fx ::after{box-sizing:border-box;margin:0;padding:0}.fx :is(button,input){font:inherit;color:inherit;border:0;background:none}.fx button{cursor:pointer;-webkit-tap-highlight-color:transparent}.fx ul{list-style:none}.fx :is(h2,h3){font:inherit}.fx svg{display:block;flex:none}
.fx :focus-visible{outline:3px solid var(--ink);outline-offset:3px}.fx .gone{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (prefers-reduced-motion:reduce){.fx *{transition-duration:.01ms!important;animation:none!important}}`;
let count = 0;
export function island<Data extends object>(name: string, read: (el: HTMLElement) => Data, View: ComponentType<Data & { id: string }>, css: string) {
  style(`:where([data-fx="${name}"]){display:block}`);
  each(name, el => {
    const data = read(el); let shadow: ShadowRoot; try { shadow = el.attachShadow({ mode: 'open' }); } catch { throw new Error(`put data-fx="${name}" on a <div>, not on <${el.localName}>`); }
    const sheet = document.createElement('style'), box = document.createElement('div'); sheet.textContent = BASE + css; box.className = `fx ${name}`; shadow.append(sheet, box);
    const root = createRoot(box), id = `fx${++count}`, draw = () => root.render(<Root value={shadow}><MotionConfig reducedMotion={still() ? 'always' : 'user'}><LayoutGroup id={id}><View {...data} id={id} /></LayoutGroup></MotionConfig></Root>); flushSync(draw); onStill(draw);
  });
}
export const textOf = (e: Element | null | undefined) => e?.textContent.replace(/\s+/g, ' ').trim() ?? '';
