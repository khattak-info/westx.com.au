import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { JoinForm } from "@/components/join-form";

export const metadata = {
  title: "Join our team | WestX Facilities",
  description: "Apply to join the WestX contractor network in Western Sydney.",
};

export default function JoinUsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-7xl gap-12 px-6 py-14 md:grid-cols-[0.8fr_1.2fr] md:px-10 md:py-20">
        <section className="md:sticky md:top-28 md:self-start">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
            Join the WestX network
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950 md:text-5xl">
            Good work starts with good people.
          </h1>
          <p className="mt-5 leading-7 text-slate-600">
            Tell us about your trade, where you work and your qualifications.
            Our team will review your application and keep you updated.
          </p>
          <div className="mt-8 rounded-2xl bg-slate-950 p-6 text-white">
            <p className="font-semibold">Your application stays private.</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Supporting documents are stored securely and can only be viewed by
              authorised WestX administrators.
            </p>
          </div>
          <p className="mt-6 text-sm text-slate-500">
            Already applied?{" "}
            <Link href="/login" className="font-semibold text-teal-800 hover:underline">
              Sign in to your account
            </Link>
          </p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-9">
          <JoinForm />
        </section>
      </main>
    </>
  );
}
