import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import type { NivelUrgencia } from "../types";

interface UrgencyLabelProps {
  nivel: NivelUrgencia;
  showDescriptor?: boolean;
}

const URGENCY_STYLES: Record<
  NivelUrgencia,
  {
    textClass: string;
    iconClass: string;
    descriptor: string;
  }
> = {
  Alta: {
    textClass: "text-red-700",
    iconClass: "text-red-600",
    descriptor: "Riesgo vial o sanitario inminente",
  },
  Media: {
    textClass: "text-amber-700",
    iconClass: "text-amber-600",
    descriptor: "Afectación moderada",
  },
  Baja: {
    textClass: "text-emerald-700",
    iconClass: "text-emerald-600",
    descriptor: "Mantenimiento preventivo",
  },
};

export function UrgencyLabel({
  nivel,
  showDescriptor = false,
}: UrgencyLabelProps) {
  const style = URGENCY_STYLES[nivel];
  const Icon =
    nivel === "Alta"
      ? AlertTriangle
      : nivel === "Media"
        ? Clock
        : CheckCircle2;

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Icon className={`w-4 h-4 shrink-0 ${style.iconClass}`} aria-hidden="true" />
      <span className={`text-sm font-semibold ${style.textClass}`}>
        {nivel}
      </span>
      {showDescriptor && (
        <>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-600 font-normal">
            {style.descriptor}
          </span>
        </>
      )}
    </span>
  );
}
