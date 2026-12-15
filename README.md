# Daybreak: an AI daily brief

Daybreak writes you a ~200-word morning brief from live weather, news and India's holidays and festivals. It ranks what matters most, reads the brief aloud, and answers follow-up questions.

![Daybreak dashboard](docs/screenshots/dashboard.png)

## Setup

You need Python 3.13+, Node 20+, a free [Groq key](https://console.groq.com/keys) and a [Sarvam key](https://dashboard.sarvam.ai) for the voice.

**1. API.** Copy `backend/.env.example` to `backend/.env` and fill in both keys, then:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**2. Web**, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and create your profile: name, city, interests and tone.

Tests, from `backend` with the venv active: `pip install pytest pytest-asyncio && pytest`

## How it works

- **A ReAct agent** (LangChain `create_agent` on Groq's `gpt-oss-120b`) calls three tools, `get_weather`, `get_news` and `get_holidays`. It then ranks the results (breaking news first, then anything that changes your plans today, then your interests) and returns the brief with its ranked priorities.
- **Questions** go to a second agent (`gpt-oss-20b`) that shares the brief's memory (`InMemorySaver`, one per session), so it answers from what was already found.
- **Story summaries** come from a small third agent that reads the article.
- **Data** is all public and keyless: Open-Meteo, Google News, BBC and Guardian RSS, Google's Indian holiday calendar and Wikipedia photos. The voice is Sarvam Bulbul v3.
- **Backend** is FastAPI and streams each agent step to the React app, so the cards fill in as the agent works.

**Why these tools:** Groq is fast enough that a full brief takes about 7 seconds. LangChain's `create_agent` gives the tool loop, structured output and memory out of the box.

## AI Summary Feature
This feature generates AI-powered summaries for daily news.