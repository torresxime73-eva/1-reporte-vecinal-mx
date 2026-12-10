import { useState } from "react";
import { AlertCircle, Check, Layers, Loader2, Save } from "lucide-react";
import type { BatchItemResult, ClasificacionJSON } from "../types";
import { EJEMPLO_LOTE_TEXTO } from "../data/cdmx";
import { JsonCodeBlock } from "./JsonCodeBlock";
import { UrgencyLabel } from "./UrgencyLabel";

interface BatchViewProps {
  onSaveBatchToHistory: (
    entries: Array<{ texto: string; resultado: ClasificacionJSON }>
  ) => void;
}

export function BatchView({ onSaveBatchToHistory }: BatchViewProps) {
  const [rawInput, setRawInput] = useState("");
  const [results, setResults] = useState<BatchItemResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedToHistory, setSavedToHistory] = useState(false);

  const parsedReports = rawInput
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);

  async function handleRunBatch() {
    if (parsedReports.length === 0) {
      setErrorMessage(
        "Ingresa al menos un reporte ciudadano separado por una línea en blanco."
      );
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setSavedToHistory(false);

    try {
      const response = await fetch("/api/classify-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ textos: parsedReports.slice(0, 12) }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : `Error al procesar lote (${response.status}).`
        );
      }

      setResults(Array.isArray(data?.items) ? data.items : []);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "No se pudo procesar el lote de reportes."
      );
    } finally {
      setIsProcessing(false);
    }
  }

  const validJsonArray: ClasificacionJSON[] = results
    .map((item) => item.resultado)
    .filter((res): res is ClasificacionJSON => res !== null);

  function handleSaveAll() {
    const validPairs = results
      .filter(
        (item): item is BatchItemResult & { resultado: ClasificacionJSON } =>
          item.resultado !== null
      )
      .map((item) => ({ texto: item.texto, resultado: item.resultado }));

    if (validPairs.length === 0) return;
    onSaveBatchToHistory(validPairs);
    setSavedToHistory(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clasificación en lote
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Procesa hasta 12 reportes ciudadanos separados por línea en blanco y
            exporta el arreglo JSON resultante.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
          {Math.min(parsedReports.length, 12)} / 12 reportes detectados
        </span>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="batch-input"
            className="text-sm font-semibold text-slate-900"
          >
            Lista de reportes (separa cada reporte con una línea vacía)
          </label>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => {
              setRawInput(EJEMPLO_LOTE_TEXTO);
              setErrorMessage(null);
            }}
            className="text-xs font-medium text-teal-700 hover:text-teal-900 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
          >
            Cargar lote de ejemplo (4 reportes CDMX)
          </button>
        </div>

        <textarea
          id="batch-input"
          rows={8}
          value={rawInput}
          onChange={(e) => {
            setRawInput(e.target.value);
            if (errorMessage) setErrorMessage(null);
          }}
          placeholder={"Reporte 1...\n\nReporte 2...\n\nReporte 3..."}
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
        />

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 text-xs text-red-700"
          >
            <AlertCircle
              className="w-4 h-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isProcessing || parsedReports.length === 0}
            onClick={() => void handleRunBatch()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Clasificando lote</span>
              </>
            ) : (
              <>
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>
                  Clasificar{" "}
                  {parsedReports.length > 0
                    ? `${Math.min(parsedReports.length, 12)} reportes`
                    : "lote"}
                </span>
              </>
            )}
          </button>

          {results.length > 0 && validJsonArray.length > 0 && (
            <button
              type="button"
              disabled={savedToHistory}
              onClick={handleSaveAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 disabled:opacity-70 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {savedToHistory ? (
                <>
                  <Check
                    className="w-4 h-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Guardado en historial</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>Guardar en historial</span>
                </>
              )}
            </button>
          )}
        </div>
      </section>

      {results.length > 0 && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Resumen del lote clasificado
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {validJsonArray.length} de {results.length} clasificados
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-3 font-medium w-10">#</th>
                    <th className="py-2.5 px-3 font-medium">Categoría</th>
                    <th className="py-2.5 px-3 font-medium">Urgencia</th>
                    <th className="py-2.5 px-3 font-medium">Resumen técnico</th>
                    <th className="py-2.5 pl-3 font-medium">Datos faltantes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {results.map((item) => (
                    <tr key={item.index} className="hover:bg-slate-50/80">
                      <td className="py-3 pr-3 font-mono text-xs tabular-nums text-slate-500 align-top">
                        {String(item.index + 1).padStart(2, "0")}
                      </td>
                      {item.resultado ? (
                        <>
                          <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap align-top">
                            {item.resultado.categoria}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap align-top">
                            <UrgencyLabel nivel={item.resultado.urgencia} />
                          </td>
                          <td className="py-3 px-3 text-slate-700 max-w-md align-top">
                            {item.resultado.resumen_tecnico}
                          </td>
                          <td className="py-3 pl-3 font-mono text-xs text-slate-600 align-top">
                            {item.resultado.datos_faltantes.length === 0
                              ? "Completo"
                              : item.resultado.datos_faltantes.join(", ")}
                          </td>
                        </>
                      ) : (
                        <td
                          colSpan={4}
                          className="py-3 px-3 text-xs text-red-700 align-top"
                        >
                          Error: {item.error ?? "No se pudo clasificar"}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {validJsonArray.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="text-base font-semibold text-slate-900">
                Arreglo JSON consolidado
              </h2>
              <JsonCodeBlock
                data={validJsonArray}
                filename={`reportevecinal-lote-${new Date().toISOString().slice(0, 10)}.json`}
              />
            </section>
          )}
        </div>
      )}
    </div>
  );
}
