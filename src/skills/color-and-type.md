---
name: color-and-type
description: How to choose colors, fonts and shapes that belong to one project and no other. Read it when you start the look of a project or when it looks like a template.
---
# Colors and letters with a reason

Start from the subject, not from a palette. Write down five real things from its world (rye flour, an oven door, a paper bag, a chalk sign, morning light) and take the colors from them. Skip the first color everyone links with the field: blue for software, green for health, brown for a bakery.

Two templates to stay away from. Fixing one often lands in the other:
- The loud one: violet to blue gradients, gradient text, glows, glass, near-black with one neon color.
- The tasteful one: white or cream with everything in rounded cards, a thin gray border and a soft shadow, one timid accent, a serif headline with clay red. Its small signs: an icon in a tinted square at the start of every row, a colored stripe along one side of a card, a dot beside every label, tiny spaced capitals above headings, one word of the headline in another color or in italics, "01, 02, 03" over things that aren't steps, facts joined with middle dots, an arrow after every link.
One such sign may have a reason. Three together are a template. If the user has brand colors, they come first.

Colors:
- Be brave with area: a whole section or the whole first screen in a real color says more than an accent on white. Or choose one strong color used rarely. Decide which, and hold to it.
- The text color leans toward the background color. Pure black on pure white only on purpose.
- Keep colors as custom properties in :root, named by job (--paper, --ink, --accent). Helpers made with color-mix(in oklch, ...) always match.
- Check text at 4.5:1, also on colored areas and on buttons under the mouse.

Type:
- Choose the heading font by the voice of the subject, not by habit: narrow and loud like a poster, wide and confident, soft and round, an elegant serif, a technical grotesque. Compare three from the list. The first one that comes to mind is the one every project gets, Bricolage Grotesque most of all.
- Next to it one calm font for reading, or one family in two very different weights. They differ clearly or not at all.
- Four or five sizes with real distance between them. The biggest is big enough to be a picture: clamp() up to 6rem or more for a short headline. Headings have line-height of 1 to 1.15, text has 1.5 to 1.65.
- Use the typographic signs of the language: quotation marks, dashes, non-breaking spaces after one-letter words in Polish.
- Numbers in tables and counters get font-variant-numeric: tabular-nums.

Shapes: two corner sizes at most, and a reason for them. Separate with space, a change of background or a line before you reach for a box. Never a card inside a card. Spacing comes from one scale, small inside a group and large between groups.

Test: cover the name and the logo. If the page could just as well sell insurance, go back to the five things.
