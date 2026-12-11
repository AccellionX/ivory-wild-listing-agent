"use client";

import type { Analysis } from "@/lib/types";

export function AnalysisCard({ analysis }: { analysis: Analysis }) {
  const palette = Array.isArray(analysis.color_palette)
    ? analysis.color_palette.join(", ")
    : String(analysis.color_palette);

  return (
    <section className="bg-ivory-deep/40 border border-forest/10 p-5">
      <h3 className="font-serif text-2xl text-forest mb-4">Analysis</h3>
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-[0.14em] text-forest/55 mb-1">Flowers</dt>
          <dd className="space-y-2">
            {analysis.flowers.map((f) => (
              <div
                key={`${f.type}-${f.estimated_stem_count}`}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/5 pb-2"
              >
                <span className="text-ink">
                  {f.type} · ~{f.estimated_stem_count} stems
                </span>
                <ConfidenceBadge confidence={f.confidence} />
              </div>
            ))}
          </dd>
        </div>
        <Row label="Color palette" value={palette} />
        <Row label="Size" value={analysis.size} />
        <Row label="Style" value={analysis.style} />
        <Row label="Vessel / wrap" value={analysis.vessel_or_wrap} />
      </dl>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.14em] text-forest/55 mb-1">{label}</dt>
      <dd className="text-ink capitalize">{value}</dd>
    </div>
  );
}

function ConfidenceBadge({ confidence }: { confidence: string }) {
  if (confidence === "low") {
    return (
      <span className="text-xs bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5">
        Confirm with florist
      </span>
    );
  }
  const tone =
    confidence === "high"
      ? "bg-forest/10 text-forest border-forest/20"
      : "bg-blush/30 text-forest border-blush/50";
  return (
    <span className={`text-xs border px-2 py-0.5 capitalize ${tone}`}>{confidence}</span>
  );
}
