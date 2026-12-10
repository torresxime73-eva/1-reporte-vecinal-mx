import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  CornerDownLeft,
  Loader2,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import type {
  ChecklistFolio,
  ClasificacionJSON,
  DatoUbicacionFaltante,
  EnrutamientoJSON,
  RedaccionFolioJSON,
  ReporteHistorial,
  ValidacionGeografica,
} from "../types";
import {
  EJEMPLOS_REPORTES_CDMX,
  TODOS_DATOS_UBICACION,
} from "../data/cdmx";
import { formatShortDate } from "../lib/storage";
import { JsonCodeBlock } from "./JsonCodeBlock";
import { UrgencyLabel } from "./UrgencyLabel";
import { GeoMismatchAlert } from "./GeoMismatchAlert";
import { ValidationStep } from "./ValidationStep";
import { FolioDraftStep } from "./FolioDraftStep";

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function replaceAlcaldiaInText(
  texto: string,
  alcaldiaAnterior: string,
  alcaldiaNueva: string
): string {
  const cleanPrev = alcaldiaAnterior.replace(/^alcald[ií]a\s+/i, "").trim();
  const cleanNext = alcaldiaNueva.replace(/^alcald[ií]a\s+/i, "").trim();
  if (!cleanNext) return texto;

  if (cleanPrev) {
    const regex = new RegExp(escapeRegExp(cleanPrev), "gi");
    if (regex.test(texto)) {
      return texto.replace(regex, cleanNext);
    }
  }
  return `${texto.trim()}\nAlcaldía confirmada: ${cleanNext}.`;
}

interface ClassifierViewProps {
  inputText: string;
  onInputTextChange: (value: string) => void;
  activeResult: ReporteHistorial | null;
  onReportCreated: (
    texto: string,
    clasificacion: ClasificacionJSON,
    enrutamiento?: EnrutamientoJSON
  ) => ReporteHistorial;
  onReportUpdated: (
    id: string,
    updates: Partial<Omit<ReporteHistorial, "id" | "folio" | "creadoEn">>
  ) => void;
  onClearActive: () => void;
  focusTrigger: number;
}

type OutputMode = "completo" | "solo_json";
type PipelineStep = 1 | 2 | 3;

