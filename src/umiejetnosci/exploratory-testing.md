---
name: exploratory-testing
description: How to find the faults that the list of conditions doesn't mention. Read it after you have checked every condition and before you give the verdict.
---
# Looking where nobody looked

First check the conditions. Then give yourself a few minutes as one of these people, whoever fits the project:
- In a hurry: clicks twice, presses Enter instead of the button, goes back halfway and returns.
- Careless: sends empty fields, a space only, 0, -1, 1.5 and 1,5, a date in the past, a very long name without spaces, letters from another alphabet, an emoji.
- On a phone: touches the edge of a button, turns to the longest text, opens the menu and chooses the place they are already in.
- Returning: reloads the page. What should be remembered is there, what should be fresh is fresh.
- Player: does nothing at all, holds a key down, presses two at once, loses on purpose and plays again three times. The score, speed and lives start from zero each time.

Look for the quiet faults too:
- A button that does nothing, or does it without a sign.
- Two places that give different numbers for the same thing.
- Text cut off, covered or stuck to the edge. Something that can be scrolled sideways.
- An error that stays after the mistake has been fixed.
- Words that promise what the project can't do, such as "sent" when nothing was sent.

Before reporting, do it once more from a fresh start. Write it so that someone else gets the same: steps, what happened, what should happen, at which width. One fault per point. If it happened only once, say so.

Don't report your taste, and don't report what the task left out on purpose.
