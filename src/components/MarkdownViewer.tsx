import React from "react";

function sanitizeHref(rawHref: string): string | null {
  const trimmed = rawHref.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("#") || (trimmed.startsWith("/") && !trimmed.startsWith("//"))) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    ) {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-indigo-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const safeHref = sanitizeHref(linkMatch[2]);
      if (!safeHref) {
        return <span key={i}>{linkMatch[1]}</span>;
      }
      return (
        <a
          key={i}
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-400 underline decoration-indigo-500/40 hover:text-indigo-300"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

export function MarkdownViewer({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    if (line.trim().startsWith("```")) {
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        blocks.push(
          <pre
            key={`code-${idx}`}
            className="my-3 overflow-x-auto rounded-xl border border-slate-800 bg-[#090c14] p-4 font-mono text-xs leading-relaxed text-slate-200"
          >
            <code>{codeLines.join("\n")}</code>
          </pre>
        );
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      blocks.push(<div key={`sp-${idx}`} className="h-2" />);
    } else if (trimmed.startsWith("### ")) {
      blocks.push(
        <h3 key={`h3-${idx}`} className="mt-4 mb-1.5 text-base font-semibold text-white">
          {renderInline(trimmed.slice(4))}
        </h3>
      );
    } else if (trimmed.startsWith("## ")) {
      blocks.push(
        <h2 key={`h2-${idx}`} className="mt-5 mb-2 text-lg font-semibold text-white">
          {renderInline(trimmed.slice(3))}
        </h2>
      );
    } else if (trimmed.startsWith("# ")) {
      blocks.push(
        <h1 key={`h1-${idx}`} className="mb-3 text-xl font-bold text-white">
          {renderInline(trimmed.slice(2))}
        </h1>
      );
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      blocks.push(
        <li key={`li-${idx}`} className="ml-5 list-disc text-sm leading-relaxed text-slate-300">
          {renderInline(trimmed.slice(2))}
        </li>
      );
    } else if (/^\d+\.\s/.test(trimmed)) {
      blocks.push(
        <li key={`ol-${idx}`} className="ml-5 list-decimal text-sm leading-relaxed text-slate-300">
          {renderInline(trimmed.replace(/^\d+\.\s/, ""))}
        </li>
      );
    } else {
      blocks.push(
        <p key={`p-${idx}`} className="text-sm leading-relaxed text-slate-300">
          {renderInline(trimmed)}
        </p>
      );
    }
  }

  if (inCode && codeLines.length > 0) {
    blocks.push(
      <pre
        key="code-eof"
        className="my-3 overflow-x-auto rounded-xl border border-slate-800 bg-[#090c14] p-4 font-mono text-xs leading-relaxed text-slate-200"
      >
        <code>{codeLines.join("\n")}</code>
      </pre>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
}
