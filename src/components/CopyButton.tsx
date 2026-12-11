"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1400);
    } catch {
      setDone(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className="text-xs uppercase tracking-wide text-forest/70 hover:text-forest border border-forest/20 px-2 py-1 rounded-sm transition"
    >
      {done ? "Copied" : label}
    </button>
  );
}
