import { Shell } from "@/components/Shell";
import { getOrgContext } from "@/lib/auth";

export default async function SettingsPage() {
  const { isAdmin } = await getOrgContext();
  const webhookUrl = `${process.env.MCP_SERVER_URL ?? "https://greenci-mcp.railway.app"}/webhook/github`;

  return (
    <Shell>
      <div className="p-6 lg:p-10">
        <div className="mb-8">
          <div className="font-mono text-xs uppercase tracking-[0.25em] text-muted">configuration</div>
          <h1 className="mt-2 text-3xl font-semibold">Settings</h1>
        </div>
        {!isAdmin ? (
          <div className="border border-warning/40 bg-warning/10 p-5 text-warning">Admin role required.</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="border border-border bg-surface p-5">
              <h2 className="font-mono text-sm uppercase tracking-[0.2em] text-muted">Connected repos</h2>
              <ul className="mt-5 space-y-3 font-mono text-sm text-zinc-300">
                <li>greenci-demo/frontend</li>
                <li>greenci-demo/api-service</li>
                <li>greenci-demo/data-pipeline</li>
              </ul>
            </section>
            <section className="border border-border bg-surface p-5">
              <h2 className="font-mono text-sm uppercase tracking-[0.2em] text-muted">Webhook setup</h2>
              <p className="mt-4 text-sm text-zinc-400">Add this URL in GitHub → Settings → Webhooks:</p>
              <code className="mt-4 block border border-border bg-black p-3 font-mono text-sm text-positive">{webhookUrl}</code>
              <p className="mt-4 text-sm text-zinc-500">Content type: application/json. Events: Pull requests.</p>
            </section>
            <section className="border border-border bg-surface p-5 lg:col-span-2">
              <h2 className="font-mono text-sm uppercase tracking-[0.2em] text-muted">Default region preferences</h2>
              <div className="mt-4 grid gap-3 font-mono text-sm md:grid-cols-3">
                <div className="border border-border p-4"><div className="text-muted">default</div><div className="mt-2 text-zinc-200">us-east-1</div></div>
                <div className="border border-border p-4"><div className="text-muted">continent bias</div><div className="mt-2 text-zinc-200">US demo</div></div>
                <div className="border border-border p-4"><div className="text-muted">max build route</div><div className="mt-2 text-zinc-200">30 min</div></div>
              </div>
            </section>
          </div>
        )}
      </div>
    </Shell>
  );
}
