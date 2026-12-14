import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { applicationSchema } from "@/lib/schemas";
import { createAdminClient } from "@/lib/supabase/admin";

const allowedFileTypes = new Set(["image/jpeg", "image/png", "application/pdf"]);
const maxFileSize = 5 * 1024 * 1024;
const extensionForType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
};

function isValidUpload(value: FormDataEntryValue | null): value is File {
  return value instanceof File && allowedFileTypes.has(value.type) && value.size > 0 && value.size <= maxFileSize;
}

async function hasValidFileSignature(value: File) {
  if (
    !allowedFileTypes.has(value.type) ||
    value.size === 0 ||
    value.size > maxFileSize
  ) {
    return false;
  }

  const bytes = new Uint8Array(await value.slice(0, 8).arrayBuffer());
  if (value.type === "application/pdf") {
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  }
  if (value.type === "image/png") {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
      (byte, index) => bytes[index] === byte,
    );
  }
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const parsed = applicationSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    password: formData.get("password"),
    tradeType: formData.get("tradeType"),
    suburbs: formData.getAll("suburbs"),
  });
  const license = formData.get("license");
  const policeCheck = formData.get("policeCheck");

  if (
    !parsed.success ||
    !isValidUpload(license) ||
    !isValidUpload(policeCheck) ||
    !(await hasValidFileSignature(license)) ||
    !(await hasValidFileSignature(policeCheck))
  ) {
    return NextResponse.json(
      { error: "Check your details and upload valid JPG, PNG or PDF files up to 5 MB." },
      { status: 400 },
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceRoleKey) {
    return NextResponse.json({ error: "Application service is not configured." }, { status: 500 });
  }
  const supabase = createAdminClient();
  const authClient = createSupabaseClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: userResult, error: createUserError } =
    await authClient.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone,
          role: "applicant",
        },
      },
    });

  if (createUserError || !userResult.user || !userResult.user.identities?.length) {
    return NextResponse.json(
      { error: "We could not create your account. Check your details and try signing in if you have already applied." },
      { status: 400 },
    );
  }

  const userId = userResult.user.id;
  const licensePath = `${userId}/${crypto.randomUUID()}.${extensionForType[license.type]}`;
  const policePath = `${userId}/${crypto.randomUUID()}.${extensionForType[policeCheck.type]}`;
  const uploadedPaths: string[] = [];

  try {
    const uploads = [
      [licensePath, license],
      [policePath, policeCheck],
    ] as const;
    for (const [path, file] of uploads) {
      const { error } = await supabase.storage
        .from("applicant-docs")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      uploadedPaths.push(path);
    }

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: userId,
        full_name: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        role: "applicant",
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (profileError) throw profileError;

    const { error: applicationError } = await supabase.from("applications").insert({
      applicant_id: userId,
      trade_type: parsed.data.tradeType,
      region: "Western Sydney",
      suburbs: parsed.data.suburbs,
      license_doc_path: licensePath,
      police_check_doc_path: policePath,
      status: "applied",
    });
    if (applicationError) throw applicationError;
  } catch {
    if (uploadedPaths.length) {
      await supabase.storage.from("applicant-docs").remove(uploadedPaths);
    }
    await supabase.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { error: "Your application could not be saved. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