export function ClassifierView({
  inputText,
  onInputTextChange,
  activeResult,
  onReportCreated,
  onReportUpdated,
  onClearActive,
  focusTrigger,
}: ClassifierViewProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [step, setStep] = useState<PipelineStep>(1);
  const [isClassifying, setIsClassifying] = useState(false);
  const [isRouting, setIsRouting] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  const [isApplyingGeoFix, setIsApplyingGeoFix] = useState(false);
  const [geoOverrideConfirmed, setGeoOverrideConfirmed] = useState(false);
  const [pendingStep2GeoMismatch, setPendingStep2GeoMismatch] =
    useState<ValidacionGeografica | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [outputMode, setOutputMode] = useState<OutputMode>("completo");

  useEffect(() => {
    if (focusTrigger > 0) {
      setStep(1);
      setErrorMessage(null);
      setGeoOverrideConfirmed(false);
      setPendingStep2GeoMismatch(null);
      textareaRef.current?.focus();
    }
  }, [focusTrigger]);

  useEffect(() => {
    if (!activeResult) {
      setStep(1);
      setGeoOverrideConfirmed(false);
      setPendingStep2GeoMismatch(null);
    }
  }, [activeResult]);

  async function requestClassify(texto: string): Promise<ClasificacionJSON> {
    const response = await fetch("/api/classify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        typeof data?.error === "string"
          ? data.error
          : `Error del clasificador (${response.status}).`
      );
    }
    return data as ClasificacionJSON;
  }

  async function requestRoute(
    texto: string,
    clasificacion: ClasificacionJSON,
    ubicacionComplementaria?: Partial<Record<DatoUbicacionFaltante, string>>
  ): Promise<EnrutamientoJSON> {
    const response = await fetch("/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto, clasificacion, ubicacionComplementaria }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        typeof data?.error === "string"
          ? data.error
          : `Error del enrutador institucional (${response.status}).`
      );
    }
    return data as EnrutamientoJSON;
  }

  async function requestDraft(
    texto: string,
    clasificacion: ClasificacionJSON,
    enrutamiento: EnrutamientoJSON,
    ubicacionCompleta?: Partial<Record<DatoUbicacionFaltante, string>>
  ): Promise<RedaccionFolioJSON> {
    const response = await fetch("/api/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        texto,
        clasificacion,
        enrutamiento,
        ubicacionCompleta,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        typeof data?.error === "string"
          ? data.error
          : `Error del redactor de folios (${response.status}).`
      );
    }
    return data as RedaccionFolioJSON;
  }

  async function runStep1Pipeline(textToClassify: string) {
    const trimmed = textToClassify.trim();
    if (!trimmed) {
      setErrorMessage("Escribe o pega el texto del reporte ciudadano.");
      textareaRef.current?.focus();
      return;
    }

    setStep(1);
    setIsClassifying(true);
    setIsRouting(false);
    setGeoOverrideConfirmed(false);
    setPendingStep2GeoMismatch(null);
    setErrorMessage(null);

    try {
      const clasificacion = await requestClassify(trimmed);
      const created = onReportCreated(trimmed, clasificacion);
      setIsClassifying(false);

      // Immediately chain Agente Enrutador Institucional
      setIsRouting(true);
      try {
        const enrutamiento = await requestRoute(trimmed, clasificacion);
        onReportUpdated(created.id, { enrutamiento });
      } catch (routeErr) {
        setErrorMessage(
          routeErr instanceof Error
            ? routeErr.message
            : "No se pudo completar el enrutamiento institucional."
        );
      } finally {
        setIsRouting(false);
      }
    } catch (error) {
      setIsClassifying(false);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "No se pudo conectar con el servicio de clasificación."
      );
    }
  }

  async function handleApplyGeoFixInStep1(
    alcaldiaSugerida: string,
    andDraftIfComplete = false
  ) {
    if (!activeResult?.enrutamiento) return;
    setIsApplyingGeoFix(true);
    setErrorMessage(null);

    try {
      const alcaldiaAnterior =
        activeResult.enrutamiento.validacion_geografica.alcaldia_ingresada;
      const updatedText = replaceAlcaldiaInText(
        activeResult.textoOriginal,
        alcaldiaAnterior,
        alcaldiaSugerida
      );
      onInputTextChange(updatedText);

      const updatedEnrutamiento = await requestRoute(
        updatedText,
        activeResult.clasificacion,
        { alcaldia: alcaldiaSugerida }
      );
      // Force coincide=true after explicit resident confirmation
      const confirmedRouting: EnrutamientoJSON = {
        ...updatedEnrutamiento,
        validacion_geografica: {
          ...updatedEnrutamiento.validacion_geografica,
          coincide: true,
          alcaldia_ingresada: alcaldiaSugerida,
          alcaldia_sugerida: alcaldiaSugerida,
          mensaje_alerta: "",
        },
      };

      setGeoOverrideConfirmed(false);
      onReportUpdated(activeResult.id, {
        textoOriginal: updatedText,
        enrutamiento: confirmedRouting,
      });

      if (
        andDraftIfComplete &&
        activeResult.clasificacion.datos_faltantes.length === 0
      ) {
        const redaccion = await requestDraft(
          updatedText,
          activeResult.clasificacion,
          confirmedRouting,
          { alcaldia: alcaldiaSugerida }
        );
        onReportUpdated(activeResult.id, {
          textoOriginal: updatedText,
          enrutamiento: confirmedRouting,
          redaccion,
        });
        setStep(3);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar la alcaldía sugerida."
      );
    } finally {
      setIsApplyingGeoFix(false);
    }
  }

  async function handleProceedFromStep1() {
    if (!activeResult) return;
    setErrorMessage(null);

    // Gate 1: if datos_faltantes is not empty, route to Validation screen first
    if (activeResult.clasificacion.datos_faltantes.length > 0) {
      setPendingStep2GeoMismatch(null);
      setStep(2);
      return;
    }

    // Gate 2: ensure routing & geographic check pass before drafting
    setIsDrafting(true);
    try {
      const enrutamiento =
        activeResult.enrutamiento ??
        (await requestRoute(
          activeResult.textoOriginal,
          activeResult.clasificacion
        ));

      if (
        !enrutamiento.validacion_geografica.coincide &&
        !geoOverrideConfirmed
      ) {
        onReportUpdated(activeResult.id, { enrutamiento });
        setIsDrafting(false);
        return;
      }

      const redaccion = await requestDraft(
        activeResult.textoOriginal,
        activeResult.clasificacion,
        enrutamiento
      );

      onReportUpdated(activeResult.id, { enrutamiento, redaccion });
      setStep(3);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "No se pudo generar el mensaje formal del folio."
      );
    } finally {
      setIsDrafting(false);
    }
  }

  function buildUpdatedReportText(
    originalText: string,
    completedFields: Partial<Record<DatoUbicacionFaltante, string>>
  ): string {
    const additions: string[] = [];
    for (const field of TODOS_DATOS_UBICACION) {
      const val = (completedFields[field] ?? "").trim();
      if (!val) continue;
      if (field === "calle") additions.push(`Calle ${val}`);
      if (field === "entre_calles") additions.push(`Entre calles ${val}`);
      if (field === "colonia") additions.push(`Colonia ${val}`);
      if (field === "alcaldia") additions.push(`Alcaldía ${val}`);
    }
    return additions.length > 0
      ? `${originalText.trim()}\nUbicación complementada: ${additions.join(", ")}.`
      : originalText;
  }

  async function handleConfirmValidationAndDraft(
    completedFields: Partial<Record<DatoUbicacionFaltante, string>>,
    bypassGeoCheck = false
  ) {
    if (!activeResult) return;
    setIsDrafting(true);
    setErrorMessage(null);

    try {
      const updatedText = buildUpdatedReportText(
        activeResult.textoOriginal,
        completedFields
      );

      const updatedClasificacion: ClasificacionJSON = {
        ...activeResult.clasificacion,
        datos_faltantes: [],
      };

      const updatedEnrutamiento = await requestRoute(
        updatedText,
        updatedClasificacion,
        completedFields
      );

      // Pause BEFORE drafting if colonia and alcaldia do not match in CDMX
      if (
        !bypassGeoCheck &&
        !updatedEnrutamiento.validacion_geografica.coincide
      ) {
        setPendingStep2GeoMismatch(updatedEnrutamiento.validacion_geografica);
        onReportUpdated(activeResult.id, { enrutamiento: updatedEnrutamiento });
        setIsDrafting(false);
        return;
      }

      const finalEnrutamiento: EnrutamientoJSON = bypassGeoCheck
        ? {
            ...updatedEnrutamiento,
            validacion_geografica: {
              ...updatedEnrutamiento.validacion_geografica,
              coincide: true,
              mensaje_alerta: "",
            },
          }
        : updatedEnrutamiento;

      onInputTextChange(updatedText);
      setPendingStep2GeoMismatch(null);

      const redaccion = await requestDraft(
        updatedText,
        updatedClasificacion,
        finalEnrutamiento,
        completedFields
      );

      onReportUpdated(activeResult.id, {
        textoOriginal: updatedText,
        clasificacion: updatedClasificacion,
        enrutamiento: finalEnrutamiento,
        redaccion,
      });

      setStep(3);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "No se pudo completar la validación y redacción del folio."
      );
    } finally {
      setIsDrafting(false);
    }
  }

  async function handleRegenerateDraft() {
    if (!activeResult) return;
    setIsDrafting(true);
    setErrorMessage(null);
    try {
      const enrutamiento =
        activeResult.enrutamiento ??
        (await requestRoute(
          activeResult.textoOriginal,
          activeResult.clasificacion
        ));
      const redaccion = await requestDraft(
        activeResult.textoOriginal,
        activeResult.clasificacion,
        enrutamiento
      );
      onReportUpdated(activeResult.id, { enrutamiento, redaccion });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "No se pudo regenerar la redacción formal."
      );
    } finally {
      setIsDrafting(false);
    }
  }

  function handleUpdateFolioTracking(updates: {
    checklistFolio?: ChecklistFolio;
    folioSuacOficial?: string;
  }) {
    if (!activeResult) return;
    onReportUpdated(activeResult.id, updates);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !isClassifying && !isRouting) {
      e.preventDefault();
      void runStep1Pipeline(inputText);
    }
  }

  const missingCount = activeResult?.clasificacion.datos_faltantes.length ?? 0;
  const canOpenStep2 = Boolean(activeResult && !isClassifying && !isRouting);
  const canOpenStep3 = Boolean(
    activeResult &&
      !isClassifying &&
      !isRouting &&
      missingCount === 0 &&
      activeResult.redaccion
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Flujo ciudadano de 3 pasos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Clasifica el reporte, enruta a la dependencia de la CDMX, valida la
            ubicación y redacta el mensaje formal listo para SUAC o Locatel.
          </p>
        </div>
        <div className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          Clasificador · Enrutador · Redactor
        </div>
      </div>

      {/* 3-Step Pipeline Navigation Bar */}
      <nav
        aria-label="Pasos del flujo de ReporteVecinal MX"
        className="bg-white border border-slate-200 rounded-xl p-2 grid grid-cols-1 md:grid-cols-3 gap-2"
      >
        <button
          type="button"
          onClick={() => setStep(1)}
          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
            step === 1
              ? "bg-teal-50 text-teal-950"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-mono tabular-nums text-teal-700 font-semibold">
              01
            </div>
            <div className="text-sm font-semibold text-slate-900 truncate">
              Clasificador y Enrutador
            </div>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            {activeResult?.enrutamiento
              ? activeResult.enrutamiento.dependencia
              : "Entrada"}
          </span>
        </button>

        <button
          type="button"
          disabled={!canOpenStep2}
          onClick={() => canOpenStep2 && setStep(2)}
          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors ${
            step === 2
              ? "bg-teal-50 text-teal-950"
              : canOpenStep2
                ? "text-slate-600 hover:bg-slate-50 cursor-pointer"
                : "text-slate-400 cursor-not-allowed opacity-70"
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-mono tabular-nums text-teal-700 font-semibold">
              02
            </div>
            <div className="text-sm font-semibold text-slate-900 truncate">
              Validación de ubicación
            </div>
          </div>
          <span
            className={`text-xs whitespace-nowrap shrink-0 ${
              activeResult && missingCount > 0
                ? "text-amber-700 font-medium"
                : activeResult && missingCount === 0
                  ? "text-emerald-700 font-medium"
                  : "text-slate-400"
            }`}
          >
            {!activeResult
              ? "Pendiente"
              : missingCount > 0
                ? `${missingCount} faltante${missingCount === 1 ? "" : "s"}`
                : "Completa"}
          </span>
        </button>

        <button
          type="button"
          disabled={!canOpenStep3}
          onClick={() => canOpenStep3 && setStep(3)}
          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors ${
            step === 3
              ? "bg-teal-50 text-teal-950"
              : canOpenStep3
                ? "text-slate-600 hover:bg-slate-50 cursor-pointer"
                : "text-slate-400 cursor-not-allowed opacity-70"
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-mono tabular-nums text-teal-700 font-semibold">
              03
            </div>
            <div className="text-sm font-semibold text-slate-900 truncate">
              Redactor de Folios
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
            {activeResult?.redaccion
              ? `${activeResult.redaccion.conteo_palabras} pal.`
              : "≤ 60 pal."}
          </span>
        </button>
      </nav>

      {/* STEP 1: Classifier + Institutional Router */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Citizen Report Input */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="reporte-input"
                  className="text-base font-semibold text-slate-900"
                >
                  Reporte ciudadano
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
                  {inputText.length} / 3000
                </span>
              </div>

              <textarea
                ref={textareaRef}
                id="reporte-input"
                rows={7}
                maxLength={3000}
                value={inputText}
                onChange={(e) => {
                  onInputTextChange(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Ej. Hay una fuga fuerte de agua potable en calle Orizaba en la colonia Roma Norte. El agua ya corre por todo el carril..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 resize-y min-h-[168px]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={
                      isClassifying ||
                      isRouting ||
                      inputText.trim().length === 0
                    }
                    onClick={() => void runStep1Pipeline(inputText)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                  >
                    {isClassifying ? (
                      <>
                        <Loader2
                          className="w-4 h-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Clasificando</span>
                      </>
                    ) : isRouting ? (
                      <>
                        <Loader2
                          className="w-4 h-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Enrutando dependencia</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>Clasificar y enrutar</span>
                      </>
                    )}
                  </button>

                  {(inputText.length > 0 || activeResult) && (
                    <button
                      type="button"
                      disabled={isClassifying || isRouting}
                      onClick={() => {
                        onInputTextChange("");
                        onClearActive();
                        setErrorMessage(null);
                        textareaRef.current?.focus();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Limpiar</span>
                    </button>
                  )}
                </div>

                <span className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-400 whitespace-nowrap shrink-0">
                  <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ctrl + Enter para enviar</span>
                </span>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-200 space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-xs font-semibold text-slate-700">
                  Casos de prueba CDMX
                </h2>
                <span className="text-xs text-slate-400">
                  Haz clic para probar la cadena de agentes
                </span>
              </div>

              <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
                {EJEMPLOS_REPORTES_CDMX.map((ejemplo) => (
                  <button
                    key={ejemplo.id}
                    type="button"
                    disabled={isClassifying || isRouting}
                    onClick={() => {
                      onInputTextChange(ejemplo.texto);
                      setErrorMessage(null);
                      void runStep1Pipeline(ejemplo.texto);
                    }}
                    className="w-full py-2.5 px-2 -mx-2 rounded-md text-left hover:bg-slate-50 transition-colors flex items-baseline justify-between gap-4 cursor-pointer disabled:opacity-50 group"
                  >
                    <span className="text-sm font-medium text-slate-800 group-hover:text-teal-800 truncate">
                      {ejemplo.titulo}
                    </span>
                    <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                      {ejemplo.resumenCorto}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Right Column: Agent 1 (Classifier JSON) + Agent 2 (Institutional Router) */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900">
                  Dictamen y enrutamiento institucional
                </h2>
                {activeResult ? (
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums text-slate-700">
                      {activeResult.folio}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatShortDate(activeResult.creadoEn)}
                    </span>
                  </div>
                ) : (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Agente 1 (JSON estricto) + Agente 2 (Dependencia y canal)
                  </p>
                )}
              </div>

              <div
                role="tablist"
                aria-label="Modo de visualización de resultado"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={outputMode === "completo"}
                  onClick={() => setOutputMode("completo")}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    outputMode === "completo"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Dictamen y JSON
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={outputMode === "solo_json"}
                  onClick={() => setOutputMode("solo_json")}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    outputMode === "solo_json"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Solo JSON
                </button>
              </div>
            </div>

            <div className="pt-5 flex-1 flex flex-col justify-between gap-5">
              {isClassifying && (
                <div className="space-y-5 animate-pulse" aria-live="polite">
                  <div className="rounded-lg bg-slate-900/90 p-4 space-y-2.5">
                    <div className="h-3 w-28 bg-slate-700 rounded" />
                    <div className="h-3.5 w-3/4 bg-slate-700 rounded" />
                    <div className="h-3.5 w-1/2 bg-slate-700 rounded" />
                    <div className="h-3.5 w-5/6 bg-slate-700 rounded" />
                    <div className="h-3.5 w-2/3 bg-slate-700 rounded" />
                  </div>
                  <div className="space-y-3 pt-2">
                    <div className="h-4 w-48 bg-slate-200 rounded" />
                    <div className="h-4 w-full bg-slate-100 rounded" />
                  </div>
                </div>
              )}

              {!isClassifying && errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50/70 p-4 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-red-900">
                        No se pudo completar el paso
                      </p>
                      <p className="text-xs text-red-800 leading-relaxed">
                        {errorMessage}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void runStep1Pipeline(inputText)}
                    className="px-3 py-1.5 text-xs font-semibold text-red-900 bg-white border border-red-200 hover:bg-red-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Reintentar
                  </button>
                </div>
              )}

              {!isClassifying && !errorMessage && !activeResult && (
                <div className="flex-1 flex flex-col justify-center py-6 space-y-5">
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-900">
                      Cadena automática de 3 agentes CDMX
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Al enviar un reporte ciudadano, ReporteVecinal MX ejecuta
                      el flujo completo:
                    </p>
                  </div>

                  <ol className="divide-y divide-slate-200 border-t border-b border-slate-200 text-xs">
                    <li className="py-3 flex items-baseline gap-3">
                      <span className="font-mono font-semibold text-teal-700 shrink-0">
                        01
                      </span>
                      <span className="text-slate-700">
                        <strong className="font-semibold text-slate-900">
                          Agente Clasificador:
                        </strong>{" "}
                        genera el JSON estricto con categoría, urgencia, resumen
                        técnico y datos faltantes.
                      </span>
                    </li>
                    <li className="py-3 flex items-baseline gap-3">
                      <span className="font-mono font-semibold text-teal-700 shrink-0">
                        02
                      </span>
                      <span className="text-slate-700">
                        <strong className="font-semibold text-slate-900">
                          Agente Enrutador Institucional:
                        </strong>{" "}
                        asigna SACMEX, SOBSE o Alcaldía, canal SUAC / WhatsApp
                        Locatel y nota de canalización.
                      </span>
                    </li>
                    <li className="py-3 flex items-baseline gap-3">
                      <span className="font-mono font-semibold text-teal-700 shrink-0">
                        03
                      </span>
                      <span className="text-slate-700">
                        <strong className="font-semibold text-slate-900">
                          Validación + Agente Redactor de Folios:
                        </strong>{" "}
                        completa ubicación faltante y redacta el mensaje formal
                        de máximo 60 palabras con botones SUAC y Locatel.
                      </span>
                    </li>
                  </ol>

                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        const primero = EJEMPLOS_REPORTES_CDMX[0];
                        onInputTextChange(primero.texto);
                        void runStep1Pipeline(primero.texto);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Probar flujo con fuga en Roma Norte
                    </button>
                  </div>
                </div>
              )}

              {!isClassifying && activeResult && (
                <>
                  <div className="space-y-5">
                    <JsonCodeBlock
                      data={activeResult.clasificacion}
                      filename={`${activeResult.folio.toLowerCase()}.json`}
                      compact={outputMode === "completo"}
                    />

                    {outputMode === "completo" && (
                      <div className="divide-y divide-slate-200 border-t border-slate-200">
                        {/* Agente 2: Enrutador Institucional */}
                        <div className="py-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                              <Building2
                                className="w-3.5 h-3.5 text-teal-700 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Enrutador Institucional CDMX</span>
                            </div>
                            <UrgencyLabel
                              nivel={activeResult.clasificacion.urgencia}
                            />
                          </div>

                          {isRouting ? (
                            <div className="flex items-center gap-2 text-xs text-slate-500 py-1">
                              <Loader2
                                className="w-3.5 h-3.5 animate-spin text-teal-700"
                                aria-hidden="true"
                              />
                              <span>
                                Asignando dependencia responsable y canal
                                principal...
                              </span>
                            </div>
                          ) : activeResult.enrutamiento ? (
                            <div className="space-y-2">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                <div>
                                  <div className="text-xs text-slate-500">
                                    Dependencia responsable
                                  </div>
                                  <div className="font-semibold text-slate-900 mt-0.5">
                                    {activeResult.enrutamiento.dependencia}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-slate-500">
                                    Canal principal
                                  </div>
                                  <div className="font-semibold text-teal-800 mt-0.5">
                                    {activeResult.enrutamiento.canal_principal}
                                  </div>
                                </div>
                              </div>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {activeResult.enrutamiento.nota_canalizacion}
                              </p>

                              {!activeResult.enrutamiento.validacion_geografica
                                .coincide &&
                                !geoOverrideConfirmed && (
                                  <div className="pt-2">
                                    <GeoMismatchAlert
                                      validacion={
                                        activeResult.enrutamiento
                                          .validacion_geografica
                                      }
                                      isApplying={isApplyingGeoFix}
                                      confirmLabel={
                                        missingCount === 0
                                          ? `Confirmar Alcaldía ${activeResult.enrutamiento.validacion_geografica.alcaldia_sugerida} y redactar folio`
                                          : `Usar Alcaldía ${activeResult.enrutamiento.validacion_geografica.alcaldia_sugerida}`
                                      }
                                      onConfirmSuggested={(sugerida) =>
                                        void handleApplyGeoFixInStep1(
                                          sugerida,
                                          missingCount === 0
                                        )
                                      }
                                      onKeepOriginal={() =>
                                        setGeoOverrideConfirmed(true)
                                      }
                                    />
                                  </div>
                                )}
                            </div>
                          ) : null}
                        </div>

                        {/* Location completeness audit */}
                        <div className="py-4 space-y-2.5">
                          <div className="flex items-baseline justify-between gap-4">
                            <span className="text-xs text-slate-500">
                              Integridad de ubicación
                            </span>
                            <span className="text-xs font-mono tabular-nums text-slate-700">
                              {4 - missingCount}/4 completos
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {TODOS_DATOS_UBICACION.map((campo) => {
                              const faltante =
                                activeResult.clasificacion.datos_faltantes.includes(
                                  campo
                                );
                              return (
                                <div key={campo} className="space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    {faltante ? (
                                      <XCircle
                                        className="w-3.5 h-3.5 text-amber-600 shrink-0"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <CheckCircle2
                                        className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span className="font-mono text-xs text-slate-900">
                                      {campo}
                                    </span>
                                  </div>
                                  <div
                                    className={`text-xs pl-5 ${
                                      faltante
                                        ? "text-amber-700 font-medium"
                                        : "text-slate-500"
                                    }`}
                                  >
                                    {faltante ? "Faltante" : "Presente"}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Next Step Action Bar */}
                  {(() => {
                    const hasUnresolvedGeoMismatch = Boolean(
                      activeResult.enrutamiento &&
                        !activeResult.enrutamiento.validacion_geografica
                          .coincide &&
                        !geoOverrideConfirmed
                    );

                    return (
                      <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-slate-600">
                          {hasUnresolvedGeoMismatch && missingCount === 0
                            ? "Confirma la alcaldía sugerida arriba antes de redactar el folio."
                            : missingCount > 0
                              ? `Faltan ${missingCount} ${
                                  missingCount === 1
                                    ? "dato de ubicación"
                                    : "datos de ubicación"
                                } para redactar el folio.`
                              : "Datos completos. Listo para redactar el mensaje formal."}
                        </span>

                        <button
                          type="button"
                          disabled={
                            isRouting ||
                            isDrafting ||
                            isApplyingGeoFix ||
                            (hasUnresolvedGeoMismatch && missingCount === 0)
                          }
                          onClick={() => void handleProceedFromStep1()}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                        >
                          {isDrafting ? (
                            <>
                              <Loader2
                                className="w-4 h-4 animate-spin"
                                aria-hidden="true"
                              />
                              <span>Redactando folio</span>
                            </>
                          ) : missingCount > 0 ? (
                            <>
                              <span>Completar datos faltantes</span>
                              <ArrowRight
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                            </>
                          ) : (
                            <>
                              <span>Redactar mensaje de folio</span>
                              <ArrowRight
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {/* STEP 2: Validation Screen for Missing Location Fields */}
      {step === 2 && activeResult && (
        <ValidationStep
          reporte={activeResult}
          isSubmitting={isDrafting}
          errorMessage={errorMessage}
          pendingGeoMismatch={pendingStep2GeoMismatch}
          onBack={() => {
            setErrorMessage(null);
            setPendingStep2GeoMismatch(null);
            setStep(1);
          }}
          onClearGeoMismatch={() => setPendingStep2GeoMismatch(null)}
          onConfirmAndDraft={(completed) =>
            void handleConfirmValidationAndDraft(completed, false)
          }
          onConfirmSuggestedAlcaldia={(sugerida, updatedFields) =>
            void handleConfirmValidationAndDraft(
              { ...updatedFields, alcaldia: sugerida },
              true
            )
          }
          onOverrideAndDraft={(completed) =>
            void handleConfirmValidationAndDraft(completed, true)
          }
        />
      )}

      {/* STEP 3: Folio Drafter + Official SUAC / WhatsApp Locatel Actions + 3-Step Checklist */}
      {step === 3 && activeResult && (
        <FolioDraftStep
          reporte={activeResult}
          isRegenerating={isDrafting}
          errorMessage={errorMessage}
          onBackToStep1={() => {
            setErrorMessage(null);
            setStep(1);
          }}
          onRegenerateDraft={() => void handleRegenerateDraft()}
          onUpdateFolioTracking={handleUpdateFolioTracking}
          onStartNewReport={() => {
            onInputTextChange("");
            onClearActive();
            setErrorMessage(null);
            setStep(1);
            textareaRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
