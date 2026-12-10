import type {
  ClasificacionJSON,
  DatoUbicacionFaltante,
  ReporteHistorial,
} from "../types";
import { DATOS_UBICACION_META } from "../data/cdmx";

const STORAGE_KEY = "reportevecinal_cdmx_historial_v1";

export function loadHistorial(): ReporteHistorial[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveHistorial(items: ReporteHistorial[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function generateFolio(existingCount: number): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const seq = String(existingCount + 1).padStart(4, "0");
  return `RV-${yy}${mm}${dd}-${seq}`;
}

export function formatShortDate(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return iso;
  }
}

export function buildMissingDataMessage(
  faltantes: DatoUbicacionFaltante[]
): string {
  if (faltantes.length === 0) return "";
  const etiquetas = faltantes.map((f) =>
    DATOS_UBICACION_META[f].etiqueta.toLowerCase()
  );
  const joined =
    etiquetas.length === 1
      ? etiquetas[0]
      : `${etiquetas.slice(0, -1).join(", ")} y ${etiquetas[etiquetas.length - 1]}`;
  return `Hola, recibimos tu reporte en ReporteVecinal MX (CDMX). Para canalizarlo a la dependencia correspondiente, compártenos por favor: ${joined}.`;
}

export function downloadFile(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export const SUAC_PORTAL_URL = "https://atencionciudadana.cdmx.gob.mx/";
export const LOCATEL_WHATSAPP_NUMBER = "525556581111";

export function buildLocatelWhatsAppUrl(message: string): string {
  return `https://wa.me/${LOCATEL_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    message.trim()
  )}`;
}

export function exportHistorialAsCsv(items: ReporteHistorial[]): void {
  const headers = [
    "folio_local",
    "folio_suac",
    "fecha",
    "categoria",
    "urgencia",
    "dependencia",
    "canal_principal",
    "resumen_tecnico",
    "datos_faltantes",
    "mensaje_formal",
    "reporte_original",
  ];
  const escapeCsv = (value: string) =>
    `"${value.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;

  const rows = items.map((item) => [
    escapeCsv(item.folio),
    escapeCsv(item.folioSuacOficial ?? ""),
    escapeCsv(item.creadoEn),
    escapeCsv(item.clasificacion.categoria),
    escapeCsv(item.clasificacion.urgencia),
    escapeCsv(item.enrutamiento?.dependencia ?? ""),
    escapeCsv(item.enrutamiento?.canal_principal ?? ""),
    escapeCsv(item.clasificacion.resumen_tecnico),
    escapeCsv(item.clasificacion.datos_faltantes.join("|")),
    escapeCsv(item.redaccion?.mensaje_formal ?? ""),
    escapeCsv(item.textoOriginal),
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  downloadFile(
    csv,
    `reportevecinal-cdmx-historial-${new Date().toISOString().slice(0, 10)}.csv`,
    "text/csv;charset=utf-8;"
  );
}

export function exportJsonPayload(
  payload: unknown,
  filename: string
): void {
  downloadFile(
    JSON.stringify(payload, null, 2),
    filename,
    "application/json;charset=utf-8;"
  );
}
