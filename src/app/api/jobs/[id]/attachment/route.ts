import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { id } = await params;
  const { data: job } = await supabase
    .from("jobs")
    .select("attachment_path")
    .eq("id", id)
    .maybeSingle();
  if (!job?.attachment_path) {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("job-attachments")
    .createSignedUrl(job.attachment_path, 60);
  if (error || !data) {
    return NextResponse.json({ error: "Attachment could not be opened." }, { status: 404 });
  }
  return NextResponse.json({ url: data.signedUrl });
}
