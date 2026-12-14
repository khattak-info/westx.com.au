import { redirect } from "next/navigation";
import Link from "next/link";
import { ApplicationList, type ApplicationRow } from "@/components/application-list";
import { JobForm } from "@/components/job-form";
import { JobList, type ApplicantOption, type JobRow } from "@/components/job-list";
import { SignOutButton } from "@/components/sign-out-button";
import { createClient } from "@/lib/supabase/server";

type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  role: string;
};

function DashboardHeader({ name, role }: { name: string; role: string }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5 md:px-10">
        <div>
          <Link href="/" className="text-sm font-bold tracking-tight text-slate-950">west<span className="text-teal-700">x</span> <span className="font-normal text-slate-400">/ portal</span></Link>
          <p className="mt-1 text-xs capitalize text-slate-500">{role.replace("_", " ")} workspace</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-slate-600 sm:block">{name}</span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}

function SectionHeading({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-xl font-semibold text-slate-950">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
    </div>
  );
}

function StatusBadge({ children }: { children: string }) {
  return <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-teal-900">{children.replace("_", " ")}</span>;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ registration?: string }>;
}) {
  const { registration } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (registration === "pending") {
      return (
        <main className="grid min-h-screen place-items-center bg-slate-50 px-6">
          <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Application received</p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-950">Check your inbox to finish setting up.</h1>
            <p className="mt-4 leading-7 text-slate-600">We have received your application. Confirm your email address using the link we sent, then sign in to follow your application status.</p>
            <a href="/login" className="mt-7 inline-block rounded-lg bg-slate-950 px-5 py-3 font-semibold text-white hover:bg-teal-800">Go to sign in</a>
          </div>
        </main>
      );
    }
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) redirect("/login");

  const role = profile.role;
  let content;

  if (role === "applicant") {
    const [{ data: application }, { data: jobs }] = await Promise.all([
      supabase
        .from("applications")
        .select("id, trade_type, region, suburbs, status, created_at")
        .eq("applicant_id", user.id)
        .maybeSingle(),
      supabase
        .from("jobs")
        .select("*")
        .eq("assigned_applicant_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    content = (
      <>
        <section>
          <SectionHeading title="Your application" description="Track your onboarding progress." />
          {application ? (
            <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-slate-950">{application.trade_type}</h3>
                  <p className="mt-1 text-sm text-slate-500">{application.region} · {application.suburbs.join(", ")}</p>
                </div>
                <StatusBadge>{application.status}</StatusBadge>
              </div>
            </article>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">No application is associated with this account.</p>
          )}
        </section>
        <section className="mt-10">
          <SectionHeading title="Jobs assigned to you" description="Only work explicitly assigned to your account appears here." />
          <JobList jobs={(jobs ?? []) as JobRow[]} applicants={[]} canAssign={false} />
        </section>
      </>
    );
  } else if (role === "manager") {
    const [{ data: applications }, { data: managerJobs }] = await Promise.all([
      supabase
        .from("applications")
        .select("applicant_id, trade_type, status, suburbs")
        .eq("assigned_manager_id", user.id),
      supabase
        .from("jobs")
        .select("*")
        .eq("assigned_manager_id", user.id)
        .order("created_at", { ascending: false }),
    ]);
    const applicantIds = (applications ?? []).map((application) => application.applicant_id);
    const approvedApplicantIds = (applications ?? [])
      .filter((application) => application.status === "approved")
      .map((application) => application.applicant_id);
    const [{ data: people }, { data: applicantJobs }] = await Promise.all([
      applicantIds.length
        ? supabase.from("profiles").select("id, full_name, email, phone").in("id", applicantIds)
        : Promise.resolve({ data: [] }),
      applicantIds.length
        ? supabase.from("jobs").select("*").in("assigned_applicant_id", applicantIds)
        : Promise.resolve({ data: [] }),
    ]);
    const jobsById = new Map<string, JobRow>();
    [...(managerJobs ?? []), ...(applicantJobs ?? [])].forEach((job) => jobsById.set(job.id, job as JobRow));
    const approvedPeople = (people ?? []).filter((person) =>
      approvedApplicantIds.includes(person.id),
    );

    content = (
      <>
        <section>
          <SectionHeading title="Your applicants" description="Applicants assigned to you by an administrator." />
          <div className="grid gap-3 md:grid-cols-2">
            {(applications ?? []).map((application) => {
              const person = (people ?? []).find((item) => item.id === application.applicant_id) as ProfileRow | undefined;
              return (
                <article key={application.applicant_id} className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-slate-950">{person?.full_name ?? "Applicant"}</h3>
                    <StatusBadge>{application.status}</StatusBadge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{person?.email} · {application.trade_type}</p>
                  <p className="mt-2 text-xs text-slate-500">{application.suburbs.join(", ")}</p>
                </article>
              );
            })}
            {!applications?.length && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">No applicants are assigned to you.</p>}
          </div>
        </section>
        <section className="mt-10">
          <SectionHeading title="Applicant jobs" description="Manage job assignments for your applicants." />
          <JobList jobs={[...jobsById.values()]} applicants={approvedPeople as ApplicantOption[]} canAssign />
        </section>
      </>
    );
  } else if (role === "business_developer") {
    const [{ data: jobs }, { data: approvedApplications }] = await Promise.all([
      supabase
        .from("jobs")
        .select("*")
        .eq("created_by_bd_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("applications")
        .select("applicant_id")
        .eq("status", "approved"),
    ]);
    const approvedIds = (approvedApplications ?? []).map((application) => application.applicant_id);
    const { data: people } = approvedIds.length
      ? await supabase.from("profiles").select("id, full_name, email").in("id", approvedIds)
      : { data: [] };

    content = (
      <>
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <SectionHeading title="Create a job" description="Share a new service request with approved contractors." />
          <JobForm />
        </section>
        <section className="mt-10">
          <SectionHeading title="Jobs you created" description="Monitor status and assign approved applicants." />
          <JobList jobs={(jobs ?? []) as JobRow[]} applicants={(people ?? []) as ApplicantOption[]} canAssign />
        </section>
      </>
    );
  } else if (role === "admin") {
    const [{ data: applications }, { data: managers }, { data: people }, { data: jobs }] = await Promise.all([
      supabase.from("applications").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id, full_name").eq("role", "manager"),
      supabase.from("profiles").select("id, full_name, email, phone").eq("role", "applicant"),
      supabase.from("jobs").select("*").order("created_at", { ascending: false }),
    ]);
    const applicants = (people ?? []) as ProfileRow[];
    const approvedApplicantIds = (applications ?? [])
      .filter((application) => application.status === "approved")
      .map((application) => application.applicant_id);
    const approvedApplicants = applicants.filter((person) => approvedApplicantIds.includes(person.id));
    const applicationRows = ((applications ?? []) as Array<Record<string, unknown>>).map((application) => ({
      ...application,
      applicant: applicants.find((person) => person.id === application.applicant_id) ?? null,
    })) as ApplicationRow[];

    content = (
      <>
        <section>
          <SectionHeading title="Applications" description="Review documents, update status and assign managers." />
          <ApplicationList applications={applicationRows} managers={managers ?? []} />
        </section>
        <section className="mt-10">
          <SectionHeading title="All jobs" description="System-wide job status and assignment oversight." />
          <JobList jobs={(jobs ?? []) as JobRow[]} applicants={approvedApplicants} canAssign />
        </section>
      </>
    );
  } else {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader name={profile.full_name} role={role} />
      <main className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
        <div className="mb-8">
          <p className="text-sm font-medium text-teal-800">Operations</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Good day, {profile.full_name.split(" ")[0]}</h1>
        </div>
        {content}
      </main>
    </div>
  );
}
