"use client";

import { CloudRain, Gauge, RadioTower, Thermometer } from "lucide-react";
import type { TelemetryRecord } from "@/lib/supabase";
import {
  formatMetric,
  formatWibDateTime,
  getRainCondition,
} from "@/lib/telemetry";
import { SignalMeta } from "@/components/SignalMeta";

interface Node2SectionProps {
  latest: TelemetryRecord | null;
}

export function Node2Section({ latest }: Node2SectionProps) {
  const rainInfo = getRainCondition(latest?.rain);
  const rainValue = latest?.rain ?? null;
  const rainPct =
    rainValue !== null && !Number.isNaN(rainValue)
      ? Math.min(100, Math.max(0, (rainValue / 4095) * 100))
      : 0;

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-xl shadow-black/30 backdrop-blur-sm">
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
            <RadioTower className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-slate-100">
                Node 2 — Weather & Relay Node
              </h2>
              <span className="rounded border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-300">
                N2 / R2
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              ESP32 • Rain ADC 12-bit + BMP180 • Store-and-Forward Relay • Update:{" "}
              <span className="font-mono text-slate-300">
                {formatWibDateTime(latest?.created_at)}
              </span>
            </p>
          </div>
        </div>

        <SignalMeta rssi={latest?.rssi} snr={latest?.snr} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {/* Status Curah Hujan */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Status Curah Hujan
            </span>
            <CloudRain className={`h-4 w-4 ${rainInfo.textClass}`} />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-sm font-semibold ${rainInfo.badgeClass}`}
            >
              {rainInfo.label}
            </span>
            <span className="font-mono text-sm font-semibold tabular-nums text-slate-200">
              ADC: {formatMetric(rainValue, 0)}
              <span className="text-xs font-normal text-slate-500"> / 4095</span>
            </span>
          </div>

          <div className="mt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 via-amber-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${rainPct}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>0 (Deras)</span>
              <span>1500–3000 (Gerimis)</span>
              <span>4095 (Kering)</span>
            </div>
          </div>
        </div>

        {/* Suhu BMP180 */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Suhu Udara
            </span>
            <Thermometer className="h-4 w-4 text-orange-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 font-mono">
            <span className="text-2xl font-bold tabular-nums text-slate-100">
              {formatMetric(latest?.temperature, 1)}
            </span>
            <span className="text-sm text-slate-400">°C</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">Sensor BMP180</p>
        </div>

        {/* Tekanan Barometrik BMP180 */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Tekanan Barometrik
            </span>
            <Gauge className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 font-mono">
            <span className="text-2xl font-bold tabular-nums text-slate-100">
              {formatMetric(latest?.pressure, 1)}
            </span>
            <span className="text-sm text-slate-400">hPa</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">Sensor BMP180</p>
        </div>
      </div>
    </section>
  );
}
