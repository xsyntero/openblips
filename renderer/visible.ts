// A list that draws only the rows in view and a few around them, so 400 projects cost as much as 20. Each row stands at its place by a transform: when one opens, the others glide.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';

/** `heights`: how tall each row is; keep the same array until something changes. Returns where each row starts, the height of the whole list and which rows to draw (from `first` up to, not including, `last`). */
export function useVisible(box: RefObject<HTMLElement | null>, heights: number[], spare = 5) {
  const tops = useMemo(() => { const t = [0]; for (const h of heights) t.push(t.at(-1)! + h); return t; }, [heights]), count = heights.length, tall = useRef(0), [range, setRange] = useState<[first: number, last: number]>([0, 24]);
  // The height of the box is remembered: reading it during every scroll would make the browser lay out the page again.
  const look = () => {
    const e = box.current; if (!e) return; tall.current ||= e.clientHeight;
    const rowAt = (y: number) => { let a = 0, b = count; while (a < b) { const m = (a + b) >> 1; if (tops[m + 1]! <= y) a = m + 1; else b = m; } return a; };
    const first = Math.max(0, rowAt(e.scrollTop) - spare), last = Math.min(count, rowAt(e.scrollTop + tall.current) + spare + 1);
    setRange(r => (r[0] === first && r[1] === last ? r : [first, last]));
  };
  useLayoutEffect(look, [tops]);
  useEffect(() => { const o = new ResizeObserver(() => { tall.current = box.current!.clientHeight; look(); }); o.observe(box.current!); return () => o.disconnect(); }, [tops]);
  return { tops, total: tops[count]!, first: Math.min(range[0], count), last: Math.min(range[1], count), onScroll: look };
}
