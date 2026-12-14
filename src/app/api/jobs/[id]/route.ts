import { NextResponse } from "next/server";
import { jobUpdateSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const body: unknown = await request.json();
  const parsed = jobUpdateSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "Invalid job update." }, { status: 400 });
  }

  const update: Record<string, string | null> = {};
  if (parsed.data.status !== undefined) update.status = parsed.data.status;
  if (parsed.data.assignedApplicantId !== undefined) {
    update.assigned_applicant_id = parsed.data.assignedApplicantId;
    if (parsed.data.status === undefined) {
      update.status = parsed.data.assignedApplicantId ? "assigned" : "open";
    }
  }
  if (parsed.data.assignedManagerId !== undefined) {
    update.assigned_manager_id = parsed.data.assignedManagerId;
  }
  if (profile?.role === "manager") update.assigned_manager_id = user.id;

  const { id } = await params;
  const { error } = await supabase.from("jobs").update(update).eq("id", id);
  if (error) {
    return NextResponse.json({ error: "You are not authorised to make this job update." }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
