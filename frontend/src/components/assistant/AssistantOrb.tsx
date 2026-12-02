export function AssistantOrb({ size = "size-28", busy = false }: { size?: string; busy?: boolean }) {
  return (
    <div className={`relative shrink-0 ${size}`} aria-hidden>
      <div className="absolute -inset-[35%] rounded-full bg-[radial-gradient(closest-side,oklch(0.86_0.09_40/0.55),transparent)] blur-xl" />
      <div
        data-busy={busy || undefined}
        className="orb-drift absolute inset-0 rounded-full blur-[6px]"
        style={{
          background: [
            "radial-gradient(circle at 34% 42%, oklch(0.63 0.22 25) 0%, transparent 46%)",
            "radial-gradient(circle at 66% 36%, oklch(0.84 0.16 75) 0%, transparent 48%)",
            "radial-gradient(circle at 52% 68%, oklch(0.72 0.19 45) 0%, transparent 55%)",
            "radial-gradient(circle at 50% 50%, oklch(0.92 0.06 40) 0%, oklch(0.95 0.03 30) 70%, transparent 72%)",
          ].join(", "),
        }}
      />
      <div className="absolute left-[30%] top-[20%] h-[22%] w-[30%] rounded-full bg-white/50 blur-md" />
    </div>
  );
}
