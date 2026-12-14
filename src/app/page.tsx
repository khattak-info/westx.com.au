import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Clock3,
  HardHat,
  Leaf,
  Sparkles,
  Wrench,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";

const services = [
  {
    icon: Building2,
    title: "Facilities management",
    text: "Reliable, coordinated care for commercial buildings and the people who use them.",
  },
  {
    icon: Sparkles,
    title: "Commercial cleaning",
    text: "Consistent cleaning programs tailored to your site, schedule and standards.",
  },
  {
    icon: Leaf,
    title: "Grounds & maintenance",
    text: "Practical upkeep that keeps properties safe, welcoming and working as they should.",
  },
];

const priorities = [
  ["P1", "Emergency", "Immediate response"],
  ["P2", "Urgent", "Same-day response"],
  ["P3", "Priority", "Within 2 business days"],
  ["P4", "Routine", "Scheduled response"],
  ["P5", "Planned", "Agreed service window"],
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_5%,rgba(45,212,191,0.2),transparent_40%)]" />
          <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-24 md:grid-cols-[1.1fr_0.9fr] md:items-center md:px-10 md:py-32">
            <div>
              <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-teal-200">
                <BadgeCheck size={16} /> Western Sydney, ready when you are
              </p>
              <h1 className="max-w-3xl text-5xl font-semibold leading-[1.08] tracking-tight md:text-7xl">
                Facilities that work. Service you can count on.
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-8 text-slate-300">
                One dependable partner for facilities management, commercial
                cleaning, grounds and maintenance across Western Sydney.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <a
                  href="mailto:hello@westx.com.au?subject=Request%20a%20quote"
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-teal-300"
                >
                  Request a quote <ArrowRight size={17} />
                </a>
                <Link
                  href="/join-us"
                  className="rounded-lg border border-white/20 px-5 py-3 font-semibold text-white transition hover:bg-white/10"
                >
                  Join our team
                </Link>
              </div>
              <div className="mt-12 flex items-center gap-3 text-sm text-slate-400">
                <Clock3 size={17} className="text-teal-300" />
                Clear priorities. Responsive teams. Quality you can see.
              </div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-7 shadow-2xl shadow-black/20 backdrop-blur md:p-9">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-200">
                    Service response
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">The right response, every time.</h2>
                </div>
                <div className="rounded-xl bg-teal-400/10 p-3 text-teal-200">
                  <HardHat size={25} />
                </div>
              </div>
              <div className="mt-7 space-y-3">
                {priorities.map(([code, name, response]) => (
                  <div
                    key={code}
                    className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-lg bg-teal-400/10 text-sm font-bold text-teal-200">
                        {code}
                      </span>
                      <span className="font-medium">{name}</span>
                    </div>
                    <span className="text-right text-sm text-slate-400">{response}</span>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs leading-5 text-slate-400">
                Response targets are agreed with each client and reflect site
                access, safety and service requirements.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 py-20 md:px-10 md:py-28">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
              What we do
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">
              Well-managed places start with the right people.
            </h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              WestX connects experienced local teams with the work that keeps
              workplaces and properties at their best.
            </p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {services.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="grid size-12 place-items-center rounded-xl bg-teal-50 text-teal-800">
                  <Icon size={23} />
                </div>
                <h3 className="mt-6 text-xl font-semibold text-slate-950">{title}</h3>
                <p className="mt-3 leading-7 text-slate-600">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-slate-200 bg-slate-50">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-14 md:flex-row md:items-center md:justify-between md:px-10">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
                Built on strong local teams
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 md:text-3xl">
                Skilled in the field. Connected behind the scenes.
              </h2>
            </div>
            <Link
              href="/join-us"
              className="inline-flex shrink-0 items-center gap-2 font-semibold text-slate-900 hover:text-teal-800"
            >
              Work with WestX <Wrench size={17} />
            </Link>
          </div>
        </section>
      </main>
      <footer className="bg-white px-6 py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} WestX Facilities. Western Sydney, Australia.
      </footer>
    </>
  );
}
