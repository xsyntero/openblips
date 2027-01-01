---
name: game-balance
description: How to set difficulty, score and length so that a game is easy to start and worth repeating. Read it when you plan the rules, levels or scoring.
---
# Easy to start, hard to put down

Write the game in one sentence: you do X to get Y while Z gets in the way. If a rule isn't in that sentence, you probably don't need it.

The first minute:
- The first ten seconds can't be lost. The player learns by doing: show one thing at a time, and the next one after the first has been used.
- The first loss comes after 30 to 60 seconds for a new player, and it is clear whose fault it was.

Rising difficulty:
- Keep every number that matters (speed, gap, frequency, points) in one table at the top of the file, with a comment saying what it does.
- Change one thing at a time. Let difficulty rise in waves: two steps harder, one step of rest.
- Make a curve that slows down, for example value = end - (end - start) * Math.exp(-time / 60). A straight line becomes impossible sooner or later. Set a limit at which the game can still be played.
- Random things need borders: never an unavoidable layout, never five of the same in a row. Draw from a shuffled bag instead of a bare Math.random().

Score:
- Reward risk, not waiting. A player who stands still must not win.
- Show the gain at the place where it happened, and the best score at the end, next to this one. Say how little was missing.

Before you hand in, work out with numbers what happens after 1, 3 and 10 minutes, and for a player who does nothing at all.
