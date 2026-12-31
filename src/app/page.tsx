"use client";

import { useBriefWorkspace } from "@/hooks/useBriefWorkspace";

export default function Home() {
  const { rawInput, setRawInput, runAudit, auditData, isLoading } = useBriefWorkspace();

  return (
    <main className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">BriefReady Audit</h1>
      <textarea
        className="w-full h-32 border p-2 mb-4"
        value={rawInput}
        onChange={(e) => setRawInput(e.target.value)}
        placeholder="Enter your project details..."
      />
      <button
        className="bg-blue-500 text-white px-4 py-2 rounded"
        onClick={() => runAudit()}
        disabled={isLoading}
      >
        {isLoading ? "Auditing..." : "Audit Request"}
      </button>

      {auditData && (
        <pre className="mt-4 p-4 bg-gray-100 overflow-auto">
          {JSON.stringify(auditData, null, 2)}
        </pre>
      )}
    </main>
  );
}
