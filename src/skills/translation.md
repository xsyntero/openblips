---
name: translation
description: How to add a second language to a page or a game, in code and in words. Read it before you translate anything.
---
# A second language that isn't second best

Words:
- Read the whole project first. Write a small list of terms: one counterpart for each, kept everywhere.
- Translate whole thoughts. If a sentence sounds like the original with other words, tell it again the way a local would.
- Buttons and menus use the words people know from other programs in that language.
- Choose one way of addressing the reader (formal or not) that fits the subject in this language. It may differ from the original.
- Slogans and word play: write a new one with the same purpose.
- Keep names, addresses and quotes. Add an explanation where a foreigner wouldn't understand ("zł" becomes "PLN").

Code:
- Keep all texts in one object per language with the same keys: T.pl.start, T.en.start. Mark elements with data-t and fill them in, attributes too (title, alt, aria-label, placeholder). No sentences glued from pieces, because word order differs. Use functions with parameters.
- Plurals follow Intl.PluralRules: Polish has more than two forms. Dates, numbers and money go through Intl with the chosen language.
- The first language comes from the saved choice, then navigator.language, then the original one.
- The switch shows "Polski" and "English" in their own languages, no flags. It doesn't reload the page or lose what was typed.
- Set lang on html, change title and the description too.

Check in the browser:
- Go through every screen in both languages, including errors, empty states and the end of the game.
- German or Polish can be a third longer than English. Nothing may be cut off at 390 px.
- Search the code for texts left outside the object.
