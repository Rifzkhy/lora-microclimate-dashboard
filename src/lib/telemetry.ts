import type { TelemetryRecord } from "@/lib/supabase";

export type RainCondition = {
  label: string;
  tone: "heavy" | "drizzle" | "dry" | "unknown";
  badgeClass: string;
  textClass: string;
};

export type SignalQuality = {
  label: string;
  textClass: string;
  dotClass: string;
  barCount: number;
};

const wibFullFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const wibTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function formatWibDateTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return `${wibFullFormatter.format(date).replace(/\./g, ":")} WIB`;
}

export function formatWibTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return wibTimeFormatter.format(date).replace(/\./g, ":");
}

export function formatMetric(
  value: number | null | undefined,
  decimals = 1,
  unit = ""
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "-";
  }
  const formatted = Number.isInteger(value) && decimals === 0
    ? value.toString()
    : value.toFixed(decimals);
  return unit ? `${formatted} ${unit}` : formatted;
}

export function getRainCondition(rain: number | null | undefined): RainCondition {
  if (rain === null || rain === undefined || Number.isNaN(rain)) {
    return {
      label: "Tidak Ada Data",
      tone: "unknown",
      badgeClass: "border-slate-700 bg-slate-800/70 text-slate-400",
      textClass: "text-slate-400",
    };
  }

  if (rain < 1500) {
    return {
      label: "Hujan Deras",
      tone: "heavy",
      badgeClass: "border-sky-500/40 bg-sky-500/15 text-sky-300",
      textClass: "text-sky-400",
    };
  }

  if (rain <= 3000) {
    return {
      label: "Gerimis / Basah",
      tone: "drizzle",
      badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
      textClass: "text-amber-400",
    };
  }

  return {
    label: "Kering",
    tone: "dry",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    textClass: "text-emerald-400",
  };
}

export function getSignalQuality(rssi: number | null | undefined): SignalQuality {
  if (rssi === null || rssi === undefined || Number.isNaN(rssi)) {
    return {
      label: "N/A",
      textClass: "text-slate-400",
      dotClass: "bg-slate-500",
      barCount: 0,
    };
  }

  if (rssi >= -75) {
    return {
      label: "Sangat Kuat",
      textClass: "text-emerald-400",
      dotClass: "bg-emerald-400",
      barCount: 4,
    };
  }

  if (rssi >= -95) {
    return {
      label: "Baik",
      textClass: "text-cyan-400",
      dotClass: "bg-cyan-400",
      barCount: 3,
    };
  }

  if (rssi >= -110) {
    return {
      label: "Lemah",
      textClass: "text-amber-400",
      dotClass: "bg-amber-400",
      barCount: 2,
    };
  }

  return {
    label: "Kritis",
    textClass: "text-rose-400",
    dotClass: "bg-rose-400",
    barCount: 1,
  };
}

const isOptionalFiniteNumber = (val: unknown): val is number | null =>
  val === null || (typeof val === "number" && Number.isFinite(val));

export function isValidTelemetryRecord(raw: unknown): raw is TelemetryRecord {
  if (!raw || typeof raw !== "object") return false;
  const r = raw as Record<string, unknown>;

  if (
    typeof r.id !== "number" ||
    !Number.isFinite(r.id) ||
    typeof r.created_at !== "string" ||
    !r.created_at ||
    typeof r.node_id !== "string" ||
    !r.node_id ||
    typeof r.is_relay !== "boolean"
  ) {
    return false;
  }

  if (
    !isOptionalFiniteNumber(r.temperature) ||
    !isOptionalFiniteNumber(r.humidity) ||
    !isOptionalFiniteNumber(r.pressure) ||
    !isOptionalFiniteNumber(r.distance) ||
    !isOptionalFiniteNumber(r.rain) ||
    !isOptionalFiniteNumber(r.rssi) ||
    !isOptionalFiniteNumber(r.snr)
  ) {
    return false;
  }

  if (r.rain !== null && (r.rain < 0 || r.rain > 4095)) {
    return false;
  }

  return true;
}

export function exportTelemetryToCsv(records: TelemetryRecord[]): void {
  const headers = [
    "id",
    "created_at_wib",
    "node_id",
    "route",
    "temperature_c",
    "humidity_pct",
    "pressure_hpa",
    "distance_cm",
    "rain_adc",
    "rain_status",
    "rssi_dbm",
    "snr_db",
  ];

  const escapeCell = (val: string | number | null | undefined) => {
    if (val === null || val === undefined) return "";
    let str = String(val);
    // Prevent CSV formula injection when opened in spreadsheet apps.
    if (typeof val === "string" && /^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((r) => [
    r.id,
    formatWibDateTime(r.created_at),
    r.node_id,
    r.is_relay ? "Relay R2" : "Direct",
    r.temperature,
    r.humidity,
    r.pressure,
    r.distance,
    r.rain,
    r.rain !== null ? getRainCondition(r.rain).label : "",
    r.rssi,
    r.snr,
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  link.href = url;
  link.setAttribute("download", `lora-telemetry-${stamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
