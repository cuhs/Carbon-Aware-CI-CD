export function StatCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="border border-border bg-surface p-5">
      <div className="font-mono text-xs uppercase tracking-[0.22em] text-muted">{label}</div>
      <div className="mt-4 font-mono text-4xl font-semibold text-positive">{value}</div>
      <div className="mt-2 text-sm text-zinc-500">{sub}</div>
    </div>
  );
}
