import fs from "fs";
import path from "path";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = {
  title: "Guide · Ivory Wild Listing Agent",
};

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-medium text-forest">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="text-[0.85em] bg-ivory-deep px-1 py-0.5 text-forest">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default function GuidePage() {
  const md = fs.readFileSync(path.join(process.cwd(), "GUIDE.md"), "utf8");
  const lines = md.split("\n");

  const blocks: ReactNode[] = [];
  let orderedItems: string[] = [];
  let bulletItems: string[] = [];
  let tableRows: string[][] = [];
  let inTable = false;

  const flushOrdered = () => {
    if (orderedItems.length === 0) return;
    blocks.push(
      <ol key={`ol-${blocks.length}`} className="list-decimal pl-5 space-y-2 mb-5 text-ink/85">
        {orderedItems.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </ol>
    );
    orderedItems = [];
  };

  const flushBullets = () => {
    if (bulletItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="list-disc pl-5 space-y-2 mb-5 text-ink/85">
        {bulletItems.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </ul>
    );
    bulletItems = [];
  };

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const [header, ...rows] = tableRows.filter((r) => !r.every((c) => /^[-:\s]+$/.test(c)));
    blocks.push(
      <div key={`table-${blocks.length}`} className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-forest/10">
          <thead className="bg-ivory-deep/80">
            <tr>
              {header?.map((cell, i) => (
                <th key={i} className="text-left p-3 font-medium text-forest border-b border-forest/10">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} className="border-b border-forest/5">
                {row.map((cell, ci) => (
                  <td key={ci} className="p-3 text-ink/80 align-top">
                    {renderInline(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    tableRows = [];
    inTable = false;
  };

  for (const line of lines) {
    if (line.startsWith("|")) {
      flushOrdered();
      flushBullets();
      inTable = true;
      tableRows.push(
        line
          .split("|")
          .slice(1, -1)
          .map((c) => c.trim())
      );
      continue;
    }
    if (inTable) flushTable();

    if (/^\d+\.\s/.test(line)) {
      flushBullets();
      orderedItems.push(line.replace(/^\d+\.\s/, ""));
      continue;
    }

    if (/^\s*-\s/.test(line)) {
      flushOrdered();
      bulletItems.push(line.replace(/^\s*-\s/, ""));
      continue;
    }

    flushOrdered();
    flushBullets();

    if (line.startsWith("# ")) {
      blocks.push(
        <h1 key={`h1-${blocks.length}`} className="font-serif text-4xl text-forest mb-4">
          {line.slice(2)}
        </h1>
      );
    } else if (line.startsWith("## ")) {
      blocks.push(
        <h2 key={`h2-${blocks.length}`} className="font-serif text-2xl text-forest mt-10 mb-3">
          {line.slice(3)}
        </h2>
      );
    } else if (line.trim() === "") {
      // spacer
    } else {
      blocks.push(
        <p key={`p-${blocks.length}`} className="text-ink/85 leading-relaxed mb-3">
          {renderInline(line)}
        </p>
      );
    }
  }
  flushOrdered();
  flushBullets();
  flushTable();

  return (
    <article className="max-w-2xl">
      <Link href="/" className="text-sm text-forest/60 hover:text-forest mb-6 inline-block">
        Back to agent
      </Link>
      {blocks}
    </article>
  );
}
