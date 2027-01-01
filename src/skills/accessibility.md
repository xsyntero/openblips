---
name: accessibility
description: How to make a project usable with a keyboard, a screen reader, large text and weak eyesight. Read it before you hand in anything with buttons, menus, dialogs or moving parts.
---
# Usable for everyone

Use the element that does the job: button for actions, a for going somewhere, label, fieldset, dialog, details. A div with a click handler is none of these.

Keyboard:
- Everything that can be clicked can be reached with Tab and used with Enter or Space, in the order it is seen.
- Focus is always visible: an outline of at least 2 px that stands out from the background. Never remove it without a better one.
- A dialog takes focus when it opens, keeps it inside, closes with Escape and gives focus back to the button that opened it. The dialog element with showModal() does most of this.

Reading:
- One h1, then headings without skipping levels. Use header, nav, main and footer.
- alt describes what the picture tells here. Decoration gets alt="" or aria-hidden="true".
- A button with only an icon has an aria-label. It says what happens, not what the icon looks like.
- Changes that appear without a click (a score, "saved", an error) go into an element with role="status", or role="alert" for errors.

Seeing and moving:
- Text contrast is at least 4.5:1, large text and control borders 3:1. Check text on photos at its worst spot.
- Color is never the only sign: add a word, a shape or an icon.
- Touch targets are at least 44 px high. The page survives 200% zoom without losing anything.
- Under prefers-reduced-motion: reduce, replace movement with a short fade or nothing.
