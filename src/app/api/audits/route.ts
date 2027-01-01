import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { maskAuditForStorage } from "@/lib/maskForStorage";
import { BriefAuditResponseSchema } from "@/lib/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 20;
const MAX_MESSAGE_CHARS = 12000;
const MAX_SUMMARY_CHARS = 8000;
const MAX_AUDIT_BYTES = 262144;

const CreateAuditSchema = z.object({
  title: z.string().max(200).optional(),
  message: z.string().min(1).max(MAX_MESSAGE_CHARS),
  summary: z.string().max(MAX_SUMMARY_CHARS).default(""),
  audit: BriefAuditResponseSchema,
});

function parseNonNegativeInt(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return parsed;
}

export async function GET(request: NextRequest) {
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

  const { searchParams } = request.nextUrl;
  const rawLimit = parseNonNegativeInt(
    searchParams.get("limit"),
    DEFAULT_PAGE_SIZE
  );
  const limit = Math.min(Math.max(rawLimit, 1), MAX_PAGE_SIZE);
  const offset = parseNonNegativeInt(searchParams.get("offset"), 0);

  // Fetch limit + 1 to determine hasMore without a separate count query.
  const { data, error } = await supabase
    .from("audits")
    .select("id, title, created_at, updated_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit);

  if (error) {
    console.error("Failed to list audits:", error.code ?? "unknown");
    return NextResponse.json(
      { error: "Failed to load audit history." },
      { status: 500 }
    );
  }

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;

  return NextResponse.json({
    items,
    hasMore,
    nextOffset: offset + items.length,
  });
}

export async function POST(request: NextRequest) {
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

  const parsed = CreateAuditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid audit payload." },
      { status: 400 }
    );
  }

  // Mandatory server-side PII masking backstop before database write.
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
    .insert({
      user_id: user.id,
      title: masked.title,
      message: masked.message,
      summary: masked.summary,
      audit: masked.audit,
    })
    .select("id, title, created_at, updated_at")
    .single();

  if (error || !data) {
    console.error("Failed to create audit:", error?.code ?? "unknown");
    return NextResponse.json(
      { error: "Failed to save audit." },
      { status: 500 }
    );
  }

  return NextResponse.json(data, { status: 201 });
}
