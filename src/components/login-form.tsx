"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: String(formData.get("email")),
      password: String(formData.get("password")),
    });

    if (signInError) {
      setError("Sign in failed. Check your details and confirm your email address.");
      setSubmitting(false);
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-5">
      <label className="block text-sm font-medium text-slate-800">
        Email address
        <input
          required
          name="email"
          type="email"
          autoComplete="email"
          className="mt-2 w-full rounded-lg border border-slate-300 px-3.5 py-3 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
        />
      </label>
      <label className="block text-sm font-medium text-slate-800">
        Password
        <input
          required
          name="password"
          type="password"
          autoComplete="current-password"
          className="mt-2 w-full rounded-lg border border-slate-300 px-3.5 py-3 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
        />
      </label>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <button
        disabled={submitting}
        className="w-full rounded-lg bg-slate-950 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {submitting ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
