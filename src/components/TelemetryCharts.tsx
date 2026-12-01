"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity } from "lucide-react";
import type { TelemetryRecord } from "@/lib/supabase";
import { formatWibTime } from "@/lib/telemetry";

interface TelemetryChartsProps {
  records: TelemetryRecord[];
}

type ChartTab = "all" | "climate" | "distance_rain";

interface ChartPoint {
  id: number;
  time: string;
  n1Temp: number | null;
  n2Temp: number | null;
  n1Hum: number | null;
  n1Distance: number | null;
  n2Rain: number | null;
}

const emptySubscribe = () => () => {};

export function TelemetryCharts({ records }: TelemetryChartsProps) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [activeTab, setActiveTab] = useState<ChartTab>("all");

  const chartData = useMemo<ChartPoint[]>(() => {
    const chronological = [...records].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    return chronological.map((row) => ({
      id: row.id,
      time: formatWibTime(row.created_at),
      n1Temp: row.node_id === "N1" ? row.temperature : null,
      n2Temp: row.node_id === "N2" ? row.temperature : null,
      n1Hum: row.node_id === "N1" ? row.humidity : null,
      n1Distance: row.node_id === "N1" ? row.distance : null,
      n2Rain: row.node_id === "N2" ? row.rain : null,
    }));
  }, [records]);

  const showClimate = activeTab === "all" || activeTab === "climate";
  const showDistanceRain = activeTab === "all" || activeTab === "distance_rain";

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/90 p-5 shadow-xl shadow-black/30">
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-100">
              Grafik Tren Telemetri Real-time
            </h2>
            <p className="text-xs text-slate-400">
              Menampilkan {chartData.length} sampel terbaru (WIB)
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter grafik telemetri"
          className="inline-flex gap-1 rounded-xl border border-slate-800 bg-slate-950/80 p-1 text-xs"
        >
          {(
            [
              { id: "all", label: "Semua Grafik" },
              { id: "climate", label: "Suhu & Kelembaban" },
              { id: "distance_rain", label: "Jarak & Hujan" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-9 rounded-lg px-3 py-1.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                activeTab === tab.id
                  ? "bg-slate-800 text-emerald-300 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {!isMounted ? (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-[300px] animate-pulse rounded-xl border border-slate-800 bg-slate-950/50" />
          <div className="h-[300px] animate-pulse rounded-xl border border-slate-800 bg-slate-950/50" />
        </div>
      ) : chartData.length === 0 ? (
        <div className="mt-4 flex h-[260px] items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 text-sm text-slate-500">
          Menunggu data telemetri masuk untuk ditampilkan pada grafik...
        </div>
      ) : (
        <div
          className={`mt-4 grid grid-cols-1 gap-4 ${
            activeTab === "all" ? "lg:grid-cols-2" : "lg:grid-cols-1"
          }`}
        >
          {showClimate && (
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Tren Suhu (N1 vs N2) &amp; Kelembaban (N1)
                </h3>
                <span className="font-mono text-[11px] text-slate-500">
                  °C / %
                </span>
              </div>
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="#1e293b"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="time"
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      minTickGap={24}
                    />
                    <YAxis
                      yAxisId="temp"
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      domain={["auto", "auto"]}
                    />
                    <YAxis
                      yAxisId="hum"
                      orientation="right"
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      domain={[0, 100]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "0.75rem",
                        fontSize: "12px",
                        color: "#e2e8f0",
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                    />
                    <Line
                      yAxisId="temp"
                      type="monotone"
                      dataKey="n1Temp"
                      name="Suhu N1 (°C)"
                      stroke="#22d3ee"
                      strokeWidth={2}
                      dot={false}
                      connectNulls
                      isAnimationActive={false}
                    />
                    <Line
                      yAxisId="temp"
                      type="monotone"
                      dataKey="n2Temp"
                      name="Suhu N2 (°C)"
                      stroke="#fb923c"
                      strokeWidth={2}
                      dot={false}
                      connectNulls
                      isAnimationActive={false}
                    />
                    <Line
                      yAxisId="hum"
                      type="monotone"
                      dataKey="n1Hum"
                      name="Kelembaban N1 (%)"
                      stroke="#38bdf8"
                      strokeWidth={1.75}
                      strokeDasharray="4 4"
                      dot={false}
                      connectNulls
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {showDistanceRain && (
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Jarak Ultrasonik (N1) &amp; Sensor Hujan ADC (N2)
                </h3>
                <span className="font-mono text-[11px] text-slate-500">
                  cm / ADC 0-4095
                </span>
              </div>
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="#1e293b"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="time"
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      minTickGap={24}
                    />
                    <YAxis
                      yAxisId="dist"
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      domain={[0, "auto"]}
                    />
                    <YAxis
                      yAxisId="rain"
                      orientation="right"
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      domain={[0, 4095]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "0.75rem",
                        fontSize: "12px",
                        color: "#e2e8f0",
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                    />
                    <Line
                      yAxisId="dist"
                      type="monotone"
                      dataKey="n1Distance"
                      name="Jarak N1 (cm)"
                      stroke="#34d399"
                      strokeWidth={2}
                      dot={false}
                      connectNulls
                      isAnimationActive={false}
                    />
                    <Line
                      yAxisId="rain"
                      type="monotone"
                      dataKey="n2Rain"
                      name="Hujan N2 (ADC)"
                      stroke="#facc15"
                      strokeWidth={2}
                      dot={false}
                      connectNulls
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
