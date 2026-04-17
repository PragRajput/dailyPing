# dailyPing

> Silently track your VS Code activity all day, then get a one-click AI standup summary — all local, no cloud.

**Built by [Prag Rajput](https://github.com/sdmrfa)**

---

## The Problem

By standup time you've forgotten half of what you actually worked on. Existing tools are either too heavy, require cloud accounts, or just show raw numbers with no narrative.

**dailyPing fixes this**: it runs quietly in the background, logs everything you do in VS Code, and turns it into a standup-ready paragraph when you ask for it.

---

## What It Does

- **Zero-interruption tracking** — installs as a VS Code extension, activates on startup, runs silently
- **Logs every meaningful action**: files opened, edited, saved, created; workspace switches; idle periods
- **Local dashboard** at `http://localhost:3847` showing:
  - Total active coding time and session start
  - Projects worked on, with per-file status (`created` / `edited` / `viewed`)
  - Language breakdown per project
  - Hourly activity chart (when were you most productive?)
- **One-click AI summary** via Gemini — sounds like something you'd actually say in a standup
- **Summaries saved per day** — generated once, cached locally, available on revisit

---

## How It Works

```
VS Code Extension
      │  logs events to
      ▼
~/.dailyping/logs/YYYY-MM-DD.jsonl   (one file per day, append-only)

Dashboard (Express + React)
      │  reads logs, aggregates, serves UI
      ▼
http://localhost:3847

AI Summary
      │  sends aggregated stats to Gemini API
      ▼
~/.dailyping/summaries/YYYY-MM-DD.json   (saved locally)
```

### Events Tracked

| Event | When it fires |
|-------|---------------|
| `session_start` | VS Code opened |
| `session_end` | VS Code closed |
| `session_pause` | 5 minutes of inactivity |
| `session_resume` | Activity detected after idle |
| `file_create` | New file created in the explorer |
| `file_open` | File opened in editor |
| `file_save` | File saved |
| `file_change` | Edits made (debounced 2 s, includes change count) |
| `workspace_change` | Workspace folder added or removed |

---

## Quick Start

### 1. Clone & install

```bash
git clone https://github.com/sdmrfa/dailyPing.git
cd dailyPing
npm run install:all
```

### 2. Set your Gemini API key

```bash
cp .env.example .env
# then edit .env and add:  GEMINI_API_KEY=your_key_here
```

Get a free key at [Google AI Studio](https://aistudio.google.com/app/apikey).

### 3. Install the VS Code extension

```bash
code --install-extension extension/dailyping-0.2.0.vsix
```

Reload VS Code — tracking starts automatically.

### 4. Start the dashboard

```bash
npm start
```

Open **http://localhost:3847** in your browser.

### 5. Generate a summary

Click **"Generate Summary"** on the dashboard. The result is saved and will load automatically next time you open that date.

---

## Project Structure

```
dailyPing/
├── extension/               # VS Code extension (TypeScript)
│   └── src/
│       ├── extension.ts     # activate / deactivate
│       ├── logger.ts        # append-only JSONL writer
│       ├── eventCollector.ts# VS Code API listeners
│       ├── idleDetector.ts  # 5-min idle detection
│       └── types.ts         # shared event types
├── dashboard/
│   ├── src/                 # Express API server (TypeScript)
│   │   ├── server.ts        # entry point
│   │   ├── router.ts        # API routes
│   │   ├── aggregator.ts    # computes stats from raw events
│   │   ├── logReader.ts     # reads JSONL log files
│   │   └── summarizer.ts    # Gemini AI integration
│   └── client/              # React + Tailwind frontend (Vite)
├── shared/
│   └── types.ts             # event type definitions
└── .env.example             # environment variable template
```

---

## Scripts

| Command | What it does |
|---------|--------------|
| `npm start` | Start dashboard server + frontend build watcher |
| `npm run dev:dashboard` | Same as start (alias) |
| `npm run build:extension` | Compile the VS Code extension |
| `npm run package:extension` | Package extension into `.vsix` |
| `npm run install:all` | Install all workspace dependencies |

---

## Data & Privacy

Everything stays on your machine:

- **Logs**: `~/.dailyping/logs/` — one `.jsonl` file per day
- **Summaries**: `~/.dailyping/summaries/` — one `.json` file per day

The only external call is to the Gemini API when you explicitly click "Generate Summary". No telemetry, no accounts, no sync.

---

## Requirements

- Node.js 18+
- VS Code 1.80+
- A Gemini API key (free tier works fine)

---

## Author

**Prag Rajput** — personal productivity tools for developers who want to stay on top of their work without the overhead.
