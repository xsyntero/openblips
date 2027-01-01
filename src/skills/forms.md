---
name: forms
description: How to build forms, calculators and other places where people type. Read it before you make any input field.
---
# Forms people can finish

Ask for as little as possible. Every field that isn't needed to do the job goes out.

Fields:
- Each input has a visible label tied to it with for/id. A placeholder is an example, never the label.
- Use the right type and inputmode: email, tel, date, number only for real quantities (inputmode="decimal" for money, and accept both a comma and a dot). Add autocomplete for names, e-mail and phone.
- Mark what is optional, not what is required, when most fields are required.
- Text in fields is at least 16 px, otherwise phones zoom the page in.

Checking:
- Check after the person leaves the field or sends the form, not while they type. After an error has been shown, clear it as soon as it is fixed.
- Put the message next to the field, in words that say how to fix it: "Enter a date from today on", not "Invalid value". Connect it with aria-describedby and set aria-invalid.
- After a failed send, move focus to the first wrong field. Never clear what someone typed.

After sending:
- Without a server nothing is really sent. Say it honestly on the page, and offer what does work: a ready e-mail (mailto: with subject and body filled in), copying, printing or saving on this device.
- Results of calculators show at once, with the unit, and say how they were counted. Handle zero, empty and absurdly large numbers.
- Anything that took effort to type is kept in localStorage, inside try/catch.
