import Link from "next/link";
import { Logo } from "./Logo";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <aside className="fixed left-0 top-0 hidden h-full w-64 border-r border-border bg-surface/80 p-6 backdrop-blur lg:block">
        <Logo />
        <nav className="mt-12 space-y-2 font-mono text-sm">
          <Link className="block rounded border border-transparent px-3 py-2 text-zinc-300 hover:border-border hover:bg-white/5" href="/dashboard">
            overview
          </Link>
          <Link className="block rounded border border-transparent px-3 py-2 text-zinc-300 hover:border-border hover:bg-white/5" href="/dashboard/builds">
            builds
          </Link>
          <Link className="block rounded border border-transparent px-3 py-2 text-zinc-300 hover:border-border hover:bg-white/5" href="/dashboard/settings">
            settings
          </Link>
          <a className="block rounded border border-transparent px-3 py-2 text-zinc-300 hover:border-border hover:bg-white/5" href="/api/auth/logout">
            logout
          </a>
        </nav>
      </aside>
      <main className="lg:pl-64">{children}</main>
    </div>
  );
}
