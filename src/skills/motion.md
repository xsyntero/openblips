---
name: motion
description: How to animate pages and tools with a purpose: what should move, how long and how. Read it before you add transitions or animations.
---
# Movement with a reason

Something moves for one of three reasons: to answer the user's action, to show where a thing came from or went, or to hold the one moment the project is remembered by. If you can't name the reason, leave it still.

Plan: one signature moment per page (the opening, a drawing that builds itself, a reaction to scrolling) and quiet answers everywhere else. Not every section slides up when it comes into view.

Numbers:
- Answer to a press or hover: 100 to 160 ms. Small things opening: 180 to 240 ms. Big areas: 300 to 450 ms. The signature moment may take longer, as long as nobody has to wait for it.
- Entering uses ease-out, such as cubic-bezier(.2, .8, .2, 1). Leaving is faster than entering. Linear is only for things that turn or flow without end.
- Distances are small: 8 to 24 px. Start scale at .96, not at 0.
- In a group, delay each next item by 30 to 60 ms, at most six items.

Craft:
- Animate only transform and opacity, because width, height, top and box-shadow stutter.
- A quick second click must not break anything. CSS transitions turn back by themselves, keyframes don't.
- Content must be there without JavaScript and without the animation. Never leave text at opacity 0 waiting for a scroll event that may not come.
- Things that move without end stop when they can't be seen.
- Under prefers-reduced-motion: reduce, keep color and fade, drop travel, parallax and zoom.
