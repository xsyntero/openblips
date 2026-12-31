<img src="images/icon.png" width="96" alt="">

# OpenBlips

A small team of AI agents that builds websites and games with you, on your own computer.

You write what you want. A Planner asks two or three questions, picks the team and hands out the work. You see who is working, what they pass to each other and what the Tester sends back. No terminal, no code to read.

**[Download OpenBlips for Windows](https://github.com/xsyntero/openblips/releases/latest)** (free for noncommercial use)

![The Planner has handed the task to the Builder, and the team panel shows who is working](images/team.png)

## What you need

- Windows 10 or 11, 64-bit
- [Claude Code](https://claude.com/claude-code), installed and signed in
- A Claude subscription that includes Claude Code

OpenBlips runs the official Claude Code already on your computer, under your own account. It does not ask for your password, and the work counts towards your own Claude limits.

## Install

1. Open the [latest release](https://github.com/xsyntero/openblips/releases/latest) and download the `OpenBlips-Setup` file.
2. Run it. Windows may show "Windows protected your PC", because the installer is not signed yet. Choose **More info**, then **Run anyway**.
3. The first start shows how the team works and checks Claude Code. If it is missing or signed out, the app walks you through it.
4. Write what you want to build.

New versions download on their own. When one is ready, choose **Update**: the window stays where it is, the agents pass a package along for a moment, and you are back in the same project with your unsent text in place. If the team is working, the update waits until it finishes.

## What it can make

- **Websites:** a page for a hobby, a club, an event
- **Games:** small games that run in the browser
- **Other things** that work in a browser, such as calculators. There is no dedicated team for these yet, so results can be weaker.

![A finished website about plants, opened inside OpenBlips](images/website.png)

![Snail Mail, a small game made from one sentence](images/game.png)

## Changing things later

- **Click what you want to change.** Open the preview, choose **Show what to change**, click a heading or a picture and write what should be different.
- **Use your own photos.** Drop them into the conversation. OpenBlips makes them smaller and removes hidden details such as the place where they were taken.
- **Go back.** Every finished version is kept, up to the last 15. If you don't like a change, return to an earlier version, and undo that too.
- **Not sure what's next?** The Planner suggests a few next steps for your project.
- **Do something else meanwhile.** Windows tells you when the team is done or has a question.
- **Save it as a ZIP** to send it to someone or put it online.

![Clicking the heading of the website to change it](images/point.png)

## Your own team

The recommended team works right away, so you don't have to set anything up. When you want to change it, open **Settings**, then **Team**:

- **Edit an agent.** Give them a name, a color and a head, choose the Claude model and how long they think.
- **Lasting instructions.** Write something once, such as "add my signature at the bottom of every page", and the agent remembers it in every project.
- **Add your own agent.** Up to six, for example someone who only looks after the texts.
- **Restore recommended** brings the original agent back.

Settings also have text size, light and dark theme, sounds, and how much of your Claude limit is left.

![Editing an agent: name, color, head, lasting instructions and model](images/agent.png)

## Your files

Projects are ordinary files in `Documents\OpenBlips`. Agents work freely inside the project folder and ask you before touching anything outside it. Deleted projects go to an archive, and you can restore them.

OpenBlips has no account and no analytics of its own. Your messages, photos and project files go to Anthropic through Claude Code, and the app checks GitHub for new versions.

## Good to know

This is an early version. Something may not work, so please [report it](https://github.com/xsyntero/openblips/issues).

OpenBlips is an independent project. It is not made, endorsed or supported by Anthropic. Claude is a trademark of Anthropic.

## License

The source code is public under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). You can use, change and share OpenBlips for free for noncommercial purposes, such as hobby projects, learning, schools and charities. This is not an open source license, because it does not allow commercial use.

Want to use OpenBlips at work or for your business? You need a separate license. [Open an issue](https://github.com/xsyntero/openblips/issues) and ask. Please don't put private details there.

Fonts, icons and libraries from other authors keep their own licenses, listed in [NOTICE.md](NOTICE.md).

## Run it from source

You need Windows, [Node.js](https://nodejs.org) and Claude Code.

```
npm install --include=optional
npm run okno
npm start
```

The first start downloads Electron. `npm run okno` builds the window, and `npm run instalator` builds the installer. Names and comments in the code are in Polish. The agents' instructions, in `src/zestawy.mjs`, are in English.

| Folder | What is inside |
|---|---|
| `src/` | The app itself: teams, handoffs, previews, updates, texts in both languages |
| `okno/` | The window, in React |
| `test/` | Tests that drive the real window. Some use your Claude limits |
| `narzedzia/` | Release script and asset collector |

Before you send code, please open an issue first.

---

## Po polsku

OpenBlips to mały zespół agentów AI, który buduje z Tobą strony i gry na Twoim komputerze. Piszesz, co chcesz zrobić, a Planista dopytuje, dobiera zespół i rozdaje pracę. Widzisz, kto pracuje i co komu przekazuje.

**[Pobierz OpenBlips na Windowsa](https://github.com/xsyntero/openblips/releases/latest)** (za darmo do użytku niekomercyjnego)

Potrzebujesz Windowsa 10 lub 11, zainstalowanego [Claude Code](https://claude.com/claude-code) i subskrypcji Claude, która go obejmuje. Praca zespołu zużywa Twoje własne limity.

W podglądzie klikniesz to, co chcesz zmienić, i napiszesz, jak ma wyglądać. Możesz dodać własne zdjęcia, wrócić do wcześniejszej wersji i zapisać projekt jako ZIP.

W ustawieniach zmienisz imię, wygląd i model każdego agenta, dasz mu stałe wskazówki i dodasz do zespołu własnych agentów. Przy pierwszym uruchomieniu aplikacja pokaże, jak pracuje zespół, i pomoże podłączyć Claude.

Przy instalacji Windows może pokazać ostrzeżenie, bo instalator nie jest jeszcze podpisany. Wybierz **Więcej informacji**, potem **Uruchom mimo to**. Aplikacja sama włącza polski, gdy Windows jest po polsku. Język zmienisz w ustawieniach.

Kod jest jawny na licencji [PolyForm Noncommercial](LICENSE.md). Prywatnie, do nauki, w szkole i w organizacji charytatywnej używasz OpenBlips za darmo. Do użytku w firmie potrzebujesz osobnej licencji: [napisz zgłoszenie](https://github.com/xsyntero/openblips/issues), bez prywatnych danych.
