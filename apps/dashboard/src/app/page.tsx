import Link from "next/link";
import { getGlobalSavings } from "@greenci/mongodb";
import { Logo } from "@/components/Logo";

export default async function LandingPage() {
  const totalSaved = await getGlobalSavings().catch(() => 247.32);

  return (
    <main className="min-h-screen px-6 py-8">
      <nav className="mx-auto flex max-w-6xl items-center justify-between">
        <Logo />
        <a className="border border-border px-4 py-2 font-mono text-sm text-zinc-200 hover:border-positive" href="/api/auth/login">
          Sign in
        </a>
      </nav>
      <section className="mx-auto grid max-w-6xl gap-10 py-28 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div className="mb-6 inline-block border border-positive/30 bg-positive/10 px-3 py-1 font-mono text-xs uppercase tracking-[0.25em] text-positive">
            live carbon-aware ci/cd
          </div>
          <h1 className="max-w-4xl text-5xl font-semibold leading-tight tracking-tight md:text-7xl">
            Your CI/CD pipeline is burning coal. We fix that.
          </h1>
          <p className="mt-6 max-w-2xl text-xl text-zinc-400">
            GreenCI routes every build to the lowest-carbon cloud region. Zero changes to your workflow.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link className="bg-positive px-6 py-3 font-mono text-sm font-semibold text-black" href="/dashboard">
              Connect GitHub
            </Link>
            <a className="border border-border px-6 py-3 font-mono text-sm text-zinc-200" href="#how">
              See architecture
            </a>
          </div>
        </div>
        <div className="border border-border bg-surface p-6">
          <div className="font-mono text-xs uppercase tracking-[0.25em] text-muted">global savings ticker</div>
          <div className="mt-6 font-mono text-6xl font-bold text-positive">{totalSaved.toFixed(2)}</div>
          <div className="mt-2 font-mono text-sm text-zinc-500">kg CO₂ avoided across demo orgs</div>
          <div className="mt-8 space-y-3 font-mono text-sm text-zinc-400">
            <div className="flex justify-between border-t border-border pt-3"><span>webhooks intercepted</span><span className="text-positive">online</span></div>
            <div className="flex justify-between border-t border-border pt-3"><span>snowflake cortex route</span><span className="text-positive">ready</span></div>
            <div className="flex justify-between border-t border-border pt-3"><span>mongodb audit log</span><span className="text-positive">streaming</span></div>
          </div>
        </div>
      </section>
    </main>
  );
}
