import type { Health } from "../../api/types";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export function BriefEmptyState({ health, onGenerate }: { health: Health | null | undefined; onGenerate: () => void }) {
  const blocked = health === null || health?.llm === false;
  return (
    <Card id="brief">
      <p className="text-xs font-medium text-ink-3">Your brief</p>
      <h1 className="type-headline mt-3 text-2xl sm:text-3xl">Ready when you are</h1>
      <p className="mt-2 max-w-[36em] text-base leading-relaxed text-ink-2">
        Daybreak checks your weather, news and calendar, lets an AI decide what matters most, then writes it up in about 200 words and reads it to you.
      </p>
      {health === null && <Hint title="The API isn't running">Start it in the backend folder: uv run uvicorn app.main:app --port 8000</Hint>}
      {health?.llm === false && <Hint title="Add your Groq key">Set GROQ_API_KEY in backend/.env and restart the API.</Hint>}
      <Button className="mt-6" icon="play" onClick={onGenerate} disabled={blocked}>
        Write my brief
      </Button>
    </Card>
  );
}

function Hint({ title, children }: { title: string; children: string }) {
  return (
    <div className="mt-5 rounded-xl bg-red-wash px-4 py-3 text-sm" role="status">
      <p className="font-medium text-red-ink">{title}</p>
      <p className="mt-1 font-mono text-xs text-ink-2">{children}</p>
    </div>
  );
}
