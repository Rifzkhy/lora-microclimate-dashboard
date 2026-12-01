"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Download,
  Radio,
  RefreshCw,
} from "lucide-react";
import {
  isSupabaseConfigured,
  supabase,
  type TelemetryRecord,
} from "@/lib/supabase";
import {
  exportTelemetryToCsv,
  formatWibDateTime,
  isValidTelemetryRecord,
} from "@/lib/telemetry";
import { Node1Section } from "@/components/Node1Section";
import { Node2Section } from "@/components/Node2Section";
import { TelemetryCharts } from "@/components/TelemetryCharts";
import { PacketLogTable } from "@/components/PacketLogTable";

type ConnectionStatus = "connecting" | "live" | "error" | "closed";
type RangeLimit = 20 | 40 | 60;

const MAX_RECORDS = 60;

async function fetchTelemetryRecords() {
  return supabase
    .from("telemetry")
    .select(
      "id, created_at, node_id, is_relay, temperature, humidity, pressure, distance, rain, rssi, snr"
    )
    .order("created_at", { ascending: false })
    .limit(MAX_RECORDS);
}

export function TelemetryDashboard() {
  const [records, setRecords] = useState<TelemetryRecord[]>([]);
  const [rangeLimit, setRangeLimit] = useState<RangeLimit>(60);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    isSupabaseConfigured ? "connecting" : "error"
  );
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    isSupabaseConfigured
      ? null
      : "Konfigurasi Supabase belum ditemukan. Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY terpasang di .env.local."
  );

  const loadTelemetry = useCallback(async () => {
    const { data, error } = await fetchTelemetryRecords();

    if (error) {
      if (process.env.NODE_ENV === "development") {
        console.error("Supabase telemetry fetch error:", error);
      }
      setErrorMessage("Gagal mengambil data telemetri dari server.");
      setIsLoading(false);
      return;
    }

    setErrorMessage(null);
    setRecords((data as TelemetryRecord[]) ?? []);
    setIsLoading(false);
  }, []);

  const handleRefresh = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setIsLoading(true);
    await loadTelemetry();
  }, [loadTelemetry]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let cancelled = false;
    void (async () => {
      const { data, error } = await fetchTelemetryRecords();

      if (cancelled) return;
      if (error) {
        if (process.env.NODE_ENV === "development") {
          console.error("Supabase telemetry fetch error:", error);
        }
        setErrorMessage("Gagal mengambil data telemetri dari server.");
        setIsLoading(false);
        return;
      }

      setErrorMessage(null);
      setRecords((data as TelemetryRecord[]) ?? []);
      setIsLoading(false);
    })();

    const channel = supabase
      .channel("telemetry-realtime-gateway")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "telemetry",
        },
        (payload) => {
          if (!isValidTelemetryRecord(payload.new)) {
            return;
          }
          const incoming = payload.new;
          setRecords((prev) => {
            if (prev.some((item) => item.id === incoming.id)) {
              return prev;
            }
            return [incoming, ...prev].slice(0, MAX_RECORDS);
          });
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setConnectionStatus("live");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnectionStatus("error");
        } else if (status === "CLOSED") {
          setConnectionStatus("closed");
        } else {
          setConnectionStatus("connecting");
        }
      });

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  const visibleRecords = useMemo(
    () => records.slice(0, rangeLimit),
    [records, rangeLimit]
  );

  const latestN1 = useMemo(
    () => records.find((row) => row.node_id === "N1") ?? null,
    [records]
  );

  const latestN2 = useMemo(
    () => records.find((row) => row.node_id === "N2") ?? null,
    [records]
  );

  const lastUpdatedAt = records[0]?.created_at ?? null;

  const statusBadge = useMemo(() => {
    switch (connectionStatus) {
      case "live":
        return {
          label: "LIVE",
          wrapper:
            "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
          dot: "bg-emerald-400 motion-safe:animate-pulse",
        };
      case "connecting":
        return {
          label: "CONNECTING",
          wrapper: "border-amber-500/40 bg-amber-500/15 text-amber-300",
          dot: "bg-amber-400 motion-safe:animate-pulse",
        };
      case "error":
        return {
          label: "ERROR",
          wrapper: "border-rose-500/40 bg-rose-500/15 text-rose-300",
          dot: "bg-rose-400",
        };
      default:
        return {
          label: "OFFLINE",
          wrapper: "border-slate-700 bg-slate-800 text-slate-300",
          dot: "bg-slate-400",
        };
    }
  }, [connectionStatus]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header NOC */}
      <header className="rounded-2xl border border-slate-800/90 bg-slate-900/90 p-5 shadow-xl shadow-black/30">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Radio className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
                  LoRa 433MHz Telemetry Gateway
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tracking-wider ${statusBadge.wrapper}`}
                >
                  <span className={`h-2 w-2 rounded-full ${statusBadge.dot}`} />
                  {statusBadge.label}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                <span>ESP32-S3 + Ra-02 433MHz + OLED 0.96&quot;</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Terakhir update: {formatWibDateTime(lastUpdatedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Filter Rentang Tampilan */}
            <div
              role="group"
              aria-label="Rentang jumlah sampel"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/80 p-1 text-xs"
            >
              <span className="px-2 text-slate-400">Rentang:</span>
              {([20, 40, 60] as const).map((limit) => (
                <button
                  key={limit}
                  type="button"
                  aria-pressed={rangeLimit === limit}
                  onClick={() => setRangeLimit(limit)}
                  className={`min-h-9 rounded-lg px-3 py-1.5 font-mono font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                    rangeLimit === limit
                      ? "bg-slate-800 text-emerald-300"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {limit}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? "motion-safe:animate-spin" : ""}`}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => exportTelemetryToCsv(visibleRecords)}
              disabled={visibleRecords.length === 0}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-col gap-6">
        {errorMessage && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold">Koneksi / Query Bermasalah</p>
              <p className="mt-0.5 text-xs text-rose-200/80">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Section 1 & 2: Node Cards */}
        <Node1Section latest={latestN1} />
        <Node2Section latest={latestN2} />

        {/* Section 3: Real-time Trend Charts */}
        <TelemetryCharts records={visibleRecords} />

        {/* Section 4: Packet Log Table */}
        <PacketLogTable records={visibleRecords} />
      </main>
    </div>
  );
}
