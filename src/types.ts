export type CategoriaReporte =
  | "Agua y drenaje"
  | "Alumbrado público"
  | "Baches y vía pública"
  | "Árboles y residuos";

export type NivelUrgencia = "Baja" | "Media" | "Alta";

export type DatoUbicacionFaltante =
  | "calle"
  | "entre_calles"
  | "colonia"
  | "alcaldia";

/** Exact JSON contract returned by the ReporteVecinal MX CDMX classifier */
export interface ClasificacionJSON {
  categoria: CategoriaReporte;
  urgencia: NivelUrgencia;
  resumen_tecnico: string;
  datos_faltantes: DatoUbicacionFaltante[];
}

export type CanalPrincipal = "SUAC" | "WhatsApp Locatel";

export interface ValidacionGeografica {
  coincide: boolean;
  colonia_detectada: string;
  alcaldia_ingresada: string;
  alcaldia_sugerida: string;
  mensaje_alerta: string;
}

/** Output from Agente Enrutador Institucional */
export interface EnrutamientoJSON {
  dependencia: string;
  canal_principal: CanalPrincipal;
  nota_canalizacion: string;
  validacion_geografica: ValidacionGeografica;
}

/** Output from Agente Redactor de Folios */
export interface RedaccionFolioJSON {
  asunto_corto: string;
  mensaje_formal: string;
  conteo_palabras: number;
}

export type ChecklistFolio = [boolean, boolean, boolean];

export interface ReporteHistorial {
  id: string;
  folio: string;
  creadoEn: string;
  textoOriginal: string;
  clasificacion: ClasificacionJSON;
  enrutamiento?: EnrutamientoJSON;
  redaccion?: RedaccionFolioJSON;
  folioSuacOficial?: string;
  checklistFolio?: ChecklistFolio;
}

export interface BatchItemResult {
  index: number;
  texto: string;
  resultado: ClasificacionJSON | null;
  error?: string;
}

export type ActiveSection = "clasificador" | "lote" | "historial" | "esquema";
