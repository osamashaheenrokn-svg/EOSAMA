import { createBrowserClient } from "@supabase/ssr";
import { trackedFetch } from "../saveStatus";

// Every write made through this client is tracked by the autosave layer (status indicator,
// automatic retries, unsaved-changes warning) — see lib/saveStatus.js.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { fetch: trackedFetch } }
  );
}
