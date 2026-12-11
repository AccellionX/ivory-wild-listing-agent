"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CatalogProduct, GenerateResult } from "@/lib/types";
import { downloadCsv } from "@/lib/csv";
import { ResultPanel } from "./ResultPanel";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; products: CatalogProduct[] }
  | { status: "error"; message: string; products: CatalogProduct[] };

export function ListingAgent() {
  const [catalog, setCatalog] = useState<LoadState>({ status: "loading" });
  const [selectedHandles, setSelectedHandles] = useState<string[]>([]);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<GenerateResult[]>([]);
  const [batchMode, setBatchMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/products");
        const data = await res.json();
        if (cancelled) return;
        if (!data.ok) {
          setCatalog({
            status: "error",
            message: data.error || "Catalog unavailable. Upload a photo to continue.",
            products: [],
          });
          return;
        }
        setCatalog({ status: "ready", products: data.products });
      } catch {
        if (!cancelled) {
          setCatalog({
            status: "error",
            message: "Could not load products. Upload a photo to continue.",
            products: [],
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const products = useMemo(
    () => (catalog.status === "loading" ? [] : catalog.products),
    [catalog]
  );
  const bouquetProducts = useMemo(() => {
    const excludeTypes = new Set(["candle", "chocolates", "gift set", "holiday plant"]);
    const excludeTitle = /candle|chocolate|bonbon|gift set|soy/i;
    const priority = [
      "Sweet Romance | Luxury Pink Roses",
      "Golden Hour Marigold Bouquet",
      "Wild Blush Bouquet",
      "Radiance Bouquet",
    ];
    const floral = products.filter((p) => {
      if (!p.image) return false;
      const type = (p.product_type || "").toLowerCase().trim();
      if (excludeTypes.has(type)) return false;
      if (excludeTitle.test(p.title)) return false;
      return true;
    });
    return [...floral].sort((a, b) => {
      const ai = priority.indexOf(a.title);
      const bi = priority.indexOf(b.title);
      const ap = ai === -1 ? priority.length : ai;
      const bp = bi === -1 ? priority.length : bi;
      if (ap !== bp) return ap - bp;
      return a.title.localeCompare(b.title);
    });
  }, [products]);

  const primarySelected = selectedHandles[0]
    ? products.find((p) => p.handle === selectedHandles[0])
    : null;

  function toggleSelect(handle: string) {
    setUploadFile(null);
    setUploadPreview(null);
    setSelectedHandles((prev) => {
      if (batchMode) {
        if (prev.includes(handle)) return prev.filter((h) => h !== handle);
        if (prev.length >= 3) return [...prev.slice(1), handle];
        return [...prev, handle];
      }
      return prev[0] === handle ? [] : [handle];
    });
  }

  function onFile(file: File | null) {
    if (!file) return;
    setSelectedHandles([]);
    setUploadFile(file);
    const url = URL.createObjectURL(file);
    setUploadPreview(url);
  }

  const generateOne = useCallback(
    async (opts: {
      imageUrl?: string;
      file?: File | null;
      sourceHandle?: string;
    }): Promise<GenerateResult> => {
      const form = new FormData();
      if (opts.sourceHandle) form.set("sourceHandle", opts.sourceHandle);
      if (opts.imageUrl) form.set("imageUrl", opts.imageUrl);
      if (opts.file) form.set("image", opts.file);

      const res = await fetch("/api/generate", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(
          "Generation is temporarily unavailable. Please try again in a moment."
        );
      }
      return data.result as GenerateResult;
    },
    []
  );

  async function runGenerate() {
    setError(null);
    setBusy(true);
    try {
      if (batchMode && selectedHandles.length > 0) {
        const handles = selectedHandles.slice(0, 3);
        const batch: GenerateResult[] = [];
        for (const handle of handles) {
          const product = products.find((p) => p.handle === handle);
          if (!product?.image) continue;
          const result = await generateOne({
            imageUrl: product.image,
            sourceHandle: handle,
          });
          batch.push(result);
        }
        if (batch.length === 0) throw new Error("Select up to 3 catalog photos with images.");
        setResults(batch);
      } else if (uploadFile) {
        const result = await generateOne({ file: uploadFile });
        setResults([result]);
      } else if (primarySelected?.image) {
        const result = await generateOne({
          imageUrl: primarySelected.image,
          sourceHandle: primarySelected.handle,
        });
        setResults([result]);
      } else {
        throw new Error("Select a catalog photo or upload a new bouquet photo.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function regenerateFirst() {
    if (!results[0]) return;
    setError(null);
    setBusy(true);
    try {
      const current = results[0];
      const result = uploadFile
        ? await generateOne({ file: uploadFile })
        : await generateOne({
            imageUrl: current.imageSrc.startsWith("http") ? current.imageSrc : undefined,
            sourceHandle: current.sourceProduct?.handle,
          });
      setResults([result, ...results.slice(1)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Regenerate failed");
    } finally {
      setBusy(false);
    }
  }

  const canGenerate =
    !!uploadFile || selectedHandles.length > 0;

  return (
    <div className="grid lg:grid-cols-2 gap-10 lg:gap-14">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif text-3xl text-forest">Source photo</h2>
            <p className="text-sm text-ink/65 mt-1">
              Pick from your catalog or upload a new bouquet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setBatchMode((v) => !v);
              setSelectedHandles((prev) => prev.slice(0, 1));
            }}
            className={`text-xs uppercase tracking-wide px-3 py-1.5 border transition ${
              batchMode
                ? "bg-forest text-ivory border-forest"
                : "border-forest/25 text-forest hover:bg-forest/5"
            }`}
          >
            Batch mode {batchMode ? "on" : "off"}
          </button>
        </div>

        {catalog.status === "error" && (
          <p className="mb-4 text-sm text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2">
            {catalog.message}
          </p>
        )}

        {catalog.status === "loading" ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square skeleton rounded-sm" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-6 max-h-[420px] overflow-y-auto pr-1">
            {bouquetProducts.map((p) => {
              const selected = selectedHandles.includes(p.handle);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleSelect(p.handle)}
                  className={`group relative aspect-square overflow-hidden border transition ${
                    selected
                      ? "border-blush ring-2 ring-blush/60"
                      : "border-forest/10 hover:border-forest/30"
                  }`}
                  title={p.title}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.image || ""}
                    alt={p.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-forest/75 text-ivory text-[10px] leading-tight px-1.5 py-1 opacity-0 group-hover:opacity-100 transition">
                    {p.title}
                  </span>
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 bg-blush text-forest text-[10px] flex items-center justify-center font-medium">
                      {batchMode ? selectedHandles.indexOf(p.handle) + 1 : "✓"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <label
          className={`block border border-dashed p-8 text-center cursor-pointer transition ${
            uploadPreview
              ? "border-blush bg-blush/10"
              : "border-forest/25 hover:border-forest/50 hover:bg-forest/[0.03]"
          }`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) onFile(file);
          }}
        >
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0] || null)}
          />
          {uploadPreview ? (
            <div className="space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={uploadPreview}
                alt="Upload preview"
                className="mx-auto max-h-40 object-contain"
              />
              <p className="text-sm text-forest">New bouquet photo ready</p>
            </div>
          ) : (
            <div>
              <p className="font-serif text-xl text-forest mb-1">Upload new bouquet photo</p>
              <p className="text-sm text-ink/60">Drop an image here or click to browse</p>
            </div>
          )}
        </label>

        {batchMode && (
          <p className="mt-3 text-xs text-forest/60">
            Batch mode: select up to 3 catalog photos, then generate.
            {selectedHandles.length > 0 ? ` Selected ${selectedHandles.length}/3.` : ""}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!canGenerate || busy}
            onClick={runGenerate}
            className="bg-forest text-ivory px-5 py-2.5 text-sm tracking-wide uppercase disabled:opacity-40 hover:bg-forest-deep transition"
          >
            {busy ? "Generating…" : batchMode ? "Generate batch" : "Generate listing"}
          </button>
          {results.length > 0 && (
            <button
              type="button"
              onClick={() => downloadCsv("ivory-wild-listings.csv", results)}
              className="border border-forest/25 text-forest px-5 py-2.5 text-sm tracking-wide uppercase hover:bg-forest/5"
            >
              Download Shopify CSV
            </button>
          )}
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-800 bg-red-50 border border-red-200 px-3 py-2">
            {error}
          </p>
        )}
      </section>

      <section>
        <div className="mb-5">
          <h2 className="font-serif text-3xl text-forest">Listing output</h2>
          <p className="text-sm text-ink/65 mt-1">
            Review flags, copy fields into Shopify, or download CSV.
          </p>
        </div>

        {busy && results.length === 0 && <SkeletonResult />}

        {!busy && results.length === 0 && (
          <div className="border border-forest/10 bg-ivory-deep/30 p-10 text-center">
            <p className="font-serif text-2xl text-forest/70 mb-2">Waiting for a photo</p>
            <p className="text-sm text-ink/55">
              Select a catalog image or upload a bouquet, then generate.
            </p>
          </div>
        )}

        <div className="space-y-12">
          {results.map((result, idx) => (
            <div key={`${result.listing.handle}-${idx}`}>
              {results.length > 1 && (
                <p className="text-xs uppercase tracking-[0.14em] text-forest/50 mb-3">
                  Result {idx + 1} of {results.length}
                </p>
              )}
              <ResultPanel
                result={result}
                busy={busy}
                onRegenerate={idx === 0 ? regenerateFirst : undefined}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function SkeletonResult() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-8 w-40 skeleton" />
      <div className="aspect-[4/5] max-h-[320px] skeleton" />
      <div className="h-24 skeleton" />
      <div className="h-40 skeleton" />
      <div className="h-32 skeleton" />
    </div>
  );
}
