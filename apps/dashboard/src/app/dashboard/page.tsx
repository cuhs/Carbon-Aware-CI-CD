import { getDashboardStats } from "@greenci/mongodb";
import { SavingsChart } from "@/components/SavingsChart";
import { Shell } from "@/components/Shell";
import { StatCard } from "@/components/StatCard";
import { formatKg, timeAgo } from "@/lib/format";
import { getOrgContext } from "@/lib/auth";

export default async function DashboardPage() {
  const { orgId } = await getOrgContext();
  const data = await getDashboardStats(orgId).catch(() => getDashboardStats("org_demo"));

  return (
    <Shell>
      <div className="p-6 lg:p-10">
        <div className="mb-8">
          <div className="font-mono text-xs uppercase tracking-[0.25em] text-muted">mission control</div>
          <h1 className="mt-2 text-3xl font-semibold">Carbon routing dashboard</h1>
        </div>

        <section className="grid gap-4 md:grid-cols-3">
          <StatCard label="CO₂ saved this month" value={formatKg(data.month.carbonSavedKg)} sub="vs default us-east-1 routing" />
          <StatCard label="Builds routed" value={data.month.buildsRouted.toString()} sub="GitHub pull requests intercepted" />
          <StatCard label="Avg reduction" value={`${data.month.averageReductionPct}%`} sub="lower carbon intensity per build" />
        </section>

        <section className="mt-8 grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="border border-border bg-surface p-5">
            <div className="mb-5 font-mono text-sm uppercase tracking-[0.2em] text-muted">live build feed</div>
            <div className="space-y-3">
              {data.recentEvents.map((event) => (
                <div key={`${event.prUrl}-${event.commitSha}`} className="border border-border bg-black/25 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="font-mono text-sm text-zinc-200">{event.repoName}</div>
                      <div className="mt-1 max-w-md truncate text-sm text-zinc-500">{event.prTitle}</div>
                    </div>
                    <div className="whitespace-nowrap font-mono text-xs text-muted">{timeAgo(event.createdAt)}</div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 font-mono text-xs">
                    <span className="text-zinc-500">{event.defaultRegion} → <span className="text-positive">{event.chosenRegion}</span></span>
                    <span className="text-positive">+{event.carbonSavedKg.toFixed(2)} kg CO₂</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-border bg-surface p-5">
            <div className="mb-5 font-mono text-sm uppercase tracking-[0.2em] text-muted">30-day savings trend</div>
            <SavingsChart data={data.daily} />
          </div>
        </section>

        <section className="mt-8 border border-border bg-surface p-5">
          <div className="mb-5 font-mono text-sm uppercase tracking-[0.2em] text-muted">region leaderboard</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-sm">
              <thead className="text-muted">
                <tr className="border-b border-border">
                  <th className="py-3">region</th>
                  <th className="py-3">routed builds</th>
                  <th className="py-3">avg carbon</th>
                  <th className="py-3">saved</th>
                </tr>
              </thead>
              <tbody>
                {data.leaderboard.map((row) => (
                  <tr key={row.region} className="border-b border-border/70">
                    <td className="py-3 text-positive">{row.region}</td>
                    <td className="py-3">{row.routedBuilds}</td>
                    <td className="py-3">{row.avgCarbonIntensity} gCO₂/kWh</td>
                    <td className="py-3">{row.totalSavedKg} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Shell>
  );
}
