"use client";

import { Terminal } from "lucide-react";
import type { TelemetryRecord } from "@/lib/supabase";
import {
  formatMetric,
  formatWibDateTime,
  getRainCondition,
  getSignalQuality,
} from "@/lib/telemetry";

interface PacketLogTableProps {
  records: TelemetryRecord[];
}

function PayloadSummary({ row }: { row: TelemetryRecord }) {
  const temp = formatMetric(row.temperature, 1, "°C");
  const hum = formatMetric(row.humidity, 1, "%");
  const press = formatMetric(row.pressure, 1, "hPa");
  const dist = formatMetric(row.distance, 1, "cm");
  const rainVal =
    row.rain !== null && row.rain !== undefined
      ? `${row.rain} (${getRainCondition(row.rain).label})`
      : "-";

  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-slate-300">
      <span>
        <span className="text-slate-500">T:</span> {temp}
      </span>
      <span>
        <span className="text-slate-500">H:</span> {hum}
      </span>
      <span>
        <span className="text-slate-500">P:</span> {press}
      </span>
      <span>
        <span className="text-slate-500">D:</span> {dist}
      </span>
      <span>
        <span className="text-slate-500">Rain:</span> {rainVal}
      </span>
    </div>
  );
}

export function PacketLogTable({ records }: PacketLogTableProps) {
  const latestTwenty = records.slice(0, 20);

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-xl shadow-black/30 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/70 text-slate-300">
            <Terminal className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-100">
              Log Paket Masuk (20 Terakhir)
            </h2>
            <p className="text-xs text-slate-400">
              Stream paket JSON dari Gateway ESP32-S3 ke Supabase
            </p>
          </div>
        </div>

        <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono text-xs text-slate-400">
          {latestTwenty.length} / 20 baris
        </span>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/50">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800/80 bg-slate-900/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3">Waktu (WIB)</th>
              <th className="px-4 py-3">Node</th>
              <th className="px-4 py-3">Jalur</th>
              <th className="px-4 py-3">Ringkasan Payload Sensor</th>
              <th className="px-4 py-3 text-right">RSSI</th>
              <th className="px-4 py-3 text-right">SNR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {latestTwenty.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-sm text-slate-500"
                >
                  Belum ada paket telemetri yang tercatat.
                </td>
              </tr>
            ) : (
              latestTwenty.map((row) => {
                const sig = getSignalQuality(row.rssi);
                const isN1 = row.node_id === "N1";

                return (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-slate-900/60"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-300 tabular-nums">
                      {formatWibDateTime(row.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                          isN1
                            ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                            : "border-amber-500/30 bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {row.node_id}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                          row.is_relay
                            ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                            : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {row.is_relay ? "Relay R2" : "Direct"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <PayloadSummary row={row} />
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums ${sig.textClass}`}
                    >
                      {formatMetric(row.rssi, 0, "dBm")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-300">
                      {formatMetric(row.snr, 1, "dB")}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
