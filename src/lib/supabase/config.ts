export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

/**
 * Reads public Supabase configuration safely.
 * Returns null if either variable is missing or blank so the app runs cleanly in Guest Mode.
 */
export function getSupabaseConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) {
    return null;
  }

  return { url, publishableKey };
}

/**
 * Returns true only when both public Supabase environment variables are configured.
 */
export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
