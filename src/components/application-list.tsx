"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { applicationStatuses } from "@/lib/constants";

export type ApplicationRow = {
  id: string;
  applicant_id: string;
  trade_type: string;
  region: string;
  suburbs: string[];
  status: (typeof applicationStatuses)[number];
  assigned_manager_id: string | null;
  created_at: string;
  applicant: { full_name: string; email: string; phone: string } | null;
};

type ManagerOption = { id: string; full_name: string };

export function ApplicationList({
  applications,
  managers,
}: {
  applications: ApplicationRow[];
  managers: ManagerOption[];
}) {
  const router = useRouter();
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");

  async function update(id: string, change: Record<string, string | null>) {
    setSavingId(id);
    setError("");
    const response = await fetch(`/api/admin/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    });
    if (!response.ok) setError("Application update could not be saved.");
    else router.refresh();
    setSavingId("");
  }

  async function openDocument(id: string, type: "license" | "police-check") {
    const response = await fetch(`/api/admin/applications/${id}/documents?type=${type}`);
    const result = (await response.json()) as { url?: string };
    if (response.ok && result.url) window.open(result.url, "_blank", "noopener,noreferrer");
    else setError("The document could not be opened.");
  }

  if (!applications.length) {
    return <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">No applications to show yet.</p>;
  }

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {applications.map((application) => (
        <article key={application.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-slate-950">{application.applicant?.full_name ?? "Applicant"}</h3>
              <p className="mt-1 text-sm text-slate-600">{application.applicant?.email} · {application.applicant?.phone}</p>
              <p className="mt-2 text-sm text-slate-500">{application.trade_type} · {application.region}</p>
              <p className="mt-1 text-xs text-slate-500">{application.suburbs.join(", ")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => openDocument(application.id, "license")} className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Licence</button>
              <button onClick={() => openDocument(application.id, "police-check")} className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Police check</button>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <label className="text-xs font-medium text-slate-600">
              Status
              <select
                value={application.status}
                disabled={savingId === application.id}
                onChange={(event) => update(application.id, { status: event.target.value })}
                className="ml-2 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm capitalize text-slate-800"
              >
                {applicationStatuses
                  .filter((status) => {
                    if (application.status === "applied") return status !== "approved";
                    if (application.status === "processing") return status !== "applied";
                    return status === "approved";
                  })
                  .map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              Manager
              <select
                value={application.assigned_manager_id ?? ""}
                disabled={savingId === application.id}
                onChange={(event) => update(application.id, { assignedManagerId: event.target.value || null })}
                className="ml-2 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800"
              >
                <option value="">Unassigned</option>
                {managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.full_name}</option>)}
              </select>
            </label>
          </div>
        </article>
      ))}
    </div>
  );
}
