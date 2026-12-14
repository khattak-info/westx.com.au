import { NextResponse } from "next/server";
import { applicationUpdateSchema } from "@/lib/schemas";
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
  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const body: unknown = await request.json();
  const parsed = applicationUpdateSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "Invalid application update." }, { status: 400 });
  }

  const update: Record<string, string | null> = {
    reviewed_by_admin_id: user.id,
  };
  if (parsed.data.status !== undefined) update.status = parsed.data.status;
  if (parsed.data.assignedManagerId !== undefined) {
    update.assigned_manager_id = parsed.data.assignedManagerId;
  }
  const { id } = await params;
  const { error } = await supabase.from("applications").update(update).eq("id", id);
  if (error) {
    return NextResponse.json({ error: "The application could not be updated." }, { status: 403 });
  }
  return NextResponse.json({ ok: true });
}
