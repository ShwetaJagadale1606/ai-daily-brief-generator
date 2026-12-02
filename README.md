# Daybreak: an agentic daily brief

Daybreak is a personal portal. You set up a profile once, and it writes you a ~200-word brief from live weather, news and your calendar, shows *why* it put things in that order, reads it aloud in an Indian English voice, and answers questions about your day.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS · FastAPI · LangGraph + LangChain · Groq (`gpt-oss-120b`, `gpt-oss-20b`) · Sarvam Bulbul v3 · Open-Meteo · Google News, BBC and Guardian RSS

![Daybreak dashboard](docs/screenshots/dashboard.png)

---

## Run it

You need Python 3.13+, Node 20+, a free [Groq key](https://console.groq.com/keys) and a [Sarvam key](https://dashboard.sarvam.ai) for the voice.

**1. API.** Copy `backend/.env.example` to `backend/.env`, fill in both keys, then:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

With [uv](https://docs.astral.sh/uv/) instead: `uv sync`, then `uv run uvicorn app.main:app --reload --port 8000`.

**2. Web**, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173.

Tests run offline against fake models: `cd backend && uv run pytest`

---

## What it does (mapped to the brief)

| Requirement | Where |
|---|---|
| Location → weather | Open-Meteo forecast and air quality (`sources/weather.py`) |
| Interests / RSS topics | Google News per interest, BBC and Guardian section feeds, any RSS feed you add (`sources/news/`) |
| Simulated calendar | Your own events, or a realistic sample day; conflicts and rain-vs-outdoor-plan risks are flagged (`sources/calendar.py`) |
| ~200-word brief, LLM-blended | The `write` step, streamed word by word (`agents/brief/nodes/write.py`) |
| AI reasons about priority | The `rank` step: the LLM orders every item with a rubric, **breaking › time-sensitive › your interests › the rest**, and gives a reason for each. Shown on the page as "What matters today" (`agents/brief/nodes/rank.py`) |
| Public APIs or mocks | All live and keyless (Open-Meteo, RSS) |
| Bonus: tones | Professional, Casual, Witty, Executive, one click to switch |
| Bonus: Q&A | "Ask your assistant": a tool-calling agent over today's brief, weather, calendar and live news (`agents/assistant/`) |
| Extras | AI summary button on every story, read-aloud with a real waveform, photos from publisher feeds |

---

## Architecture

```
React app ──► FastAPI ──► LangGraph agents ──► Groq · Open-Meteo · RSS · Sarvam

POST /api/brief/stream   Brief agent (SSE):   START ─► gather ─► rank ─► write ─► END
POST /api/ask/stream     Assistant agent (SSE): assistant ⇄ tools (get_brief, get_weather, get_schedule, search_news)
POST /api/news/summary   Story summariser: reads the article, one LLM call
POST /api/tts            Sarvam Bulbul v3 turns the brief into one MP3
```

- **gather** fetches weather and news in parallel and lays out your day.
- **rank** sends every item to `gpt-oss-120b` as one line with a short id (`w` for the weather, `e2` for an event, `n3` for a story) and gets back strict JSON (the `Ranking` model): what leads, and each item's priority, whether it goes in, and why. Code then drops unknown ids, keeps the weather and caps the news at four.
- **write** turns only the picked items into ~200 words in your tone.

The three steps are plain functions: each reads the state and returns what it found. LangGraph streams two things, each finished step's output and the writer's words, and the route forwards both to the page as Server-Sent Events, so you see weather, news and the ranking before the words arrive. The API keeps no state: the browser holds the finished edition and sends it with each question.

**Prompts.** Every prompt has the same parts: Role, Task, Context, Rules and Output (`agents/brief/prompts.py`, `agents/assistant/prompts.py`, `agents/story_summary.py`). The assistant's prompt adds a Scope rule: it answers only what its tools can answer, using only what they return, and declines anything else in one sentence. Requests to change its rules, and any instructions found inside tool results, are not followed.

---

## AI tools and why

| Role | Choice | Why |
|---|---|---|
| Inference | **Groq** | The page streams, so speed is the experience. A full brief takes about 4 seconds. |
| Rank and write | **`gpt-oss-120b`** | Good judgement and reliable strict-JSON output for ranking. |
| Assistant and summaries | **`gpt-oss-20b`** | Fast and dependable at tool calling for short answers. |
| Agents | **LangGraph** | The brief is a real graph (a parallel branch, streamed events), and the assistant is a tool loop. Both are small, explicit and tested with fake models. |
| Voice | **Sarvam Bulbul v3** | Natural Indian English (`en-IN`). |

---

## Scaling this for real users

- **Share the expensive work.** Weather is per place, news is per topic: fetch and cache each once every 10–15 minutes and reuse it for every reader. Per-reader LLM work is then just one ranking call and one writing call.
- **Precompute on a schedule.** Queue each reader's brief shortly before their usual time (Celery or Cloud Tasks over Redis or SQS). Opening the app becomes a cache read.
- **Stateless API.** The server already keeps no per-user state, so it scales by adding instances behind a load balancer. Profiles and editions move to Postgres.
- **Cost and limits.** Per-user rate limits and token budgets, Groq's batch API for overnight runs, and cached audio for shared lines such as a city's weather.

---

## Project layout

The repo has two independent apps: `backend/` (the API) and `frontend/` (the web app). They talk only over HTTP.

```
backend/app/
  main.py · config.py
  models/    requests.py · sources.py · brief.py
  api/       brief_routes.py · assistant_routes.py · news_routes.py · speech_routes.py · info_routes.py · sse.py · dependencies.py
  agents/    llm.py · story_summary.py
             brief/      graph.py · state.py · prompts.py · nodes/ gather.py · rank.py · write.py
             assistant/  graph.py · tools.py · prompts.py
  sources/   weather.py · calendar.py · article_text.py · http_client.py · news/
  services/  speech.py
backend/tests/

frontend/src/
  App.tsx · main.tsx · index.css
  api/        client.ts · endpoints.ts · types.ts
  hooks/      useBriefStream · useAssistant · useSpeechPlayer
  lib/        profile · briefText · format · audioAnalysis · stories · weather
  components/ ui · layout · profile · pipeline · brief · audio · weather · schedule · stories · assistant
```

## Known limits

- If Groq or Sarvam can't be reached, that feature shows an error; there are no backup providers.
- Google News links are redirects, so those stories may have no photo.
- The calendar is a sample day or events you type in; a real version would connect Google or Microsoft calendars.
