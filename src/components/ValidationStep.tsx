import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
} from "lucide-react";
import type {
  DatoUbicacionFaltante,
  ReporteHistorial,
  ValidacionGeografica,
} from "../types";
import {
  ALCALDIAS_CDMX,
  DATOS_UBICACION_META,
  TODOS_DATOS_UBICACION,
} from "../data/cdmx";
import { UrgencyLabel } from "./UrgencyLabel";
import { GeoMismatchAlert } from "./GeoMismatchAlert";

interface ValidationStepProps {
  reporte: ReporteHistorial;
  isSubmitting: boolean;
  errorMessage: string | null;
  pendingGeoMismatch: ValidacionGeografica | null;
  onBack: () => void;
  onClearGeoMismatch: () => void;
  onConfirmAndDraft: (
    completedFields: Partial<Record<DatoUbicacionFaltante, string>>
  ) => void;
  onConfirmSuggestedAlcaldia: (
    alcaldiaSugerida: string,
    completedFields: Partial<Record<DatoUbicacionFaltante, string>>
  ) => void;
  onOverrideAndDraft: (
    completedFields: Partial<Record<DatoUbicacionFaltante, string>>
  ) => void;
}

export function ValidationStep({
  reporte,
  isSubmitting,
  errorMessage,
  pendingGeoMismatch,
  onBack,
  onClearGeoMismatch,
  onConfirmAndDraft,
  onConfirmSuggestedAlcaldia,
  onOverrideAndDraft,
}: ValidationStepProps) {
  const faltantes = reporte.clasificacion.datos_faltantes;
  const [values, setValues] = useState<
    Partial<Record<DatoUbicacionFaltante, string>>
  >({});

  const allMissingFilled = faltantes.every(
    (field) => (values[field] ?? "").trim().length > 0
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!allMissingFilled || isSubmitting) return;
    onConfirmAndDraft(values);
  }

  function handleFieldChange(field: DatoUbicacionFaltante, val: string) {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (pendingGeoMismatch) {
      onClearGeoMismatch();
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums text-slate-700">
              {reporte.folio}
            </span>
            <span aria-hidden="true">·</span>
            <span>{reporte.clasificacion.categoria}</span>
            {reporte.enrutamiento && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700">
                  {reporte.enrutamiento.dependencia}
                </span>
              </>
            )}
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Validación de ubicación antes de redactar el folio
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Para que {reporte.enrutamiento?.dependencia ?? "la dependencia"}{" "}
            pueda atender el reporte sin rechazos en SUAC o Locatel, completa
            los datos faltantes.
          </p>
        </div>

        <div className="shrink-0">
          <UrgencyLabel nivel={reporte.clasificacion.urgencia} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form column */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-5">
          {faltantes.length === 0 ? (
            <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-4 flex items-start gap-3">
              <CheckCircle2
                className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-emerald-950">
                  Ubicación completa
                </p>
                <p className="text-xs text-emerald-800">
                  El reporte ya incluye calle, entre calles, colonia y alcaldía.
                  Puedes continuar directamente a la redacción formal del folio.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Completa los datos faltantes
                </h3>
                <span className="text-xs font-mono tabular-nums text-amber-700">
                  {faltantes.length}{" "}
                  {faltantes.length === 1
                    ? "campo requerido"
                    : "campos requeridos"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {faltantes.map((field) => {
                  const meta = DATOS_UBICACION_META[field];
                  return (
                    <div
                      key={field}
                      className={
                        field === "calle" || field === "entre_calles"
                          ? "sm:col-span-2 space-y-1.5"
                          : "space-y-1.5"
                      }
                    >
                      <label
                        htmlFor={`val-${field}`}
                        className="flex items-center justify-between text-xs font-semibold text-slate-800"
                      >
                        <span>{meta.etiqueta}</span>
                        <span className="font-mono font-normal text-slate-400">
                          {field}
                        </span>
                      </label>

                      {field === "alcaldia" ? (
                        <select
                          id={`val-${field}`}
                          required
                          value={values[field] ?? ""}
                          onChange={(e) =>
                            handleFieldChange(field, e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                        >
                          <option value="">Selecciona una alcaldía...</option>
                          {ALCALDIAS_CDMX.map((alc) => (
                            <option key={alc} value={alc}>
                              {alc}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={`val-${field}`}
                          type="text"
                          required
                          value={values[field] ?? ""}
                          onChange={(e) =>
                            handleFieldChange(field, e.target.value)
                          }
                          placeholder={`Ej. ${meta.ejemplo}`}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {pendingGeoMismatch && !pendingGeoMismatch.coincide && (
            <GeoMismatchAlert
              validacion={pendingGeoMismatch}
              isApplying={isSubmitting}
              confirmLabel={`Confirmar Alcaldía ${pendingGeoMismatch.alcaldia_sugerida} y redactar folio`}
              onConfirmSuggested={(sugerida) => {
                const updatedValues = { ...values, alcaldia: sugerida };
                setValues(updatedValues);
                onConfirmSuggestedAlcaldia(sugerida, updatedValues);
              }}
              onKeepOriginal={() => onOverrideAndDraft(values)}
            />
          )}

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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Volver al paso 1</span>
            </button>

            <button
              type="submit"
              disabled={!allMissingFilled || isSubmitting}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Actualizando ruta y redactando folio</span>
                </>
              ) : (
                <>
                  <span>Validar y redactar folio</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Reference summary column */}
        <aside className="lg:col-span-5 space-y-4 lg:border-l lg:border-slate-200 lg:pl-8">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <MapPin className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
              <span>Estado de los 4 campos de ubicación</span>
            </div>
            <p className="text-xs text-slate-500">
              Al guardar, actualizamos el enrutamiento con tu alcaldía y
              redactamos el mensaje formal de máximo 60 palabras.
            </p>
          </div>

          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {TODOS_DATOS_UBICACION.map((campo) => {
              const isMissing = faltantes.includes(campo);
              const filledNow = (values[campo] ?? "").trim().length > 0;
              return (
                <div
                  key={campo}
                  className="py-2.5 flex items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      {DATOS_UBICACION_META[campo].etiqueta}
                    </div>
                    <div className="font-mono text-slate-400">{campo}</div>
                  </div>
                  <span
                    className={
                      !isMissing
                        ? "text-emerald-700 font-medium whitespace-nowrap"
                        : filledNow
                          ? "text-teal-700 font-medium whitespace-nowrap"
                          : "text-amber-700 font-medium whitespace-nowrap"
                    }
                  >
                    {!isMissing
                      ? "Detectado"
                      : filledNow
                        ? "Capturado"
                        : "Pendiente"}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-500">Reporte original</div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {reporte.textoOriginal}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
