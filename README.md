# AI Speaking Coach 🎙️

Practice impromptu speaking in your browser and get instant AI feedback. You receive a topic, record a timed speech, and the app transcribes it with Groq's Whisper model, then coaches you on pace, filler words, vocabulary and delivery — with a score you can track over time.

<!-- Add a screenshot or demo GIF here once deployed:
![AI Speaking Coach screenshot](docs/screenshot.png)
-->

## Features

- **Random topics** across impromptu, interview, storytelling, tech and debate categories
- **Timed practice** — 30 seconds, 1 minute or 2 minutes, with a live countdown and progress bar
- **In-browser recording** via the MediaRecorder API (works in Chrome, Edge, Firefox and Safari), with playback before you submit
- **AI transcription** using Groq's `whisper-large-v3-turbo` model through a Next.js Server Action — the API key stays on the server
- **Delivery feedback** — speaking pace (words per minute), filler-word detection ("um", "like", "you know"…), vocabulary variety, sentence length, an overall score and concrete tips
- **Session history** with average/best scores, stored locally in your browser (no account, no database)
- **Polished, responsive UI** with dark-mode support, loading skeletons and clear error states — including a friendly setup message if the API key is missing

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS 4 |
| Speech-to-text | Groq Whisper API (`whisper-large-v3-turbo`) |
| Storage | Browser `localStorage` for session history |
| Hosting | Vercel-ready |

## How It Works

1. The client records audio with `MediaRecorder`, detecting the best supported format (WebM/Opus, MP4 on Safari).
2. The audio blob is sent to a **Server Action** (`actions/processAudio.ts`), which validates it and forwards it to Groq's transcription API using the server-side `GROQ_API_KEY`.
3. The transcript is analysed locally (`lib/analysis.ts`) for pace, fillers, vocabulary and sentence structure, producing a score and coaching tips.
4. The session is saved to `localStorage` so progress persists between visits.

## Getting Started

### Prerequisites

- Node.js 20+
- A free [Groq API key](https://console.groq.com/keys)

### Setup

```bash
git clone https://github.com/AyushKukshal/ai-speaking-coach.git
cd ai-speaking-coach
npm install
cp .env.example .env.local   # then paste your GROQ_API_KEY into .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), allow microphone access, and start speaking.

> Without a `GROQ_API_KEY` the app still builds and runs — recording works, and transcription shows a clear setup message instead of crashing.

### Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `GROQ_API_KEY` | Yes, for transcription | Server-side key for Groq's Whisper API. Never commit a real key; use `.env.local` locally and your host's env settings in production. |

### Scripts

```bash
npm run dev        # start the dev server
npm run build      # production build
npm run start      # serve the production build
npm run lint       # ESLint
npm run typecheck  # TypeScript check
```

## Deploying to Vercel

1. Push this repo to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import `AyushKukshal/ai-speaking-coach` (framework preset: Next.js — no build settings to change).
3. In **Environment Variables**, add `GROQ_API_KEY` with your Groq key.
4. Click **Deploy**. Every future push to `main` redeploys automatically.

## Roadmap

- [x] Audio recording with timed sessions
- [x] AI transcription (Groq Whisper)
- [x] Random topic generation
- [x] Delivery feedback: pace, fillers, score and tips
- [x] Session history and progress tracking (local)
- [ ] AI-generated content feedback (structure, clarity, arguments)
- [ ] Interview practice mode with follow-up questions
- [ ] Accounts and cloud-synced history
- [ ] Daily streaks and dashboard analytics

## Author

Built by [Ayush Kukshal](https://github.com/AyushKukshal) — B.Tech CSE student at Maharaja Agrasen Institute of Technology, GGSIPU.
