const HEADLINE = /^\s*HEADLINE:\s*(.*)$/m;

export function parseDraft(draft: string): { headline: string; body: string } {
  const m = HEADLINE.exec(draft);
  if (!m) {
    return "HEADLINE:".startsWith(draft.trim()) ? { headline: "", body: "" } : { headline: "", body: draft.trim() };
  }
  const headline = m[1].trim().replace(/^"|"$/g, "").replace(/\.$/, "");
  const body = (draft.slice(0, m.index) + draft.slice(m.index + m[0].length)).trim();
  return { headline, body };
}

export function wordCount(text: string): number {
  return (text.match(/[\w'’-]+/g) ?? []).length;
}

export function paragraphs(body: string): string[] {
  return body
    .split(/\n{2,}|\n(?=[^\n]{1,24} — )/)
    .map((p) => p.trim())
    .filter(Boolean);
}
