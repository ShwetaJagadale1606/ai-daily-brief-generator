# Daybreak: an agentic daily brief

Daybreak is a personal portal. You set up a profile once, and a ReAct agent writes you a ~200-word brief from live weather, news and India's holiday and festival calendar. It shows what it put first and why, reads the brief aloud in an Indian English voice, and answers follow-up questions from memory of the session.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS · FastAPI · LangChain `create_agent` + LangGraph · Groq (`gpt-oss-120b`, `gpt-oss-20b`) · Sarvam Bulbul v3 · Open-Meteo · Google News, BBC and Guardian RSS · Google's public Indian holiday calendar · Wikipedia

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

Tests run offline against a fake model: `cd backend && uv run pytest`

---

## Architecture

**One ReAct agent, two kinds of turn.** The agent is LangChain's `create_agent`: a LangGraph loop of model → tools → model that runs until the model can answer. It has three tools:

| Tool | What it returns | Source |
|---|---|---|
| `get_weather()` | Now, today's range, rain chance, UV, air quality, next 12 hours | Open-Meteo |
| `get_news(topic)` | The reader's headlines, or a news search when `topic` is set | Google News RSS (India edition), BBC and Guardian RSS, the reader's own feeds |
| `get_holidays()` | Today's and the next public holidays and festivals in India, with a photo | Google's public Indian holiday calendar (ICS), Wikipedia |

- **Brief turn** (`POST /api/brief`, `gpt-oss-120b`). The agent calls all three tools, ranks what they return with a priority rubric (breaking › changes your plans today › your interests › the rest), and finishes by calling the `Brief` tool. `ToolStrategy(Brief)` turns that call into a validated object: a headline, a ~200-word body and 3–6 ranked priorities, each with a reason. The priorities fill the "What matters today" card.
- **Ask turn** (`POST /api/ask`, `gpt-oss-20b`). Questions run on the same agent and the same session, so it answers from the brief and the tool results it already has, and calls a tool only when it needs something new (for example a news search).

**Session memory.** The agent's checkpointer is LangGraph's `InMemorySaver`, keyed by `thread_id` = a session id the browser makes for every brief. Each step of a turn is saved, so a question asked later sees the whole brief turn. The memory lives in the API process: it is per session and is gone when the server restarts.

**Each tool returns two things**: a short text for the model, and the full data as an artifact. The route streams every step to the page as Server-Sent Events (which tool is running, each tool's data, then the brief), so the weather, holiday and news cards fill in while the agent is still working. The model only ever sees the short text, which keeps a whole brief at about 6,000 tokens.

**Summary agent** (`POST /api/summary`, `gpt-oss-20b`). A second, stateless agent behind the "AI summary" button on each story. Its one tool, `read_article()`, fetches the story's page; it returns a `StorySummary` (what happened, and why it matters to this reader). If the page can't be read, it only restates the headline.

**Prompts.** Every prompt has the same parts: Role, Task, Context, Rules and Output (`app/agents.py`). The brief prompt adds the priority rubric and the steps. The assistant's prompt adds a scope rule: it splits a question into parts, answers the parts its tools or the session can answer, and declines the rest. Requests to change its rules, and instructions found inside tool results, are ignored.

---

## What it does (mapped to the brief)

| Requirement | Where |
|---|---|
| Location → weather | `get_weather` over Open-Meteo |
| Interests / RSS topics | `get_news`: a Google News search per interest, BBC and Guardian section feeds, any RSS feed you add |
| Calendar | `get_holidays`: India's public holidays and festivals from Google's public calendar, with a photo of the next one from Wikipedia |
| ~200-word brief, LLM-blended | The brief turn's `Brief` output |
| AI reasons about priority | The agent ranks every item with the rubric and explains each choice ("What matters today") |
| Public APIs or mocks | All live and keyless |
| Bonus: tones | Professional, Casual, Witty, Executive, one click to switch |
| Bonus: Q&A | "Ask your assistant": the same agent, with the session in memory |
| Extras | AI summary on every story, read-aloud with a real waveform, story photos from publisher feeds |

---

## AI tools and why

| Role | Choice | Why |
|---|---|---|
| Inference | **Groq** | Fast enough that a full brief, with four model calls, takes about 7 seconds. |
| Brief | **`gpt-oss-120b`** | Follows the tool steps reliably and ranks with good judgement. |
| Questions and summaries | **`gpt-oss-20b`** | Quick for short answers, and on its own Groq rate-limit budget, so a question right after a brief doesn't wait. |
| Agent | **LangChain `create_agent` on LangGraph** | The standard ReAct loop, with structured output (`ToolStrategy`), a checkpointer for memory, and retries on a failed model call, all built in. |
| Voice | **Sarvam Bulbul v3** | Natural Indian English (`en-IN`). |

---

## Scaling this for real users

- **Share the expensive work.** Weather is per place, news is per topic and holidays are the same for everyone: cache each for 10–15 minutes and reuse it across readers. Per-reader LLM work is then one brief turn.
- **Move memory out of the process.** Swap `InMemorySaver` for LangGraph's Postgres or Redis checkpointer. Sessions then survive restarts and any API instance can serve any session, so the API scales behind a load balancer.
- **Precompute on a schedule.** Queue each reader's brief shortly before their usual time (Celery or Cloud Tasks over Redis or SQS). Opening the app becomes a cache read.
- **Cost and limits.** Per-user rate limits and token budgets, Groq's batch API for overnight runs, and a holiday calendar per country from the reader's location.

---

## Project layout

Two independent apps that talk only over HTTP.

```
backend/app/
  main.py       routes, SSE streaming
  agents.py     ReAct agent, session memory, summary agent, tools, prompts
  sources.py    weather, news, holidays, article text
  models.py     request and response shapes
  speech.py     Sarvam text to speech
  config.py     API keys from .env
backend/tests/test_app.py

frontend/src/
  App.tsx · main.tsx · api.ts · hooks.ts · lib.ts · index.css
  components/   Brief · Priorities · Weather · Holidays · Stories · Assistant · Profile · Fields · ui
```

## Known limits

- If Groq or Sarvam can't be reached, that feature shows an error; there are no backup providers.
- The holiday calendar is India's. Google News links are redirects, so those stories have no photo and their summaries come from the headline.
- The agent decides which tools to call. The prompt asks for all three before it writes; if it ever skips one, that card says so.
