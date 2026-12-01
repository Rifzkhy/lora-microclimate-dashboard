"use client";

import { Cpu, Droplets, Gauge, Ruler, Thermometer } from "lucide-react";
import type { TelemetryRecord } from "@/lib/supabase";
import { formatMetric, formatWibDateTime } from "@/lib/telemetry";
import { SignalMeta } from "@/components/SignalMeta";

interface Node1SectionProps {
  latest: TelemetryRecord | null;
}

const MAX_DISTANCE_CM = 400;

export function Node1Section({ latest }: Node1SectionProps) {
  const distanceValue = latest?.distance ?? null;
  const distancePct =
    distanceValue !== null && !Number.isNaN(distanceValue)
      ? Math.min(100, Math.max(0, (distanceValue / MAX_DISTANCE_CM) * 100))
      : 0;

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-xl shadow-black/30 backdrop-blur-sm">
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-slate-100">
                Node 1 — Sensor Station
              </h2>
              <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300 border border-cyan-500/30">
                N1
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              ESP32-C3 • DHT22 + BMP280 + HC-SR04 • Update:{" "}
              <span className="font-mono text-slate-300">
                {formatWibDateTime(latest?.created_at)}
              </span>
            </p>
          </div>
        </div>

        <SignalMeta
          rssi={latest?.rssi}
          snr={latest?.snr}
          isRelay={Boolean(latest?.is_relay)}
          showRouteBadge
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {/* Suhu */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Suhu Udara
            </span>
            <Thermometer className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 font-mono">
            <span className="text-2xl font-bold tabular-nums text-slate-100">
              {formatMetric(latest?.temperature, 1)}
            </span>
            <span className="text-sm text-slate-400">°C</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">Sensor DHT22 / BMP280</p>
        </div>

        {/* Kelembaban */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Kelembaban
            </span>
            <Droplets className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 font-mono">
            <span className="text-2xl font-bold tabular-nums text-slate-100">
              {formatMetric(latest?.humidity, 1)}
            </span>
            <span className="text-sm text-slate-400">%</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">Relatif (DHT22)</p>
        </div>

        {/* Tekanan Barometrik */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Tekanan Udara
            </span>
            <Gauge className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 font-mono">
            <span className="text-2xl font-bold tabular-nums text-slate-100">
              {formatMetric(latest?.pressure, 1)}
            </span>
            <span className="text-sm text-slate-400">hPa</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">Barometrik (BMP280)</p>
        </div>

        {/* Jarak Ultrasonik HC-SR04 */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Jarak Ultrasonik
            </span>
            <Ruler className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 font-mono">
            <span className="text-2xl font-bold tabular-nums text-slate-100">
              {formatMetric(distanceValue, 1)}
            </span>
            <span className="text-sm text-slate-400">cm</span>
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${distancePct}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>0 cm</span>
              <span>{MAX_DISTANCE_CM} cm</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
