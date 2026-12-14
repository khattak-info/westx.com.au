"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { applicationSchema } from "@/lib/schemas";
import { suburbs, trades } from "@/lib/constants";
import type { z } from "zod";

type JoinFormData = z.infer<typeof applicationSchema>;

const fieldClass =
  "mt-2 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-slate-950 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15";

function FileField({
  id,
  label,
  onChange,
  file,
}: {
  id: string;
  label: string;
  onChange: (file: File | null) => void;
  file: File | null;
}) {
  return (
    <label className="block rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
      <span className="block text-sm font-semibold text-slate-800">{label}</span>
      <span className="mt-1 block text-xs text-slate-500">JPG, PNG or PDF · max 5 MB</span>
      <input
        id={id}
        name={id}
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
        required
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        className="mt-3 block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-2 file:font-medium file:text-slate-700"
      />
      {file && <span className="mt-2 block truncate text-xs text-teal-800">{file.name}</span>}
    </label>
  );
}

export function JoinForm() {
  const router = useRouter();
  const [license, setLicense] = useState<File | null>(null);
  const [policeCheck, setPoliceCheck] = useState<File | null>(null);
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<JoinFormData>({
    resolver: zodResolver(applicationSchema),
    defaultValues: { suburbs: [] },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError("");
    if (!license || !policeCheck) {
      setServerError("Please upload both your licence and police check.");
      return;
    }

    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => {
      if (key === "suburbs" && Array.isArray(value)) {
        value.forEach((suburb) => formData.append("suburbs", suburb));
      } else {
        formData.append(key, String(value));
      }
    });
    formData.append("license", license);
    formData.append("policeCheck", policeCheck);

    setSubmitting(true);
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not submit application.");
      router.push("/dashboard?registration=pending");
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Could not submit application.");
      setSubmitting(false);
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-7">
      <div>
        <h2 className="text-2xl font-semibold text-slate-950">Contractor application</h2>
        <p className="mt-2 text-sm text-slate-600">
          All fields are required unless marked optional.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-800">
          Full name
          <input autoComplete="name" className={fieldClass} {...register("fullName")} />
          {errors.fullName && <span className="mt-1 block text-xs text-red-700">Enter your full name.</span>}
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Phone number
          <input type="tel" autoComplete="tel" className={fieldClass} {...register("phone")} />
          {errors.phone && <span className="mt-1 block text-xs text-red-700">Enter a valid phone number.</span>}
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Email address
          <input type="email" autoComplete="email" className={fieldClass} {...register("email")} />
          {errors.email && <span className="mt-1 block text-xs text-red-700">Enter a valid email address.</span>}
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Password
          <input type="password" autoComplete="new-password" className={fieldClass} {...register("password")} />
          {errors.password && <span className="mt-1 block text-xs text-red-700">Use at least 10 characters.</span>}
        </label>
        <label className="block text-sm font-medium text-slate-800 sm:col-span-2">
          Trade type
          <select className={fieldClass} defaultValue="" {...register("tradeType")}>
            <option value="" disabled>Select your trade</option>
            {trades.map((trade) => <option key={trade}>{trade}</option>)}
          </select>
          {errors.tradeType && <span className="mt-1 block text-xs text-red-700">Choose a trade type.</span>}
        </label>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-slate-800">Western Sydney suburbs</legend>
        <p className="mt-1 text-xs text-slate-500">Select every area where you can take on work.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {suburbs.map((suburb) => (
            <label key={suburb} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700">
              <input type="checkbox" value={suburb} className="accent-teal-700" {...register("suburbs")} />
              {suburb}
            </label>
          ))}
        </div>
        {errors.suburbs && <span className="mt-2 block text-xs text-red-700">Select at least one suburb.</span>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <FileField id="license" label="Licence or trade qualification" file={license} onChange={setLicense} />
        <FileField id="policeCheck" label="Police check" file={policeCheck} onChange={setPoliceCheck} />
      </div>

      {serverError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{serverError}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-slate-950 px-5 py-3.5 font-semibold text-white transition hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60"
      >
        {submitting ? "Submitting application…" : "Submit application"}
      </button>
      <p className="text-center text-xs leading-5 text-slate-500">
        Your application is securely stored. By applying, you agree to be contacted
        about suitable work opportunities.
      </p>
    </form>
  );
}
