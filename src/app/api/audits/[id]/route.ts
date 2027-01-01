import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { maskAuditForStorage } from "@/lib/maskForStorage";
import { BriefAuditResponseSchema } from "@/lib/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_MESSAGE_CHARS = 12000;
const MAX_SUMMARY_CHARS = 8000;
const MAX_AUDIT_BYTES = 262144;

const UpdateAuditSchema = z.object({
  title: z.string().max(200).optional(),
  message: z.string().min(1).max(MAX_MESSAGE_CHARS),
  summary: z.string().max(MAX_SUMMARY_CHARS).default(""),
  audit: BriefAuditResponseSchema,
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Audit not found." }, { status: 404 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Audit history is not configured on this server." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("audits")
    .select("id, title, message, summary, audit, created_at, updated_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch audit:", error.code ?? "unknown");
    return NextResponse.json(
      { error: "Failed to load audit." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Audit not found." }, { status: 404 });
  }

  return NextResponse.json(data, { status: 200 });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Audit not found." }, { status: 404 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Audit history is not configured on this server." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = UpdateAuditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid audit payload." },
      { status: 400 }
    );
  }

  // Mandatory server-side PII masking backstop before database update.
  const masked = maskAuditForStorage({
    title: parsed.data.title,
    message: parsed.data.message,
    summary: parsed.data.summary,
    audit: parsed.data.audit,
  });

  if (
    masked.title.length < 1 ||
    masked.title.length > 200 ||
    masked.message.length > MAX_MESSAGE_CHARS ||
    masked.summary.length > MAX_SUMMARY_CHARS
  ) {
    return NextResponse.json(
      { error: "Audit payload exceeds allowed storage limits." },
      { status: 413 }
    );
  }

  const auditBytes = Buffer.byteLength(JSON.stringify(masked.audit), "utf8");
  if (auditBytes > MAX_AUDIT_BYTES) {
    return NextResponse.json(
      { error: "Audit JSON exceeds allowed storage limit." },
      { status: 413 }
    );
  }

  const { data, error } = await supabase
    .from("audits")
    .update({
      title: masked.title,
      message: masked.message,
      summary: masked.summary,
      audit: masked.audit,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, title, updated_at")
    .maybeSingle();

  if (error) {
    console.error("Failed to update audit:", error.code ?? "unknown");
    return NextResponse.json(
      { error: "Failed to save audit changes." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Audit not found." }, { status: 404 });
  }

  return NextResponse.json(data, { status: 200 });
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Audit not found." }, { status: 404 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Audit history is not configured on this server." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("audits")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Failed to delete audit:", error.code ?? "unknown");
    return NextResponse.json(
      { error: "Failed to delete audit." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Audit not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: data.id }, { status: 200 });
}
