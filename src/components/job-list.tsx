"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { jobStatuses, type JobStatus } from "@/lib/constants";

export type JobRow = {
  id: string;
  title: string;
  description: string;
  duration: string;
  rate: number;
  area: string;
  address: string;
  client_phone: string;
  attachment_path: string | null;
  status: JobStatus;
  assigned_applicant_id: string | null;
  assigned_manager_id: string | null;
  created_at: string;
};

export type ApplicantOption = { id: string; full_name: string; email: string };

export function JobList({
  jobs,
  applicants,
  canAssign,
}: {
  jobs: JobRow[];
  applicants: ApplicantOption[];
  canAssign: boolean;
}) {
  const router = useRouter();
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");

  async function updateJob(id: string, field: "status" | "assignedApplicantId", value: string) {
    setSavingId(id);
    setError("");
    const change: Record<string, string | null> = { [field]: value || null };
    if (field === "assignedApplicantId") change.status = value ? "assigned" : "open";
    const response = await fetch(`/api/jobs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    });
    if (!response.ok) setError("That job update could not be saved.");
    else router.refresh();
    setSavingId("");
  }

  async function openAttachment(id: string) {
    const response = await fetch(`/api/jobs/${id}/attachment`);
    const result = (await response.json()) as { url?: string };
    if (response.ok && result.url) window.open(result.url, "_blank", "noopener,noreferrer");
    else setError("The attachment could not be opened.");
  }

  if (!jobs.length) {
    return <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">No jobs to show yet.</p>;
  }

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {jobs.map((job) => (
        <article key={job.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-950">{job.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{job.area} · {job.duration} · ${Number(job.rate).toFixed(2)}</p>
            </div>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-teal-900">{job.status.replace("_", " ")}</span>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-600">{job.description}</p>
          <p className="mt-2 text-xs text-slate-500">{job.address} · Client {job.client_phone}</p>
          {job.attachment_path && (
            <button onClick={() => openAttachment(job.id)} className="mt-3 text-sm font-semibold text-teal-800 hover:underline">
              Open job attachment
            </button>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <label className="text-xs font-medium text-slate-600">
              Status
              <select
                value={job.status}
                disabled={savingId === job.id}
                onChange={(event) => updateJob(job.id, "status", event.target.value)}
                className="ml-2 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800"
              >
                {jobStatuses.map((status) => (
                  <option key={status} value={status} disabled={status === "assigned" && !job.assigned_applicant_id}>
                    {status.replace("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            {canAssign && (
              <label className="text-xs font-medium text-slate-600">
                Assigned contractor
                <select
                  value={job.assigned_applicant_id ?? ""}
                  disabled={savingId === job.id}
                  onChange={(event) => updateJob(job.id, "assignedApplicantId", event.target.value)}
                  className="ml-2 max-w-56 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800"
                >
                  <option value="">Unassigned</option>
                  {applicants.map((applicant) => (
                    <option key={applicant.id} value={applicant.id}>{applicant.full_name}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
