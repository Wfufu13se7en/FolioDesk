<div align="center">

<img src="assets/logo.png" width="128" alt="FolioDesk logo" />

# FolioDesk

**A local-first AI study workspace for macOS — timetable, todos, focus timer, journal and an AI companion, all on one desk.**

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-macOS%20(Apple%20Silicon)-lightgrey.svg)](#quick-start)
[![Electron](https://img.shields.io/badge/Electron-45-47848F.svg)](https://www.electronjs.org/)
[![Version](https://img.shields.io/badge/version-1.4.2-brightgreen.svg)](#)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-orange.svg)](#contributing)

[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

<img src="assets/dashboard.png" width="860" alt="FolioDesk dashboard" />

🎬 **[Watch the demo video](https://github.com/Wfufu13se7en/FolioDesk/releases/download/v1.3.14/FolioDesk-demo.mp4)** (75s)

</div>

## Why FolioDesk

A student's study life is scattered across the registrar system, notes apps, Pomodoro timers and chat tools. FolioDesk brings it all into one local app: open it and see today's classes, what needs doing, and your focus goal. No account, no cloud — your data stays on your own machine.

It is also a real vibe-coding story: built by a third-year International Economics & Trade student pairing with AI, iterated from an idea into a daily-driver Mac app in two days.

## Features

- 📅 **Smart timetable import** — Drop in the timetable PDF exported from your university system (or a photo of it, read by an AI vision model). Courses, weeks, classrooms and teachers are parsed automatically; you confirm an editable preview before anything is written. Re-importing merges and fills gaps instead of duplicating. Student IDs are never stored.
- 📝 **Exam schedule sync** — Import the exam-schedule spreadsheet and exams land on your calendar and reminders, deduplicated on re-import.
- ✅ **Todos ≠ schedule** — Todos are things to do, with checkboxes. Schedule entries are point-in-time reminders that live on the calendar only. Overdue items stay visible until done.
- ⏱️ **Immersive focus** — A true full-screen timer with four built-in methods (Pomodoro 25+5, 52/17, 90-minute ultradian rhythm, 45+15 class rhythm) and custom durations from 1–180 minutes.
- 🤖 **AI companion** — Bring your own model API (OpenAI- or Anthropic-compatible; DeepSeek and friends work). Add todos and reminders in plain language — nothing is written until you confirm. AI planning plus a daily briefing where a crawler fetches the facts and AI only summarizes, with sources traceable.
- 📔 **Journal & streaks** — Custom moods, a circle-calendar check-in, focus goals and streaks at a glance.
- 🔒 **Privacy mode** — One tap hides your journal and AI chats behind a password; wiping data requires a second password.
- 🎛️ **Front desk / back office** — A separate admin shell to show, hide or remove modules, configure the AI API, import/export data, and apply in-app updates.
- 🎨 **Chrome-silver design** — Liquid-metal chrome with ice-blue reflections, light and dark themes, and a swallow logo.

<div align="center">
<img src="assets/focus.png" width="720" alt="Immersive focus timer" />
</div>

## Quick start

### Download (macOS, Apple Silicon)

Grab the latest `FolioDesk-*-mac-arm64.zip` from [Releases](../../releases), unzip, and drag `FolioDesk.app` to your Desktop or Applications folder.

> 🔑 **Private beta**: first launch requires an invite code (`FD-XXXX-XXXX`), issued individually by the author. To request one, find me on TikTok (@user8106126691833) and comment "beta" on the FolioDesk video.

> The app is unsigned. If macOS says it is "damaged" on first launch, run:
>
> ```bash
> xattr -cr ~/Desktop/FolioDesk.app
> ```
>
> then open it again. Data lives in `~/Library/Application Support/FolioDesk/`, so replacing the app never loses your data.

### Download (Windows, x64)

Grab `FolioDesk-*-win-x64.zip` from [Releases](../../releases), unzip it, and run `FolioDesk.exe` inside the folder.

> 🔑 **Private beta**: first launch requires an invite code (`FD-XXXX-XXXX`), issued individually by the author. To request one, find me on TikTok (@user8106126691833) and comment "beta" on the FolioDesk video.

> The app is unsigned. If SmartScreen appears on first launch, click "More info" → "Run anyway". Data lives in `%APPDATA%/FolioDesk/`, so replacing the app keeps your data.

### Run from source

```bash
git clone https://github.com/Wfufu13se7en/FolioDesk.git
cd FolioDesk
npm install
npm start
```

Package the Mac app:

```bash
npm run pack:mac
```

## Getting started

1. **Create a semester** at the top of the Academics page (18 weeks by default: 16 teaching + 2 exam weeks). The current week is computed from the start date.
2. **Import your timetable** from the top of the Calendar page; check the classroom column in the preview, then confirm.
3. **Configure AI** (optional): in the back office, add a Base URL and API key (stored locally only, never exported), detect models, then pick one in the AI page.
4. **Just use it**: today's classes and todos on the dashboard; say "remind me tomorrow at 3pm to hand in the slides" and the AI drafts the entry for your confirmation.

## Architecture

```
FolioDesk
├── main.js          # Electron main process: window, storage, AI proxy, updates
├── preload.js       # Secure bridge
├── storage.js       # SQLite (node:sqlite) with atomic JSON fallback
├── updater.js       # In-app update package validation & overlay loading
├── make-update.js   # Builds small update packages
├── renderer/
│   ├── app.js           # All UI and interaction
│   ├── pdf-parser.js    # Built-in timetable PDF parser (no dependencies)
│   ├── exam-parser.js   # Exam spreadsheet parser
│   └── styles.css       # Chrome-silver design system
└── build/           # App icon
```

- **Local-first**: no accounts, no cloud; data in `~/Library/Application Support/FolioDesk/` (SQLite).
- **Bring your own key**: AI requests go through the local main process to avoid CORS; keys never appear in exports.
- **Small updates**: UI updates ship as a few-hundred-KB package, applied in-app with automatic restart.

## Roadmap

- [ ] Windows / Intel Mac builds
- [ ] Better timetable-photo recognition
- [ ] Notes & wrong-question review module
- [ ] More UI languages (i18n)
- [ ] Code signing & notarization

## Contributing

Issues and pull requests are welcome. Please make sure your change contains no personal data or API keys, verify recognition changes end-to-end with real-format files, and include screenshots for UI changes.

## License

[AGPL-3.0](LICENSE) © Wfufu13se7en
> **Name and logo notice**: The FolioDesk name and the swallow logo are not covered by the AGPL license and remain © Wfufu13se7en. Forks and derivative works must use a different name and logo and must not impersonate the original project. All copyright and license notices must be retained when using, modifying, or distributing this project.


<div align="center">

**Ideas are the code. AI is just the hands.**

</div>
