---
name: responsive-layout
description: How to build one layout that fits a phone, a tablet and a wide screen. Read it before you write the CSS of a page or a tool.
---
# One layout, every width

Start from 360 px and let the content say when it needs a change. Put a breakpoint where the layout breaks, not where a device ends.

Tools, from the simplest:
- Flowing text needs max-width and margin, nothing more.
- Rows of similar things: grid with repeat(auto-fit, minmax(min(100%, 260px), 1fr)). It needs no breakpoints.
- Rows of small things (tags, buttons): flex with flex-wrap and gap.
- Sizes that grow: clamp(min, something + vw, max). Always combine vw with rem, or the text won't grow when the reader zooms.
- Space between things comes from gap on the parent, not from margins on the children.

What usually breaks:
- Horizontal scrolling comes from fixed widths, long words, wide tables and 100vw. Give grid and flex children min-width: 0, text overflow-wrap: anywhere, pictures max-width: 100%. Put a wide table into its own scrolling box.
- 100vh on a phone hides the bottom under the browser bar. Use 100dvh, with min-height instead of height.
- Pictures without width and height make the page jump. Set both, or aspect-ratio.
- Things that appear on hover don't exist on a phone. Show them always, or after a tap.
- A sticky bar takes a third of a phone held sideways. Keep it low or let it go under 480 px of height.

Look at 360, 768, 1280 and 1920 px before you hand in. On the widest one, content doesn't stretch without end, and it doesn't huddle in the middle of an empty field either.
