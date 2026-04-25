import Link from "next/link";
import { getBuildEvents } from "@greenci/mongodb";
import { Shell } from "@/components/Shell";
import { getOrgContext } from "@/lib/auth";

export default async function BuildsPage({
  searchParams,
}: {
  searchParams: { page?: string; repo?: string; from?: string; to?: string };
}) {
  const { orgId } = await getOrgContext();
  const page = Number(searchParams.page ?? 1);
  const data = await getBuildEvents({
    orgId,
    page,
    limit: 20,
    repo: searchParams.repo,
    from: searchParams.from ? new Date(searchParams.from) : undefined,
    to: searchParams.to ? new Date(searchParams.to) : undefined,
  }).catch(() => getBuildEvents({ orgId: "org_demo", page, limit: 20 }));

  return (
    <Shell>
      <div className="p-6 lg:p-10">
        <div className="mb-8">
          <div className="font-mono text-xs uppercase tracking-[0.25em] text-muted">audit log</div>
          <h1 className="mt-2 text-3xl font-semibold">Build events</h1>
        </div>
        <div className="border border-border bg-surface p-5">
          <table className="w-full text-left font-mono text-xs">
            <thead className="text-muted">
              <tr className="border-b border-border">
                <th className="py-3">time</th>
                <th className="py-3">repo</th>
                <th className="py-3">PR</th>
                <th className="py-3">route</th>
                <th className="py-3">saved</th>
                <th className="py-3">minutes</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((event) => (
                <tr key={`${event.prUrl}-${event.commitSha}`} className="border-b border-border/70">
                  <td className="py-3 text-zinc-500">{new Date(event.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 text-zinc-200">{event.repoName}</td>
                  <td className="max-w-xs truncate py-3">
                    <a className="text-positive hover:underline" href={event.prUrl}>{event.prTitle}</a>
                  </td>
                  <td className="py-3">{event.defaultRegion} → <span className="text-positive">{event.chosenRegion}</span></td>
                  <td className="py-3 text-positive">{event.carbonSavedKg.toFixed(2)} kg</td>
                  <td className="py-3">{event.estimatedMinutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-5 flex items-center justify-between font-mono text-sm text-muted">
            <span>page {data.page} / {Math.max(1, data.pages)}</span>
            <div className="space-x-3">
              {page > 1 && <Link href={`/dashboard/builds?page=${page - 1}`}>prev</Link>}
              {page < data.pages && <Link href={`/dashboard/builds?page=${page + 1}`}>next</Link>}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
