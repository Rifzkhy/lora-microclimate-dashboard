import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type NodeId = "N1" | "N2";

export interface TelemetryRecord {
  id: number;
  created_at: string;
  node_id: NodeId | (string & {});
  is_relay: boolean;
  temperature: number | null;
  humidity: number | null;
  pressure: number | null;
  distance: number | null;
  rain: number | null;
  rssi: number | null;
  snr: number | null;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-anon-key",
  {
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);
