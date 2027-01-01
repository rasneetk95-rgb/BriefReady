import { NextRequest, NextResponse } from "next/server";
import { AuditRequestSchema, BriefAuditResponseSchema } from "@/lib/schema";
import { getMockAuditResponse } from "@/lib/mockAudit";
import { runAuditPipeline, TimeoutError, RateLimitError } from "@/lib/llmClient";

/** Allow long-running LLM audits on serverless (Next.js max is 60s). */
export const maxDuration = 60;

/**
 * API Route: POST /api/audit
 * Handles the project request and returns the audit results.
 */
export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    // 1. Validate the request body
    const parsed = AuditRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request data",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { message } = parsed.data;

    // 2. Decide whether to use Mock API or real LLM
    const useMock = process.env.USE_MOCK_API !== "false";

    if (useMock) {
      const mockResponse = getMockAuditResponse(message);

      // Validate the mock response against the schema to ensure consistency
      const validatedMock = BriefAuditResponseSchema.parse(mockResponse);

      return NextResponse.json(validatedMock);
    }

    // Live LLM pipeline (Person 3 - Backend Lead)
    try {
      const result = await runAuditPipeline(message);
      return NextResponse.json(result, { status: 200 });
    } catch (pipelineError) {
      if (pipelineError instanceof TimeoutError) {
        return NextResponse.json(
          { error: "Audit request timed out. Please try again." },
          { status: 504 }
        );
      }
      if (pipelineError instanceof RateLimitError) {
        return NextResponse.json(
          { error: pipelineError.message },
          { status: 429, headers: { "Retry-After": String(pipelineError.retryAfterSeconds) } }
        );
      }
      return NextResponse.json(
        { error: "Audit failed to generate a valid response. Please try again." },
        { status: 502 }
      );
    }

  } catch (error) {
    console.error("Audit API Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}