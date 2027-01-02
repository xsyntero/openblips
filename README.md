<div align="center">

<img src="images/hero.svg" width="640" alt="Five small robots pass a sheet of paper from one to the next">

# OpenBlips

**A team of AI agents that builds websites, games and small programs with you, on your own computer.**

You write one sentence. The agents ask, plan, build, polish and test, and you watch them hand the work to each other.

<a href="https://github.com/OpenBlips/openblips/releases/latest"><img src="images/download.svg" height="52" alt="Download for Windows"></a>

[![Latest release](https://img.shields.io/github/v/release/OpenBlips/openblips?label=release&color=98f5e1)](https://github.com/OpenBlips/openblips/releases/latest)
![Windows 10 and 11](https://img.shields.io/badge/Windows-10%20%7C%2011-4a90e2)
[![License: PolyForm Noncommercial](https://img.shields.io/badge/license-PolyForm%20Noncommercial-2fb67c)](LICENSE.md)

[Website](https://openblips.vercel.app) · [How it works](#how-it-works) · [The team](#meet-the-team) · [Install](#install) · [Privacy](#what-agents-can-touch-and-what-leaves-your-computer) · [Questions](#questions) · [Run from source](#run-it-from-source) · [Po polsku](README.pl.md)

</div>

OpenBlips is made for people who have an idea and don't write code. There is no terminal, no settings to fill in first and nothing technical to answer. It runs on the Claude subscription you already have, through the official [Claude Code](https://claude.com/claude-code) on your computer.

## Why a team and not one chat

- **You see who does what.** Every agent has a face, a job and a status. When one finishes, they pass a written task to the next, and you can read it.
- **Somebody checks the work.** The Tester opens the project in a real browser, clicks, types and plays, at computer and phone size. Problems go back to be fixed before you get the result.
- **Each agent gets the right model.** Stronger Claude models build, a lighter one tests. You can change that for every agent, down to the exact version.
- **You get ordinary files.** Web pages, text files or scripts in a folder on your computer. They open without OpenBlips and without internet.

## How it works

![You write to the Planner, who hands the task to the Builder or the Coder, then the Artist, then the Tester. The Tester sends problems back or approves the result.](images/flow.svg)

1. **Write what you want.** "A website about my plants" is enough. You can add up to 8 of your own photos, and text, CSV or PDF files. You can also dictate: click the microphone and speak in English or Polish.
2. **Answer a few questions.** The Planner asks about the mood, who it's for and what matters most, with ready answers to click. Not sure? Pick **Choose for me**.
3. **Accept the team.** The Planner suggests who should work on this project. Start right away, or change the line-up.
4. **Watch the work move.** A strip above the conversation shows who has the work now and who is next. Each handoff appears in the conversation with the task and a list of what must be true when it's done.
5. **Get a tested result.** The Tester goes through that list. If something is still broken after two rounds of fixes, the Planner tells you what doesn't work instead of hiding it.

![The Coder has passed the cat game to the Artist, and the team panel shows who is working](images/team.png)

The result comes with a list of what was checked and what the team couldn't check:

![The finished cat fishing game: a list of checked points, things that are good to know and ideas for what to do next](images/result.webp)

## Meet the team

| | Agent | What they do | Model |
|:-:|---|---|---|
| <img src="images/team/planner.svg" width="56" alt=""> | **Planner** | Talks with you, makes the plan and hands out tasks. The only one who asks you questions. | Claude Opus |
| <img src="images/team/researcher.svg" width="56" alt=""> | **Researcher** | Finds facts on the internet before building starts. | Claude Sonnet |
| <img src="images/team/builder.svg" width="56" alt=""> | **Builder** | Builds websites and everything that isn't a game. | Claude Opus |
| <img src="images/team/coder.svg" width="56" alt=""> | **Coder** | Writes games: rules, controls and levels. | Claude Opus |
| <img src="images/team/analyst.svg" width="56" alt=""> | **Analyst** | Counts, tidies up data and shows it on charts. | Claude Opus |
| <img src="images/team/toolmaker.svg" width="56" alt=""> | **Toolmaker** | Makes small programs and scripts for your computer. | Claude Opus |
| <img src="images/team/artist.svg" width="56" alt=""> | **Artist** | Looks at the project on screen and improves colors, drawings and animations. | Claude Opus |
| <img src="images/team/sound-designer.svg" width="56" alt=""> | **Sound Designer** | Adds sounds and quiet music made in code. | Claude Opus |
| <img src="images/team/editor.svg" width="56" alt=""> | **Editor** | Improves the texts so they sound natural. | Claude Opus |
| <img src="images/team/translator.svg" width="56" alt=""> | **Translator** | Adds other languages and a language switch. | Claude Opus |
| <img src="images/team/tester.svg" width="56" alt=""> | **Tester** | Uses the project like a regular person and sends problems back. | Claude Sonnet |

The team depends on the project:

| You ask for | Who works on it |
|---|---|
| A website | Planner, Builder, Tester. You can add the Artist. |
| A game | Planner, Coder, Artist, Tester |
| A small program for Windows, such as a file renamer | Planner, Toolmaker, Tester |
| Something else, such as a training plan or a calculator | A team the Planner puts together for this project. It can include agents made just for it. Results can be weaker than for websites and games. |

The Researcher, Analyst, Sound Designer, Editor and Translator join when a project needs them.

### Make it your own

The recommended team works without any setup. When you want more, open **Settings**, then **Team**:

- **Change an agent:** name, color, head, Claude model, how long they think and what they have access to.
- **Read and edit their instructions and skills.** You see exactly what each agent is told. You can write your own skill, add one from a folder or from a GitHub link, and go back to ours at any time.
- **See what they remember.** When you write "always" or "never", the team notes it for later projects. Every note is visible and can be deleted.
- **Give lasting instructions**, such as "add my signature at the bottom of every page". The agent gets them in every project.
- **Add up to six agents of your own.** Describe the job in everyday words. There are examples to start from.
- **Choose how thoroughly the team works:** Light, Recommended or Thorough.
- **Pick the model next to the message box**, for the whole team or one agent, only in this project.

Under **Appearance** you can pick a light or dark theme, make the text bigger and turn off animations.

![The Artist's screen: what they can do, name, color and head, with tabs for instructions, skills, memory, model and access](images/agent.png)

## What you can make

<table>
<tr>
<td width="50%"><img src="images/website.png" alt="A finished website about plants, opened inside OpenBlips"></td>
<td width="50%"><img src="images/game.png" alt="Snail Mail, a small browser game made from one sentence"></td>
</tr>
<tr>
<td><b>Websites</b> for a hobby, a club, an event, a family recipe book</td>
<td><b>Games</b> that run in the browser, with a keyboard or by touch</td>
</tr>
</table>

Good first ideas: *a quiz about planets for kids*, *a gallery of my mountain photos*, *a game about dodging meteors*, *a study timer with breaks*.

It also makes **small programs for Windows** that start with a double click, and **plain files** such as plans and lists. Already have a website in a folder? Choose **Open an existing folder**. The team works on a copy, and your files stay as they are.

What it doesn't make yet: online shops, user accounts, anything that needs a server or a database, and mobile apps.

## After the first version

- **Click what you want to change.** In the preview, choose **Show what to change**, click a heading or a picture and write what should be different.
- **Write to one agent.** Each agent has their own chat under the project. Ask the Artist for other colors directly, and the Tester still checks the change.
- **Keep the project next to the conversation.** The panel on the right has the preview, the team's progress and the project files. Fold it away when you need space.
- **Go back.** Every finished version is kept, up to the last 15. You can return to an earlier one, and undo that too.
- **See it as a phone.** Switch the preview between computer and phone width.
- **Ask what's next.** The Planner suggests a few next steps for your project.
- **Do something else meanwhile.** Windows tells you when the team is done or has a question.
- **Set a routine.** A message that goes to the team at a set time, for example every Monday at 9. It works only while the app is open. If the time has passed, the app asks first.
- **Find things quickly.** Search project names and conversations, and pin the projects you use most.
- **Take it with you.** Save the project as a ZIP to send it to someone or put it on any web hosting.

![Clicking the heading of the website to change it](images/point.png)

## Install

You need:

- Windows 10 or 11, 64-bit
- A paid Claude plan that includes Claude Code, such as Pro or Max
- [Claude Code](https://claude.com/claude-code). If you don't have it, OpenBlips opens the official installer for you.

Then:

1. Open the [latest release](https://github.com/OpenBlips/openblips/releases/latest) and download the `OpenBlips-Setup` file.
2. Run it. Windows may show "Windows protected your PC", because the installer isn't signed yet. Choose **More info**, then **Run anyway**.
3. On the first start the app introduces the team and checks that Claude is connected.
4. Write what you want to build.

**Updates** download on their own, also while OpenBlips is open. When one is ready, a card appears on the left. Nothing installs until you choose **Update**. The window stays on screen, and you come back to the same project with your unsent text in place. If the team is working, the update waits.

## What agents can touch and what leaves your computer

| | What happens |
|---|---|
| **Files in the project folder** | Agents read and change them freely. |
| **Files anywhere else** | An agent has to ask, and you decide. |
| **Commands and programs** | Only agents who need them, such as the Toolmaker, can run them. OpenBlips asks you before commands it recognizes as risky. That is a warning, not a guarantee. |
| **The internet** | Agents who need it, such as the Researcher, can search and read pages. You can turn this off for everyone. |
| **Your Claude account** | You sign in through Claude Code. OpenBlips never sees your password. |
| **Sent to Anthropic** | Your messages, attachments and project files, through Claude Code, under your own account. |
| **Your voice** | Speech turns into text on your computer. Recordings are not saved or sent anywhere. Before the first dictation the app asks to download a speech model (672 MB) from Hugging Face. |
| **Sent to GitHub** | A check for new versions of the app, and the download. When you add a skill from a link, also a request for that skill. |
| **Sent to us** | Nothing. OpenBlips has no account, no server and no analytics of its own. |

Want to approve everything yourself? In **Settings**, then **Work**, set access to **Ask every time**.

Projects live in `Documents\OpenBlips`. Photos you add are made smaller, and hidden details such as the place where they were taken are removed. Deleted projects go to an archive, and you can restore them.

## Questions

<details>
<summary><b>Is it free?</b></summary>
<br>
The app is free for noncommercial use. You pay Anthropic for your Claude plan, as you do now.
</details>

<details>
<summary><b>How long does it take?</b></summary>
<br>
The cat fishing game took 10 minutes. The website about plants took about 6 minutes of the team's work. Bigger requests and rounds of fixes take longer.
</details>

<details>
<summary><b>How much of my Claude limit does a project use?</b></summary>
<br>
It depends on the project and your plan. Several agents work on each one, so it takes more than a single chat. You can see how much of your limit is used in <b>Settings</b>, then <b>Claude</b>. To use less, set the team to <b>Light</b> or leave out the Artist.
</details>

<details>
<summary><b>What happens when I reach the limit in the middle of work?</b></summary>
<br>
The team pauses and the app shows when the limit resets. Your work is saved. Click <b>Resume</b> then, and the team finishes. The same goes for closing the app.
</details>

<details>
<summary><b>What if Claude is overloaded?</b></summary>
<br>
The agent finishes the work on a lighter Claude model. You can turn this off in <b>Settings</b>, then <b>Claude</b>.
</details>

<details>
<summary><b>How do I put my website online?</b></summary>
<br>
OpenBlips doesn't publish websites. Save the project as a ZIP and upload the files to any hosting that accepts ordinary HTML pages.
</details>

<details>
<summary><b>Does it work on a Mac or Linux?</b></summary>
<br>
Not now. Only Windows is supported.
</details>

<details>
<summary><b>Can I use ChatGPT, Gemini or a local model?</b></summary>
<br>
No. This version works only with Claude.
</details>

<details>
<summary><b>Which languages does it speak?</b></summary>
<br>
The app is in English and Polish. The agents reply in the language you write to them in.
</details>

## Run it from source

You need Windows, [Node.js](https://nodejs.org) 22.18 or newer and Claude Code.

```
git clone https://github.com/OpenBlips/openblips.git
cd openblips
npm install --include=optional
npm run build
npm start
```

The first start downloads Electron. `npm run build` builds the window and the ready-made page elements, and `npm run dist` builds the installer.

| Folder | What is inside |
|---|---|
| [`src/`](src) | The app itself: teams, handoffs, previews, updates, texts in both languages |
| [`src/roles.ts`](src/roles.ts) | The agents: their instructions, models, tools and ready-made teams |
| [`renderer/`](renderer) | The window, in React |
| [`effects/`](effects) | Ready-made page elements that the agents can use, such as a gallery or a price list |
| [`test/`](test) | Tests. Some run on their own, such as `node test/versions.ts`. Others drive the real window, and a few use your Claude limit. |
| [`scripts/`](scripts) | Release script and asset collector |

It's an Electron app written in TypeScript and built on the [Claude Agent SDK](https://www.npmjs.com/package/@anthropic-ai/claude-agent-sdk), and it runs the Claude Code installed on your computer. The code, its comments and the agents' instructions are in English. A few names on disk, such as the `rozmowy` folder, stay Polish so that projects made with older versions still open.

## Report a problem or suggest something

This is an early version, and some things will break. [Open an issue](https://github.com/OpenBlips/openblips/issues) and write what you asked for, what happened and which version you have (**Settings**, then **About**). Leave out private details, because issues are public.

Want to send code? Please open an issue first, so we can agree on the change.

## License

The source code is public under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). You can use, change and share OpenBlips for free for noncommercial purposes, such as hobby projects, learning, schools and charities. This is not an open source license, because it doesn't allow commercial use.

Want to use OpenBlips at work or for your business? You need a separate license. [Open an issue](https://github.com/OpenBlips/openblips/issues) and ask.

Fonts, icons and libraries from other authors keep their own licenses, listed in [NOTICE.md](NOTICE.md).

OpenBlips is an independent project. It is not made, endorsed or supported by Anthropic. Claude is a trademark of Anthropic.
