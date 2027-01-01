---
name: motion
description: How to animate pages and tools with a purpose: what should move, how long and how. Read it before you add transitions or animations.
---
# Movement with a reason

Something moves for one of three reasons: to answer the user's action, to show where a thing came from or went, or to hold the one moment the project is remembered by. If you can't name the reason, leave it still.

Give the project one character of movement, taken from its subject, and describe it in a word: heavy, springy, calm, quick. Write it down once in :root and use nothing else: one curve (--ease) and three times (--quick, --normal, --slow).
- Calm or elegant: 250, 400 and 700 ms, soft landing, no bounce.
- Practical, for work: 120, 200 and 320 ms, cubic-bezier(.2, 0, 0, 1).
- Playful: 150, 250 and 400 ms, a small overshoot such as cubic-bezier(.3, 1.4, .5, 1). Never on errors.

Plan: one signature moment per page (the opening, a drawing that builds itself, a reaction to scrolling) and quiet answers everywhere else. Look through the "effect" tool first: it has finished pictures that fill a screen (liquid metal, water, ribbed glass, a printed poster, smoke, a globe, words that light up). When one of them shows something about this subject, it is the signature moment, and nothing else big moves. When none does, draw your own. The same action always gives the same movement.

Rules:
- Answer to a press or hover within 160 ms, whatever the character. Nobody waits for the signature moment.
- Entering slows down toward the end (ease-out). Leaving takes about two thirds of that time. Linear is only for things that turn or flow without end.
- Further means longer: twice the way takes about a third more time. Ordinary distances are 8 to 24 px. Start scale at .96, not at 0.
- In a group, the most important thing goes first and the next follow after 30 to 60 ms. All of it ends within half a second.

What gives away a template: every section sliding up as it comes into view, cards that grow under the mouse, numbers counting up from zero, dots that pulse forever, "transition: all".

Craft:
- Animate only transform and opacity, because width, height, top and box-shadow stutter.
- A quick second click must not break anything. CSS transitions turn back by themselves, keyframes don't.
- Content must be there without JavaScript and without the animation. Never leave text at opacity 0 waiting for a scroll event that may not come.
- Things that move without end stop when they can't be seen. Longer than five seconds needs a way to stop it.
- Under prefers-reduced-motion: reduce, keep color and fade, drop travel, parallax and zoom.
