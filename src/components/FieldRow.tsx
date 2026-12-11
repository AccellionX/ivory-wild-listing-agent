"use client";

import { CopyButton } from "./CopyButton";

export function FieldRow({
  label,
  value,
  multiline = false,
}: {
  label: string;
  value: string;
  multiline?: boolean;
}) {
  return (
    <div className="border-b border-forest/10 py-3 last:border-0">
      <div className="flex items-center justify-between gap-3 mb-1">
        <span className="text-xs uppercase tracking-[0.14em] text-forest/55">{label}</span>
        <CopyButton text={value} />
      </div>
      {multiline ? (
        <p className="text-sm text-ink/90 whitespace-pre-wrap leading-relaxed">{value}</p>
      ) : (
        <p className="text-sm text-ink">{value}</p>
      )}
    </div>
  );
}
