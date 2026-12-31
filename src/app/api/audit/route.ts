import { NextRequest, NextResponse } from "next/server";
import { AuditRequestSchema, BriefAuditResponseSchema } from "@/lib/schema";
import { getMockAuditResponse } from "@/lib/mockAudit";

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

    // TODO (Person 3 - Backend Lead): Plug in live LLM + quoteVerifier pipeline here
    // For now, if USE_MOCK_API is false but no LLM logic exists, return a 501
    return NextResponse.json(
      { error: "Live LLM pipeline not implemented yet." },
      { status: 501 }
    );

  } catch (error) {
    console.error("Audit API Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
