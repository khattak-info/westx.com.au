import { NextResponse } from "next/server";
import { jobSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

const attachmentTypes = new Set(["image/jpeg", "image/png", "application/pdf"]);
const attachmentExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
};

async function isValidAttachment(file: File) {
  if (!attachmentTypes.has(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024) {
    return false;
  }
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (file.type === "application/pdf") {
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  }
  if (file.type === "image/png") {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
      (byte, index) => bytes[index] === byte,
    );
  }
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export async function POST(request: Request) {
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
  if (profile?.role !== "business_developer") {
    return NextResponse.json({ error: "You cannot create jobs." }, { status: 403 });
  }

  const formData = await request.formData();
  const parsed = jobSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    duration: formData.get("duration"),
    rate: formData.get("rate"),
    area: formData.get("area"),
    address: formData.get("address"),
    clientPhone: formData.get("clientPhone"),
  });
  const file = formData.get("attachment");
  const attachment = file instanceof File && file.size > 0 ? file : null;
  const validAttachment = !attachment || (await isValidAttachment(attachment));
  if (
    !parsed.success ||
    !validAttachment ||
    (file !== null && !(file instanceof File))
  ) {
    return NextResponse.json(
      { error: "Check the job details and ensure any attachment is a JPG, PNG or PDF under 10 MB." },
      { status: 400 },
    );
  }

  let attachmentPath: string | null = null;
  if (attachment) {
    attachmentPath = `${user.id}/${crypto.randomUUID()}.${attachmentExtensions[attachment.type]}`;
    const { error } = await supabase.storage
      .from("job-attachments")
      .upload(attachmentPath, attachment, { contentType: attachment.type, upsert: false });
    if (error) return NextResponse.json({ error: "The attachment could not be uploaded." }, { status: 400 });
  }

  const { data: job, error } = await supabase
    .from("jobs")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description,
      duration: parsed.data.duration,
      rate: parsed.data.rate,
      area: parsed.data.area,
      address: parsed.data.address,
      client_phone: parsed.data.clientPhone,
      attachment_path: attachmentPath,
      created_by_bd_id: user.id,
    })
    .select("id")
    .single();

  if (error) {
    if (attachmentPath) await supabase.storage.from("job-attachments").remove([attachmentPath]);
    return NextResponse.json({ error: "The job could not be saved." }, { status: 403 });
  }

  return NextResponse.json({ id: job.id }, { status: 201 });
}
