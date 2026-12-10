import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  Loader2,
  MessageSquare,
  RefreshCw,
  Square,
} from "lucide-react";
import type { ChecklistFolio, ReporteHistorial } from "../types";
import {
  SUAC_PORTAL_URL,
  buildLocatelWhatsAppUrl,
} from "../lib/storage";
import { JsonCodeBlock } from "./JsonCodeBlock";
import { UrgencyLabel } from "./UrgencyLabel";

interface FolioDraftStepProps {
  reporte: ReporteHistorial;
  isRegenerating: boolean;
  errorMessage: string | null;
  onBackToStep1: () => void;
  onRegenerateDraft: () => void;
  onUpdateFolioTracking: (updates: {
    checklistFolio?: ChecklistFolio;
    folioSuacOficial?: string;
  }) => void;
  onStartNewReport: () => void;
}

export function FolioDraftStep({
  reporte,
  isRegenerating,
  errorMessage,
  onBackToStep1,
  onRegenerateDraft,
  onUpdateFolioTracking,
  onStartNewReport,
}: FolioDraftStepProps) {
  const [copiedText, setCopiedText] = useState(false);
  const [suacInput, setSuacInput] = useState(reporte.folioSuacOficial ?? "");
  const [savedSuacFeedback, setSavedSuacFeedback] = useState(false);
  const [showJsonDetails, setShowJsonDetails] = useState(false);

  const checklist: ChecklistFolio = reporte.checklistFolio ?? [
    false,
    false,
    false,
  ];
  const completedCount = checklist.filter(Boolean).length;
  const redaccion = reporte.redaccion;
  const enrutamiento = reporte.enrutamiento;
  const whatsappUrl = redaccion
    ? buildLocatelWhatsAppUrl(redaccion.mensaje_formal)
    : buildLocatelWhatsAppUrl(reporte.clasificacion.resumen_tecnico);

  async function handleCopyMessage() {
    if (!redaccion) return;
    try {
      await navigator.clipboard.writeText(redaccion.mensaje_formal);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2000);
    } catch {
      const el = document.createElement("textarea");
      el.value = redaccion.mensaje_formal;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2000);
    }
  }

  function toggleChecklistItem(index: 0 | 1 | 2) {
    const next: ChecklistFolio = [...checklist] as ChecklistFolio;
    next[index] = !next[index];
    onUpdateFolioTracking({ checklistFolio: next });
  }

  function handleSaveSuacFolio(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = suacInput.trim();
    const nextChecklist: ChecklistFolio = [...checklist] as ChecklistFolio;
    if (cleaned) {
      nextChecklist[1] = true;
    }
    onUpdateFolioTracking({
      folioSuacOficial: cleaned || undefined,
      checklistFolio: nextChecklist,
    });
    setSavedSuacFeedback(true);
    window.setTimeout(() => setSavedSuacFeedback(false), 2000);
  }

  const isSuacPrimary = enrutamiento?.canal_principal === "SUAC";
  const isWhatsappPrimary = enrutamiento?.canal_principal === "WhatsApp Locatel";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left 7 cols: Formal 60-word Message & Official Send Actions */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6">
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono tabular-nums text-slate-700">
                  {reporte.folio}
                </span>
                <span aria-hidden="true">·</span>
                <span>{reporte.clasificacion.categoria}</span>
                {enrutamiento && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-800">
                      {enrutamiento.dependencia}
                    </span>
                  </>
                )}
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Mensaje formal listo para envío
              </h2>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <UrgencyLabel nivel={reporte.clasificacion.urgencia} />
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50/70 p-3.5 flex items-start gap-2.5 text-xs text-red-800"
            >
              <AlertCircle
                className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          {isRegenerating ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5 space-y-3 animate-pulse">
              <div className="h-3.5 w-40 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-200 rounded" />
              <div className="h-4 w-11/12 bg-slate-200 rounded" />
              <div className="h-4 w-3/4 bg-slate-200 rounded" />
            </div>
          ) : redaccion ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="text-slate-600">
                  Asunto sugerido:{" "}
                  <strong className="font-semibold text-slate-900">
                    {redaccion.asunto_corto}
                  </strong>
                </span>
                <span
                  className={`font-mono tabular-nums font-medium whitespace-nowrap shrink-0 ${
                    redaccion.conteo_palabras <= 60
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {redaccion.conteo_palabras} / 60 palabras
                </span>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
                <p className="text-[15px] text-slate-900 leading-relaxed select-all">
                  {redaccion.mensaje_formal}
                </p>
              </div>

              {/* Primary Copy + Two Official Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  {copiedText ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Texto copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>Copiar texto</span>
                    </>
                  )}
                </button>

                <a
                  href={SUAC_PORTAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (!checklist[0]) {
                      const next: ChecklistFolio = [
                        true,
                        checklist[1],
                        checklist[2],
                      ];
                      onUpdateFolioTracking({ checklistFolio: next });
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    isSuacPrimary
                      ? "border-teal-700 text-teal-800 bg-teal-50/80 hover:bg-teal-100/80"
                      : "border-slate-300 text-slate-800 bg-white hover:bg-slate-50"
                  }`}
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  <span>Abrir portal SUAC</span>
                </a>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (!checklist[0]) {
                      const next: ChecklistFolio = [
                        true,
                        checklist[1],
                        checklist[2],
                      ];
                      onUpdateFolioTracking({ checklistFolio: next });
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    isWhatsappPrimary
                      ? "border-teal-700 text-teal-800 bg-teal-50/80 hover:bg-teal-100/80"
                      : "border-slate-300 text-slate-800 bg-white hover:bg-slate-50"
                  }`}
                >
                  <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  <span>Enviar por WhatsApp a Locatel</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="py-6 space-y-3">
              <p className="text-sm text-slate-600">
                Aún no se ha generado la redacción formal para este reporte.
              </p>
              <button
                type="button"
                onClick={onRegenerateDraft}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
              >
                <span>Generar mensaje formal</span>
              </button>
            </div>
          )}

          {/* Routing recap */}
          {enrutamiento && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <Building2
                  className="w-3.5 h-3.5 text-teal-700 shrink-0"
                  aria-hidden="true"
                />
                <span className="font-semibold text-slate-800">
                  {enrutamiento.dependencia}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Canal sugerido:{" "}
                  <strong className="font-semibold text-slate-800">
                    {enrutamiento.canal_principal}
                  </strong>
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {enrutamiento.nota_canalizacion}
              </p>
            </div>
          )}

          {showJsonDetails && (
            <div className="pt-3 border-t border-slate-200">
              <JsonCodeBlock
                data={{
                  clasificacion: reporte.clasificacion,
                  enrutamiento: reporte.enrutamiento ?? null,
                  redaccion: reporte.redaccion ?? null,
                }}
                filename={`${reporte.folio.toLowerCase()}-flujo-completo.json`}
                compact
              />
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStep1}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ver clasificación</span>
            </button>

            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>

            <button
              type="button"
              disabled={isRegenerating}
              onClick={onRegenerateDraft}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-teal-800 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {isRegenerating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Regenerar redacción</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowJsonDetails((prev) => !prev)}
            className="text-xs font-medium text-teal-700 hover:text-teal-900 underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            {showJsonDetails ? "Ocultar JSON completo" : "Ver JSON de 3 agentes"}
          </button>
        </div>
      </section>

      {/* Right 5 cols: 3-Step Folio Checklist */}
      <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6">
        <div className="space-y-5">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Checklist para guardar el folio
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                3 pasos para asegurar el seguimiento oficial
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums font-semibold text-teal-700 whitespace-nowrap shrink-0">
              {completedCount} / 3
            </span>
          </div>

          <ol className="divide-y divide-slate-200">
            {/* Step 1 */}
            <li className="py-3.5 first:pt-0">
              <button
                type="button"
                onClick={() => toggleChecklistItem(0)}
                className="w-full text-left flex items-start gap-3 cursor-pointer group"
              >
                {checklist[0] ? (
                  <CheckSquare
                    className="w-4 h-4 text-teal-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="w-4 h-4 text-slate-400 group-hover:text-slate-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-0.5">
                  <div
                    className={`text-sm font-medium ${
                      checklist[0]
                        ? "line-through text-slate-500"
                        : "text-slate-900"
                    }`}
                  >
                    1. Enviar reporte por SUAC o WhatsApp Locatel
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Usa el botón de copiar texto y regístralo en{" "}
                    {enrutamiento?.canal_principal ?? "SUAC o Locatel"} (55 5658
                    1111).
                  </p>
                </div>
              </button>
            </li>

            {/* Step 2 with Official SUAC Folio input */}
            <li className="py-3.5 space-y-3">
              <button
                type="button"
                onClick={() => toggleChecklistItem(1)}
                className="w-full text-left flex items-start gap-3 cursor-pointer group"
              >
                {checklist[1] ? (
                  <CheckSquare
                    className="w-4 h-4 text-teal-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="w-4 h-4 text-slate-400 group-hover:text-slate-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-0.5">
                  <div
                    className={`text-sm font-medium ${
                      checklist[1]
                        ? "line-through text-slate-500"
                        : "text-slate-900"
                    }`}
                  >
                    2. Anotar el número de folio SUAC asignado
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Registra aquí el folio que te entregue el portal o la
                    operadora de Locatel.
                  </p>
                </div>
              </button>

              <form
                onSubmit={handleSaveSuacFolio}
                className="pl-7 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={suacInput}
                  onChange={(e) => setSuacInput(e.target.value)}
                  placeholder="Ej. SUAC-261208-0412"
                  aria-label="Número de folio SUAC oficial"
                  className="flex-1 min-w-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {savedSuacFeedback ? "Guardado" : "Guardar"}
                </button>
              </form>
            </li>

            {/* Step 3 */}
            <li className="py-3.5 last:pb-0">
              <button
                type="button"
                onClick={() => toggleChecklistItem(2)}
                className="w-full text-left flex items-start gap-3 cursor-pointer group"
              >
                {checklist[2] ? (
                  <CheckSquare
                    className="w-4 h-4 text-teal-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="w-4 h-4 text-slate-400 group-hover:text-slate-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-0.5">
                  <div
                    className={`text-sm font-medium ${
                      checklist[2]
                        ? "line-through text-slate-500"
                        : "text-slate-900"
                    }`}
                  >
                    3. Guardar comprobante para seguimiento
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Toma captura de pantalla de tu confirmación y consulta el
                    avance en 24–72 horas con tu folio.
                  </p>
                </div>
              </button>
            </li>
          </ol>
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-500">
            {reporte.folioSuacOficial ? (
              <>
                Folio oficial:{" "}
                <strong className="font-mono text-slate-900">
                  {reporte.folioSuacOficial}
                </strong>
              </>
            ) : (
              "Progreso guardado automáticamente"
            )}
          </span>
          <button
            type="button"
            onClick={onStartNewReport}
            className="font-semibold text-teal-700 hover:text-teal-900 cursor-pointer whitespace-nowrap shrink-0"
          >
            Nuevo reporte
          </button>
        </div>
      </aside>
    </div>
  );
}
