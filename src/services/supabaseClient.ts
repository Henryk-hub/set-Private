import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type RuntimeEnv = { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string };

function runtimeEnv(): RuntimeEnv {
  return ((import.meta as ImportMeta & { env?: RuntimeEnv }).env ?? {});
}

export function getSupabaseConfig(): { url: string; anonKey: string } | null {
  const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = runtimeEnv();
  const url = VITE_SUPABASE_URL?.trim();
  const anonKey = VITE_SUPABASE_ANON_KEY?.trim();
  return url && anonKey ? { url, anonKey } : null;
}

export const isMockMode = (): boolean => getSupabaseConfig() === null;

let client: SupabaseClient<any> | null = null;

export function getSupabaseClient(): SupabaseClient<any> {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Supabase is not configured.");
  client ??= createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}

