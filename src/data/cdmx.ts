import type {
  CategoriaReporte,
  DatoUbicacionFaltante,
  NivelUrgencia,
} from "../types";

export const CATEGORIAS_CATALOGO: Array<{
  nombre: CategoriaReporte;
  dependencia: string;
  alcance: string;
}> = [
  {
    nombre: "Agua y drenaje",
    dependencia: "SEGIAGUA / SACMEX",
    alcance:
      "Fugas de agua potable, drenaje obstruido, brote de aguas negras, coladeras sin tapa y desazolve.",
  },
  {
    nombre: "Alumbrado público",
    dependencia: "SOBSE / Servicios Urbanos",
    alcance:
      "Luminarias apagadas o intermitentes, circuitos completos sin energía, postes dañados y cableado caído.",
  },
  {
    nombre: "Baches y vía pública",
    dependencia: "SOBSE / Obras Alcaldía",
    alcance:
      "Baches, socavones viales, banquetas fracturadas, guarniciones, topes y daños en carpeta asfáltica.",
  },
  {
    nombre: "Árboles y residuos",
    dependencia: "SEDEMA / Limpia",
    alcance:
      "Árboles caídos o con riesgo de desplome, ramas sobre cables, poda urgente, cascajo y tiraderos clandestinos.",
  },
];

export const URGENCIA_CRITERIOS: Array<{
  nivel: NivelUrgencia;
  criterio: string;
  tiempoObjetivo: string;
}> = [
  {
    nivel: "Alta",
    criterio:
      "Riesgo vial o sanitario inminente: fuga abundante, aguas negras, coladera abierta, socavón en vía primaria, árbol caído sobre arroyo o apagón en cruce peligroso.",
    tiempoObjetivo: "Atención inmediata (0–6 h)",
  },
  {
    nivel: "Media",
    criterio:
      "Afectación moderada al tránsito, visibilidad o salubridad sin peligro inmediato de siniestro mayor: bache en calle local, luminarias aisladas o acumulación de residuos.",
    tiempoObjetivo: "Despacho programado (24–72 h)",
  },
  {
    nivel: "Baja",
    criterio:
      "Mantenimiento preventivo o molestia menor sin riesgo vial ni sanitario: poda estética, hojarasca, desgaste leve o solicitud de barrido.",
    tiempoObjetivo: "Ruta ordinaria (3–7 días)",
  },
];

export const DATOS_UBICACION_META: Record<
  DatoUbicacionFaltante,
  { etiqueta: string; ejemplo: string }
> = {
  calle: {
    etiqueta: "Calle o avenida",
    ejemplo: "Av. Insurgentes Sur 420",
  },
  entre_calles: {
    etiqueta: "Entre calles / esquina",
    ejemplo: "Entre Chiapas y Quintana Roo",
  },
  colonia: {
    etiqueta: "Colonia o barrio",
    ejemplo: "Col. Roma Norte",
  },
  alcaldia: {
    etiqueta: "Alcaldía CDMX",
    ejemplo: "Cuauhtémoc",
  },
};

export const TODOS_DATOS_UBICACION: DatoUbicacionFaltante[] = [
  "calle",
  "entre_calles",
  "colonia",
  "alcaldia",
];

export const ALCALDIAS_CDMX = [
  "Álvaro Obregón",
  "Azcapotzalco",
  "Benito Juárez",
  "Coyoacán",
  "Cuajimalpa de Morelos",
  "Cuauhtémoc",
  "Gustavo A. Madero",
  "Iztacalco",
  "Iztapalapa",
  "La Magdalena Contreras",
  "Miguel Hidalgo",
  "Milpa Alta",
  "Tláhuac",
  "Tlalpan",
  "Venustiano Carranza",
  "Xochimilco",
] as const;

export interface EjemploReporte {
  id: string;
  titulo: string;
  resumenCorto: string;
  texto: string;
}

export const EJEMPLOS_REPORTES_CDMX: EjemploReporte[] = [
  {
    id: "fuga-roma",
    titulo: "Fuga de agua potable",
    resumenCorto: "Sin entre calles ni alcaldía",
    texto:
      "Buenas tardes, desde la madrugada hay una fuga muy fuerte de agua limpia brotando del pavimento sobre calle Orizaba en la colonia Roma Norte. Ya se inundó medio carril y los coches pasan salpicando.",
  },
  {
    id: "bache-periferico",
    titulo: "Coladera sin tapa y bache",
    resumenCorto: "Ubicación completa",
    texto:
      "Urgente: hay una coladera abierta sin tapa junto a un bache enorme en el carril de baja de Calzada de Tlalpan, entre calle Coruña y Viaducto Miguel Alemán, colonia Viaducto Piedad, alcaldía Iztacalco. Dos motos casi se caen.",
  },
  {
    id: "alumbrado-narvarte",
    titulo: "Luminarias apagadas",
    resumenCorto: "Falta calle exacta",
    texto:
      "Llevamos cuatro noches completamente a oscuras en el parque y las banquetas de la colonia Narvarte Poniente en Benito Juárez, no prenden al menos cinco lámparas seguidas.",
  },
  {
    id: "arbol-coyoacan",
    titulo: "Rama seca y hojarasca",
    resumenCorto: "Riesgo bajo · falta alcaldía",
    texto:
      "Solicito poda preventiva de ramas bajas y retiro de hojarasca acumulada frente al número 84 de calle Francisco Sosa, entre Tres Cruces y Salvador Novo, barrio de Santa Catarina.",
  },
  {
    id: "mismatch-roma-iztacalco",
    titulo: "Bache en Roma Norte (alcaldía errónea)",
    resumenCorto: "Prueba validación geográfica",
    texto:
      "Reporto un bache profundo que ya ponchó dos llantas en calle Colima, entre Orizaba y Córdoba, colonia Roma Norte, alcaldía Iztacalco.",
  },
];

export const EJEMPLO_LOTE_TEXTO = `Hay una fuga de aguas negras saliéndose de la alcantarilla en Av. Revolución entre Calle 4 y Calle 6, San Pedro de los Pinos, Benito Juárez, el olor es insoportable.

En mi cuadra en Iztapalapa se fundieron dos lámparas de la banqueta y está muy oscuro en la noche.

Se cayó una rama grande de un fresno sobre los cables de luz en Av. Universidad esquina con Miguel Ángel de Quevedo, Coyoacán, bloquea el paso peatonal.

Bache mediano en calle Mérida entre Puebla y Durango, colonia Roma Norte, alcaldía Cuauhtémoc.`;
