import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function GET(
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

  const url = new URL(request.url);
  const document = url.searchParams.get("type");
  if (document !== "license" && document !== "police-check") {
    return NextResponse.json({ error: "Invalid document." }, { status: 400 });
  }

  const { id } = await params;
  const admin = createAdminClient();
  const { data: application } = await admin
    .from("applications")
    .select("license_doc_path, police_check_doc_path")
    .eq("id", id)
    .single();
  if (!application) return NextResponse.json({ error: "Application not found." }, { status: 404 });

  const path =
    document === "license"
      ? application.license_doc_path
      : application.police_check_doc_path;
  const { data, error } = await admin.storage
    .from("applicant-docs")
    .createSignedUrl(path, 60);
  if (error || !data) {
    return NextResponse.json({ error: "Document could not be opened." }, { status: 404 });
  }
  return NextResponse.json({ url: data.signedUrl });
}
