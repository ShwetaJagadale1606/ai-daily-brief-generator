import { paragraphs } from "../../lib/briefText";

export function BriefBody({ body, streaming }: { body: string; streaming: boolean }) {
  const paras = paragraphs(body);
  if (!paras.length && streaming)
    return (
      <div className="mt-6 space-y-3" aria-hidden>
        {[92, 100, 86, 97, 64].map((w, i) => (
          <div key={i} className="skeleton h-4" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
        ))}
      </div>
    );

  return (
    <div className="mt-6 space-y-4 text-base leading-[1.75] text-ink">
      {paras.map((p, i) => (
        <p key={i}>
          {p}
          {streaming && i === paras.length - 1 && <span className="caret" aria-hidden />}
        </p>
      ))}
    </div>
  );
}
