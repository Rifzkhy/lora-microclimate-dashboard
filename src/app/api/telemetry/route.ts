import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { NodeId } from "@/lib/supabase";

interface IngestPayload {
  node_id: NodeId;
  is_relay: boolean;
  temperature: number | null;
  humidity: number | null;
  pressure: number | null;
  distance: number | null;
  rain: number | null;
  rssi: number | null;
  snr: number | null;
}

function isTokenValid(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function parseOptionalNumber(
  value: unknown,
  field: string,
  opts?: { integer?: boolean; min?: number; max?: number }
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (value === undefined || value === null) {
    return { ok: true, value: null };
  }
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { ok: false, error: `Field '${field}' must be a finite number or null.` };
  }
  if (opts?.integer && !Number.isInteger(value)) {
    return { ok: false, error: `Field '${field}' must be an integer.` };
  }
  if (opts?.min !== undefined && value < opts.min) {
    return { ok: false, error: `Field '${field}' must be >= ${opts.min}.` };
  }
  if (opts?.max !== undefined && value > opts.max) {
    return { ok: false, error: `Field '${field}' must be <= ${opts.max}.` };
  }
  return { ok: true, value };
}

function validatePayload(
  raw: unknown
): { ok: true; data: IngestPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const body = raw as Record<string, unknown>;

  if (body.node_id !== "N1" && body.node_id !== "N2") {
    return { ok: false, error: "Field 'node_id' must be 'N1' or 'N2'." };
  }

  const isRelay = body.is_relay ?? false;
  if (typeof isRelay !== "boolean") {
    return { ok: false, error: "Field 'is_relay' must be a boolean." };
  }

  const temperature = parseOptionalNumber(body.temperature, "temperature");
  if (!temperature.ok) return temperature;

  const humidity = parseOptionalNumber(body.humidity, "humidity");
  if (!humidity.ok) return humidity;

  const pressure = parseOptionalNumber(body.pressure, "pressure");
  if (!pressure.ok) return pressure;

  const distance = parseOptionalNumber(body.distance, "distance");
  if (!distance.ok) return distance;

  const rain = parseOptionalNumber(body.rain, "rain", {
    integer: true,
    min: 0,
    max: 4095,
  });
  if (!rain.ok) return rain;

  const rssi = parseOptionalNumber(body.rssi, "rssi", { integer: true });
  if (!rssi.ok) return rssi;

  const snr = parseOptionalNumber(body.snr, "snr");
  if (!snr.ok) return snr;

  return {
    ok: true,
    data: {
      node_id: body.node_id,
      is_relay: isRelay,
      temperature: temperature.value,
      humidity: humidity.value,
      pressure: pressure.value,
      distance: distance.value,
      rain: rain.value,
      rssi: rssi.value,
      snr: snr.value,
    },
  };
}

/**
 * Ingest endpoint for ESP32-S3 LoRa Gateway.
 * Authenticates via `x-device-token` and writes to Supabase using service role.
 */
export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const deviceToken = process.env.TELEMETRY_DEVICE_TOKEN;

  if (!supabaseUrl || !serviceRoleKey || !deviceToken) {
    return Response.json(
      { error: "Server telemetry ingest is not configured." },
      { status: 500 }
    );
  }

  const providedToken = request.headers.get("x-device-token");
  if (!isTokenValid(providedToken, deviceToken)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const validated = validatePayload(rawBody);
  if (!validated.ok) {
    return Response.json({ error: validated.error }, { status: 400 });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await supabaseAdmin
    .from("telemetry")
    .insert(validated.data)
    .select("id")
    .single();

  if (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("Supabase telemetry insert error:", error);
    }
    return Response.json(
      { error: "Failed to persist telemetry record." },
      { status: 500 }
    );
  }

  return Response.json({ ok: true, id: data.id }, { status: 201 });
}
