# 🍅 Pomodoro Timer

A beautiful, minimal Pomodoro timer desktop app built with Electron.

## Features

- **25 min focus** + **5 min short break** + **15 min long break** (every 4 rounds)
- **Circular countdown** with smooth SVG ring animation
- **Desktop notifications** when timer completes
- **Pleasant chime** alarm sound (Web Audio API, no external files)
- **System tray** with live countdown and context menu
- **Always-on-top** mini window mode
- **Customizable** durations, rounds, sound, and notifications
- **Daily rounds counter** (resets each day)
- **Single instance** — prevents duplicate timer windows

## Development

```bash
npm install
npm start
```

## Build

```bash
npm run build          # NSIS installer
npm run build:portable # Portable .exe
```

## Tech Stack

- Electron 35
- Vanilla HTML/CSS/JS (no framework)
- electron-store for persistent settings
- Web Audio API for alarm sound
