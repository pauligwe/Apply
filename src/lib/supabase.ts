import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL ?? "";
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

export const supabase: SupabaseClient = createClient(url, anonKey);

export function hasSupabaseConfig(): boolean {
  return Boolean(url && anonKey);
}
