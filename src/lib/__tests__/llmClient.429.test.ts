import { runAuditPipeline, RateLimitError } from "../llmClient";

async function scenarioLongWait() {
  process.env.LLM_API_KEY = "test-key";
  process.env.LLM_API_BASE_URL = "https://example.com/v1";
  process.env.LLM_MODEL = "test-model";
  const origFetch = global.fetch;
  let calls = 0;
  global.fetch = (async () => { calls++; return new Response("{}", { status: 429, headers: { "Retry-After": "100" } }); }) as typeof fetch;
  try {
    await runAuditPipeline("hello world test message");
    console.log("FAIL long-wait: expected throw"); process.exit(1);
  } catch (e) {
    if (!(e instanceof RateLimitError)) { console.log("FAIL long-wait: unexpected", e); process.exit(1); }
    if (e.retryAfterSeconds !== 100) { console.log("FAIL long-wait: parsed", e.retryAfterSeconds); process.exit(1); }
    if (calls !== 1) { console.log("FAIL long-wait: calls", calls); process.exit(1); }
    console.log("PASS long-wait: RateLimitError 100s, no retry, calls=1");
  } finally { global.fetch = origFetch; }
}

async function scenarioShortRetry() {
  const origFetch = global.fetch;
  let calls = 0;
  global.fetch = (async () => {
    calls++;
    if (calls === 1) return new Response("{}", { status: 429, headers: { "Retry-After": "2" } });
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"originalMessage":"x","detectedLanguage":"English","confirmed":[],"unclear":[],"missing":[],"conflicts":[],"icebergWarnings":[],"draftBrief":{"projectGoal":"To be confirmed","pagesOrScreens":"To be confirmed","coreFeatures":"To be confirmed","contentOwnership":"To be confirmed","deadline":"To be confirmed","budget":"To be confirmed","definitionOfDone":"To be confirmed"},"deliverablesChecklist":[],"questions":[]}' } }] }), { status: 200 });
  }) as typeof fetch;
  try {
    const out = await runAuditPipeline("hello world test message");
    if (calls !== 2) { console.log("FAIL short-retry: calls", calls); process.exit(1); }
    console.log("PASS short-retry: retried once, calls=2, originalMessage=", out.originalMessage);
  } catch (e) { console.log("FAIL short-retry:", e); process.exit(1); }
  finally { global.fetch = origFetch; }
}

(async () => { await scenarioLongWait(); await scenarioShortRetry(); console.log("ALL PASS"); })();
