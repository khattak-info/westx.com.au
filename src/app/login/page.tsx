import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { LoginForm } from "@/components/login-form";

export const metadata = {
  title: "Portal login | WestX Facilities",
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-lg px-6 py-16 md:py-24">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm md:p-9">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">WestX portal</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Welcome back</h1>
          <p className="mt-2 text-slate-600">Sign in to continue to your secure workspace.</p>
          <LoginForm />
          <p className="mt-6 text-center text-sm text-slate-500">
            New to WestX?{" "}
            <Link href="/join-us" className="font-semibold text-teal-800 hover:underline">Apply to join</Link>
          </p>
        </div>
      </main>
    </>
  );
}
