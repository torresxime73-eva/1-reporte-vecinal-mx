import { AlertTriangle, Check, Loader2 } from "lucide-react";
import type { ValidacionGeografica } from "../types";

interface GeoMismatchAlertProps {
  validacion: ValidacionGeografica;
  isApplying: boolean;
  confirmLabel?: string;
  onConfirmSuggested: (alcaldiaSugerida: string) => void;
  onKeepOriginal?: () => void;
}

export function GeoMismatchAlert({
  validacion,
  isApplying,
  confirmLabel,
  onConfirmSuggested,
  onKeepOriginal,
}: GeoMismatchAlertProps) {
  if (validacion.coincide || !validacion.alcaldia_sugerida) {
    return null;
  }

  const buttonText =
    confirmLabel ?? `Usar Alcaldía ${validacion.alcaldia_sugerida}`;

  return (
    <div
      role="alert"
      className="rounded-lg border border-amber-300 bg-amber-50/80 p-4 space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-sm font-semibold text-amber-950">
              Verifica la alcaldía de tu colonia
            </p>
            {validacion.colonia_detectada && (
              <span className="text-xs text-amber-800">
                {validacion.colonia_detectada} · {validacion.alcaldia_ingresada}{" "}
                → {validacion.alcaldia_sugerida}
              </span>
            )}
          </div>
          <p className="text-xs text-amber-900 leading-relaxed">
            {validacion.mensaje_alerta}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pl-6">
        <button
          type="button"
          disabled={isApplying}
          onClick={() => onConfirmSuggested(validacion.alcaldia_sugerida)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          {isApplying ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Actualizando alcaldía</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{buttonText}</span>
            </>
          )}
        </button>

        {onKeepOriginal && (
          <button
            type="button"
            disabled={isApplying}
            onClick={onKeepOriginal}
            className="px-3 py-2 text-xs font-medium text-amber-900 hover:text-amber-950 hover:bg-amber-100/80 rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            Mantener {validacion.alcaldia_ingresada}
          </button>
        )}
      </div>
    </div>
  );
}
