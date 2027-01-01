---
name: svg-illustration
description: How to draw pictures, scenes, characters and patterns in SVG code so they look designed. Read it before you draw anything bigger than an icon.
---
# Drawing with SVG

Choose one way of drawing and keep it for the whole project: flat shapes, one line weight, cut paper, a stamp, a blueprint. Mixed styles are what makes drawings look accidental.

How to work:
1. Set a viewBox with round numbers, such as 0 0 400 300, and decide where the light comes from.
2. Put down the big silhouette first, in one color. If you can't tell what it is, details won't help.
3. Add three layers: back (pale, low contrast), middle (the subject), front (dark, cut by the edge). Overlapping gives depth, things standing side by side don't.
4. Add one shadow shape and one light shape. Then only the details that say something about the subject.

Craft:
- Use few points and smooth curves: C and S in paths, Q for leaves and waves, rounded ends with stroke-linecap. Hands, faces and animals come out better simplified to a few shapes than drawn faithfully.
- Break the symmetry a little: turn one leaf, make one window dark. Repeat shapes with <use> and change size and angle.
- Take colors from the page with var(--...) and currentColor, so that the drawing belongs to it. Use four to six colors.
- Gradients are for light and depth, not for decoration. Grain made with feTurbulence is heavy, so keep it small.
- Ids of gradients and clip paths are unique in the whole page.
- A drawing that says something gets role="img" and a title. Decoration gets aria-hidden="true".

Look at the result small and big. At 120 px it should still be clear, at full width it shouldn't look empty.
