---
name: web-sound
description: How to make pleasant sounds and quiet music in code with the Web Audio API. Read it before you add any sound.
---
# Sound from code

Set up once:
- One AudioContext, created or resumed after the first pointerdown or keydown. Before that, calls to play do nothing and throw no errors.
- Everything goes through a master gain (about 0.3) and a DynamicsCompressor, so that many sounds at once don't crackle. The off button turns the master down to zero within 50 ms.
- A function such as play('coin') is called from the project's events. Sounds stay in one file, apart from the rules of the game.

One sound:
- An oscillator, a gain with an envelope, sometimes a filter. Attack 2 to 10 ms, then exponentialRampToValueAtTime down to 0.001, never to 0. Without an envelope every sound clicks.
- Call stop() after the sound ends, and let the nodes go. Don't keep hundreds of them.
- Change the pitch by up to 5% each time, or a repeated sound becomes tiresome.

Recipes to start from:
- Press: triangle 400 Hz, 40 ms, very quiet.
- Gain: two sine notes one after the other, such as 660 and 990 Hz, 70 ms each.
- Jump: a square wave through a low-pass filter, 200 to 500 Hz in 120 ms.
- Hit: 80 ms of noise through a low-pass filter falling from 2000 to 200 Hz, with a sine at 90 Hz.
- Losing: three notes going down, slower, softer.
- Wind, rain, sea: looped noise through a filter that an LFO moves slowly.

Music:
- Choose five notes of one scale (pentatonic) and any order will sound good. Schedule notes ahead by the context's currentTime, not with setTimeout alone.
- It is at least twice as quiet as the effects, and stops when the tab is hidden.

You can't hear the result, so check in the browser that there are no errors, that the button works and the choice survives a reload. When you hand in, ask the user to listen and say what is too loud.
