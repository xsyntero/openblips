---
name: color-and-type
description: How to choose colors and fonts that belong to one project and no other. Read it when you start the look of a project or when it looks like a template.
---
# Colors and letters with a reason

Start from the subject, not from a palette. Write down five real things from its world (rye flour, an oven door, a paper bag, a chalk sign, morning light) and take the colors from them.

Colors:
- Build it from: a background that isn't pure white or pure black, a text color leaning the same way, one strong color used rarely, and one or two helpers for quiet areas and lines.
- The strong color covers about a tenth of the screen and marks what matters. If everything is strong, nothing is.
- Keep them as custom properties in :root, named by job (--paper, --ink, --accent), not by color.
- Helpers made with color-mix(in oklch, ...) always match. Check text at 4.5:1, also on the strong color and on buttons under the mouse.
- Avoid the looks everyone has seen: violet to blue gradients, near-black with one neon color, cream with terracotta and a serif. If the subject truly asks for one of them, change something essential.

Type:
- One font with character for headings and one calm font for reading, or one family in two very different weights. They differ clearly or not at all.
- Use four or five sizes, each at least 1.25 times bigger than the last one. Headings have line-height of 1 to 1.15 and slightly tighter letters, text has 1.5 to 1.65.
- Use real typographic signs of the language: quotation marks, dashes, non-breaking spaces after one-letter words in Polish.
- Numbers in tables and counters get font-variant-numeric: tabular-nums.

Test: cover the name and the logo. Can you still tell what the project is about? If not, go back to the five things.
