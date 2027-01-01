import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Allows only same-site relative paths starting with a single "/".
 * Rejects protocol-relative URLs ("//"), backslashes ("\"), and explicit schemes.
 */
function sanitizeRedirectPath(nextParam: string | null): string {
  if (!nextParam) {
    return "/";
  }

  const trimmed = nextParam.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return "/";
  }

  // Reject any scheme/protocol before the first path query/hash delimiter.
  const beforeQueryOrHash = trimmed.split(/[?#]/, 1)[0] ?? "";
  if (beforeQueryOrHash.includes(":")) {
    return "/";
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") {
      return "/";
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const safeNext = sanitizeRedirectPath(searchParams.get("next"));

  const buildRedirectUrl = (path: string): string => {
    const forwardedHost = request.headers.get("x-forwarded-host");
    const isLocalEnv = process.env.NODE_ENV === "development";

    if (isLocalEnv || !forwardedHost) {
      return `${origin}${path}`;
    }

    const protocol = request.headers.get("x-forwarded-proto") === "http"
      ? "http"
      : "https";
    return `${protocol}://${forwardedHost}${path}`;
  };

  if (!code) {
    return NextResponse.redirect(buildRedirectUrl("/"));
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(buildRedirectUrl("/"));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(buildRedirectUrl("/"));
  }

  return NextResponse.redirect(buildRedirectUrl(safeNext));
}
