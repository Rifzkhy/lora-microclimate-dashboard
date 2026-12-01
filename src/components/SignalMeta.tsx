"use client";

import { Radio, Repeat, Signal } from "lucide-react";
import { formatMetric, getSignalQuality } from "@/lib/telemetry";

interface SignalMetaProps {
  rssi: number | null | undefined;
  snr: number | null | undefined;
  isRelay?: boolean;
  showRouteBadge?: boolean;
}

export function SignalMeta({
  rssi,
  snr,
  isRelay = false,
  showRouteBadge = false,
}: SignalMetaProps) {
  const signal = getSignalQuality(rssi);

  return (
    <div className="flex flex-wrap items-center gap-2.5 text-xs">
      {showRouteBadge && (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono font-medium tracking-wide ${
            isRelay
              ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
              : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
          }`}
        >
          {isRelay ? (
            <Repeat className="h-3.5 w-3.5" />
          ) : (
            <Radio className="h-3.5 w-3.5" />
          )}
          {isRelay ? "RELAY VIA R2" : "DIRECT"}
        </span>
      )}

      <div className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono">
        <Signal className={`h-3.5 w-3.5 ${signal.textClass}`} />
        <span className="text-slate-400">RSSI:</span>
        <span className={`font-semibold tabular-nums ${signal.textClass}`}>
          {formatMetric(rssi, 0, "dBm")}
        </span>
        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400">
          <span className={`h-1.5 w-1.5 rounded-full ${signal.dotClass}`} />
          {signal.label}
        </span>
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono">
        <span className="text-slate-400">SNR:</span>
        <span className="font-semibold tabular-nums text-slate-200">
          {formatMetric(snr, 1, "dB")}
        </span>
      </div>
    </div>
  );
}
