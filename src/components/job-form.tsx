"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const inputClass =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15";

export function JobForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setSaving(true);
    const response = await fetch("/api/jobs", {
      method: "POST",
      body: new FormData(form),
    });
    const result = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(result.error ?? "Could not create job.");
      setSaving(false);
      return;
    }
    form.reset();
    setSaving(false);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">
        Job title<input required name="title" maxLength={160} className={inputClass} />
      </label>
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">
        Description<textarea required name="description" rows={3} className={inputClass} />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Duration<input required name="duration" placeholder="e.g. 4 hours" className={inputClass} />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Rate (AUD)<input required name="rate" type="number" min="0.01" step="0.01" className={inputClass} />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Area<input required name="area" placeholder="Parramatta, Western Sydney" className={inputClass} />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Client phone<input required name="clientPhone" type="tel" className={inputClass} />
      </label>
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">
        Site address<input required name="address" className={inputClass} />
      </label>
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">
        Attachment <span className="font-normal text-slate-500">(optional, JPG/PNG/PDF, max 10 MB)</span>
        <input name="attachment" type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" className={`${inputClass} file:mr-3 file:border-0 file:bg-white file:font-medium`} />
      </label>
      {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error}</p>}
      <button disabled={saving} className="rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 sm:col-span-2">
        {saving ? "Saving job…" : "Create job"}
      </button>
    </form>
  );
}
