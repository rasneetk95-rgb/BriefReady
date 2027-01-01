import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

/**
 * Creates a browser Supabase client, or returns null when Supabase env vars are unconfigured.
 */
export function createSupabaseBrowserClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) {
    return null;
  }

  return createBrowserClient(config.url, config.publishableKey);
}
