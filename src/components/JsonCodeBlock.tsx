import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { exportJsonPayload } from "../lib/storage";

interface JsonCodeBlockProps {
  data: object;
  filename?: string;
  compact?: boolean;
}

export function JsonCodeBlock({
  data,
  filename = "clasificacion-reportevecinal.json",
  compact = false,
}: JsonCodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const formatted = JSON.stringify(data, null, 2);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy via temporary textarea
      const textarea = document.createElement("textarea");
      textarea.value = formatted;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="rounded-lg bg-slate-950 text-slate-100 overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-slate-800/80">
        <span className="text-xs font-mono text-slate-400 whitespace-nowrap shrink-0">
          application/json
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copiar JSON</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => exportJsonPayload(data, filename)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Descargar</span>
          </button>
        </div>
      </div>
      <pre
        className={`font-mono text-[13px] leading-relaxed overflow-x-auto text-slate-100 ${
          compact ? "p-3.5 max-h-64" : "p-4 max-h-[380px]"
        }`}
      >
        <code>{renderHighlightedJson(formatted)}</code>
      </pre>
    </div>
  );
}

function renderHighlightedJson(jsonText: string) {
  const lines = jsonText.split("\n");
  return lines.map((line, lineIndex) => {
    const keyMatch = line.match(/^(\s*)"([^"]+)"(: )(.*)$/);
    if (keyMatch) {
      const [, indent, key, colon, value] = keyMatch;
      return (
        <span key={lineIndex} className="block">
          {indent}
          <span className="text-teal-300">"{key}"</span>
          <span className="text-slate-400">{colon}</span>
          <span className={getValueColor(value)}>{value}</span>
        </span>
      );
    }

    const arrayStringMatch = line.match(/^(\s*)(".*")(,?)$/);
    if (arrayStringMatch) {
      const [, indent, str, comma] = arrayStringMatch;
      return (
        <span key={lineIndex} className="block">
          {indent}
          <span className="text-amber-200">{str}</span>
          <span className="text-slate-400">{comma}</span>
        </span>
      );
    }

    return (
      <span key={lineIndex} className="block text-slate-400">
        {line}
      </span>
    );
  });
}

function getValueColor(value: string): string {
  const clean = value.replace(/,$/, "");
  if (clean === '"Alta"') return "text-rose-300 font-medium";
  if (clean === '"Media"') return "text-amber-300 font-medium";
  if (clean === '"Baja"') return "text-emerald-300 font-medium";
  if (clean.startsWith('"')) return "text-sky-200";
  return "text-slate-300";
}
