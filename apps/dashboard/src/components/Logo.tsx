export function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-9 w-9 place-items-center rounded border border-positive/40 bg-positive/10 font-mono text-sm text-positive">
        GC
      </div>
      <div>
        <div className="font-mono text-lg font-semibold tracking-tight">GreenCI</div>
        <div className="font-mono text-[10px] uppercase tracking-[0.35em] text-muted">carbon router</div>
      </div>
    </div>
  );
}
