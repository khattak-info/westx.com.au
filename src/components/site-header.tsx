import Link from "next/link";
import { Building2 } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 md:px-10">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-950">
          <span className="grid size-9 place-items-center rounded-lg bg-slate-950 text-teal-300">
            <Building2 size={20} />
          </span>
          west<span className="text-teal-700">x</span>
        </Link>
        <div className="flex items-center gap-5 text-sm font-medium">
          <Link href="/login" className="hidden text-slate-600 hover:text-slate-950 sm:block">
            Portal login
          </Link>
          <Link
            href="/join-us"
            className="rounded-lg bg-slate-950 px-4 py-2.5 text-white transition hover:bg-teal-800"
          >
            Join our team
          </Link>
        </div>
      </nav>
    </header>
  );
}
