import "react-native-url-polyfill/auto";

import { createClient, SupabaseClient } from "@supabase/supabase-js";
import Constants from "expo-constants";

type SupabaseExtra = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
};

type ExpoManifest = {
  extra?: SupabaseExtra;
} | null;

const manifest = Constants.manifest as ExpoManifest;
const extra =
  (Constants.expoConfig?.extra as SupabaseExtra | undefined) ??
  manifest?.extra ??
  {};

const supabaseUrl =
  extra.supabaseUrl ?? process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey =
  extra.supabaseAnonKey ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

let supabaseClient: SupabaseClient | undefined;

if (supabaseUrl && supabaseAnonKey) {
  supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
} else if (__DEV__) {
  console.warn(
    "[Supabase] Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. Configure them to enable backend sync."
  );
}

export const supabase = supabaseClient;
export const hasSupabaseConfig = Boolean(supabaseClient);

export function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    throw new Error(
      "Supabase is not configured. Ensure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set."
    );
  }
  return supabaseClient;
}
