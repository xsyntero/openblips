---
name: game-feel
description: How to make a game respond well: movement, hits, sound of action without sound, forgiving controls. Read it when you write or improve the controls and the main loop.
---
# A game that answers the hand

Controls first. Play with one moving square until moving it alone is pleasant, and only then add the rest.

The loop:
- Use requestAnimationFrame, count dt in seconds and cap it at about 0.05, so that a slow frame doesn't throw things through walls. For physics that must be exact, step it in fixed 1/120 s pieces.
- Read input into a state (pressed or not) and use it in the step. Don't move things inside key events.
- Call preventDefault for arrows and Space, so the page doesn't scroll. Set touch-action: none on the playing field.

Movement:
- Speed up and slow down in 80 to 150 ms. No acceleration feels dead, too much feels like ice.
- Forgive: accept a jump pressed 100 ms too early, allow one 80 ms after leaving the edge, make the player's hit box a little smaller than the drawing and pickups a little bigger.
- On a phone the finger covers the spot it touches. Put the controlled thing above the finger or steer by relative movement, and accept touch anywhere.

Every event that matters gets two or three answers at once: a flash of 60 ms, a small scale change, a few particles, a 2 to 6 px shake that fades out, a short stop of 40 to 80 ms at a strong hit. Small events get small answers, or nothing will feel big. Switch off shake and flashes under prefers-reduced-motion.

Losing must be readable: stop for half a second and show what hit the player. "Play again" works with one key or tap in under a second.
