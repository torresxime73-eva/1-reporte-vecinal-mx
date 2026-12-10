import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_CATEGORIAS = [
  "Agua y drenaje",
  "Alumbrado público",
  "Baches y vía pública",
  "Árboles y residuos",
] as const;

const VALID_URGENCIAS = ["Baja", "Media", "Alta"] as const;

const VALID_DATOS_FALTANTES = [
  "calle",
  "entre_calles",
  "colonia",
  "alcaldia",
] as const;

type Categoria = (typeof VALID_CATEGORIAS)[number];
type Urgencia = (typeof VALID_URGENCIAS)[number];
type DatoFaltante = (typeof VALID_DATOS_FALTANTES)[number];

interface ClasificacionReporte {
  categoria: Categoria;
  urgencia: Urgencia;
  resumen_tecnico: string;
  datos_faltantes: DatoFaltante[];
}

const VALID_CANALES = ["SUAC", "WhatsApp Locatel"] as const;
type CanalPrincipal = (typeof VALID_CANALES)[number];

interface ValidacionGeografica {
  coincide: boolean;
  colonia_detectada: string;
  alcaldia_ingresada: string;
  alcaldia_sugerida: string;
  mensaje_alerta: string;
}

interface EnrutamientoInstitucional {
  dependencia: string;
  canal_principal: CanalPrincipal;
  nota_canalizacion: string;
  validacion_geografica: ValidacionGeografica;
}

interface RedaccionFolio {
  asunto_corto: string;
  mensaje_formal: string;
  conteo_palabras: number;
}

const SYSTEM_INSTRUCTION = `Eres el Agente Clasificador de ReporteVecinal MX (CDMX).
Analiza el reporte ciudadano recibido y devuelve ÚNICAMENTE un objeto JSON válido con exactamente estos cuatro campos:

1. "categoria": Debe ser exactamente una de estas cuatro opciones:
   - "Agua y drenaje" (fugas de agua potable, drenaje tapado, aguas negras, socavones por fuga, coladeras/registros de drenaje sin tapa o azolvados, falta de suministro).
   - "Alumbrado público" (luminarias apagadas, postes de luz dañados o caídos, cables de alumbrado colgando, circuitos apagados en parque o calle).
   - "Baches y vía pública" (baches, pavimento dañado, banquetas rotas, guarniciones, topes, señalización vial o semáforos dañados, hundimientos viales).
   - "Árboles y residuos" (árboles caídos o inclinados con riesgo, poda urgente por cables/visibilidad, ramas caídas, tiraderos clandestinos, basura acumulada, escombro o cascajo).

2. "urgencia": Evalúa estrictamente según riesgo vial y/o sanitario:
   - "Alta": Riesgo vial o sanitario inminente (fuga abundante de agua o aguas negras, coladera abierta sin tapa, bache profundo o socavón en vía primaria/rápida, árbol caído o a punto de caer sobre vía/cables, apagón total en vialidad principal o cruce peligroso, foco de infección grave).
   - "Media": Afectación moderada a la movilidad, iluminación o salubridad sin peligro inmediato de accidente grave (bache en calle secundaria, 1 o 2 luminarias fundidas, fuga menor, acumulación de basura o ramas obstruyendo parcialmente la banqueta).
   - "Baja": Mantenimiento preventivo o incidencia menor sin riesgo vial ni sanitario inmediato (poda estética, hojarasca, barrido, desgaste leve de pavimento o luminaria parpadeando).

3. "resumen_tecnico": Una sola línea clara, objetiva y en tono operativo municipal (máximo 140 caracteres, sin saltos de línea, sin comillas innecesarias).

4. "datos_faltantes": Arreglo con los datos de ubicación que NO aparecen explícitamente en el texto del reporte, eligiendo únicamente entre:
   - "calle" (si falta el nombre de la calle, avenida, calzada o eje vial)
   - "entre_calles" (si faltan las calles transversales, esquina o referencia de cruce)
   - "colonia" (si falta el nombre de la colonia, pueblo o barrio)
   - "alcaldia" (si no se menciona explícitamente alguna de las 16 alcaldías de la CDMX: Álvaro Obregón, Azcapotzalco, Benito Juárez, Coyoacán, Cuajimalpa de Morelos, Cuauhtémoc, Gustavo A. Madero, Iztacalco, Iztapalapa, La Magdalena Contreras, Miguel Hidalgo, Milpa Alta, Tláhuac, Tlalpan, Venustiano Carranza, Xochimilco).
   Si todos los datos están presentes explícitamente, devuelve una lista vacía []. No infieras ni asumas una alcaldía o colonia si el ciudadano no la escribió. Mantén el orden: calle, entre_calles, colonia, alcaldia.`;

const ROUTER_SYSTEM_INSTRUCTION = `Eres el Agente Enrutador Institucional de ReporteVecinal MX (CDMX).
Recibes el dictamen del Agente Clasificador y el contexto del reporte ciudadano. Devuelve ÚNICAMENTE un JSON válido con:

1. "dependencia": Asigna la dependencia responsable en la Ciudad de México siguiendo estrictamente estas competencias:
   - "SACMEX": Para todos los reportes de "Agua y drenaje" (fugas de agua potable, drenaje, aguas negras, desazolve, coladeras de red hidráulica).
   - "SOBSE": Para "Baches y vía pública" o "Alumbrado público" cuando ocurren en vías primarias, ejes viales, calzadas principales, Periférico, Viaducto, Circuito Interior o Av. Insurgentes / Reforma / Tlalpan / Zaragoza / Revolución.
   - "Alcaldía <Nombre>" (por ejemplo "Alcaldía Cuauhtémoc", "Alcaldía Benito Juárez", "Alcaldía Coyoacán", etc.) o "Alcaldía correspondiente" si aún no se especifica la alcaldía en el reporte: Para "Baches y vía pública" en calles secundarias/locales, "Alumbrado público" en calles locales o parques vecinales, y para "Árboles y residuos" (poda, ramas, árboles caídos, basura o limpia vecinal).

2. "canal_principal": Elige exactamente uno entre "SUAC" o "WhatsApp Locatel":
   - Usa "WhatsApp Locatel" cuando la urgencia sea "Alta" o requiera canalización inmediata 24/7 con operadora para atención urgente (fugas graves, aguas negras, coladeras abiertas, árbol caído sobre cables o vialidad).
   - Usa "SUAC" cuando la urgencia sea "Media" o "Baja" y convenga registrar solicitud formal con seguimiento web de folio ciudadano.

3. "nota_canalizacion": Nota breve, clara y accionable de 1 a 2 oraciones (máximo 180 caracteres) indicando la competencia de la dependencia asignada y la recomendación operativa para el vecino.

4. "validacion_geografica": Verifica rigurosamente la geografía real de la Ciudad de México comparando la colonia/barrio/pueblo con la alcaldía ingresada (tanto si vienen en el texto original como en los datos confirmados por el vecino):
   - Si AMBAS (colonia y alcaldía) están presentes: verifica si esa colonia pertenece realmente a esa alcaldía en la CDMX.
     * Ejemplos de verificación: Roma Norte, Roma Sur, Condesa, Hipódromo, Juárez, Doctores, Centro, Obrera, Santa María la Ribera → Cuauhtémoc; Narvarte, Del Valle, Nápoles, San Pedro de los Pinos, Portales → Benito Juárez; Polanco, Anzures, Lomas de Chapultepec, Tacuba, Miguel Hidalgo → Miguel Hidalgo; Viaducto Piedad, Agrícola Oriental, Pantitlán (parte), Granjas México → Iztacalco; Santa Catarina, Del Carmen, Copilco, Pedregal de Santo Domingo → Coyoacán; San Ángel, Florida, Santa Fe (parte) → Álvaro Obregón; Lindavista, Tepeyac Insurgentes → Gustavo A. Madero; Jardín Balbuena, Moctezuma → Venustiano Carranza.
     * Si NO coinciden (por ejemplo, Roma Norte con Iztacalco, o Polanco con Coyoacán): devuelve "coincide": false, "colonia_detectada" con el nombre limpio de la colonia, "alcaldia_ingresada" con la alcaldía que escribió el vecino, "alcaldia_sugerida" con el nombre oficial exacto de la alcaldía correcta entre las 16 de la CDMX, y "mensaje_alerta" con un aviso breve y amigable (máx 160 caracteres) explicando la corrección sugerida para evitar rechazos en SUAC.
     * Si SÍ coinciden (o si la colonia existe legítimamente en esa alcaldía): devuelve "coincide": true, "colonia_detectada", "alcaldia_ingresada", "alcaldia_sugerida" igual a la alcaldía correcta, y "mensaje_alerta": "".
   - Si falta la colonia O falta la alcaldía (no es posible comparar ambas todavía): devuelve "coincide": true, llena los campos detectados que sí existan (o "" si faltan) y "mensaje_alerta": "".`;

const DRAFTER_SYSTEM_INSTRUCTION = `Eres el Agente Redactor de Folios de ReporteVecinal MX (CDMX).
Con la clasificación, el enrutamiento institucional y la ubicación completa del ciudadano, redacta un mensaje formal listo para copiar y pegar en el portal SUAC o WhatsApp Locatel.
Reglas obligatorias:
1. "mensaje_formal":
   - MÁXIMO 60 PALABRAS (idealmente entre 42 y 55 palabras, nunca excedas 60 palabras).
   - Tono formal, respetuoso, claro y directo en primera persona ciudadana.
   - Incluye explícitamente: la dependencia o atención solicitada, el problema reportado, la ubicación completa (calle, entre calles, colonia y alcaldía), el nivel de riesgo si aplica, y la solicitud de número de folio para seguimiento.
   - Sin marcadores como "[nombre]", sin saltos de línea innecesarios, listo para enviar tal cual.
2. "asunto_corto": Título breve de máximo 10 palabras para el campo de asunto del portal SUAC.`;

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function normalizeComparable(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^alcaldia\s+/i, "")
    .trim();
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function normalizeClassification(raw: unknown): ClasificacionReporte {
  if (!raw || typeof raw !== "object") {
    throw new Error("La respuesta del modelo no es un objeto JSON válido.");
  }

  const obj = raw as Record<string, unknown>;
  const categoria = obj.categoria;
  const urgencia = obj.urgencia;
  const resumenRaw = obj.resumen_tecnico;
  const faltantesRaw = obj.datos_faltantes;

  if (
    typeof categoria !== "string" ||
    !(VALID_CATEGORIAS as readonly string[]).includes(categoria)
  ) {
    throw new Error("Categoría fuera del catálogo autorizado de ReporteVecinal MX.");
  }

  if (
    typeof urgencia !== "string" ||
    !(VALID_URGENCIAS as readonly string[]).includes(urgencia)
  ) {
    throw new Error("Nivel de urgencia inválido en la clasificación.");
  }

  const resumen_tecnico =
    typeof resumenRaw === "string"
      ? resumenRaw.replace(/\s+/g, " ").trim()
      : "";

  if (!resumen_tecnico) {
    throw new Error("Falta el resumen técnico en la respuesta del modelo.");
  }

  const rawList = Array.isArray(faltantesRaw) ? faltantesRaw : [];
  const validSet = new Set<DatoFaltante>();
  for (const item of rawList) {
    if (
      typeof item === "string" &&
      (VALID_DATOS_FALTANTES as readonly string[]).includes(item)
    ) {
      validSet.add(item as DatoFaltante);
    }
  }

  const datos_faltantes = VALID_DATOS_FALTANTES.filter((field) =>
    validSet.has(field)
  );

  return {
    categoria: categoria as Categoria,
    urgencia: urgencia as Urgencia,
    resumen_tecnico,
    datos_faltantes,
  };
}

function normalizeRouting(raw: unknown): EnrutamientoInstitucional {
  if (!raw || typeof raw !== "object") {
    throw new Error("La respuesta del enrutador no es un objeto JSON válido.");
  }
  const obj = raw as Record<string, unknown>;
  const dependencia =
    typeof obj.dependencia === "string" ? obj.dependencia.trim() : "";
  const canal = obj.canal_principal;
  const nota =
    typeof obj.nota_canalizacion === "string"
      ? obj.nota_canalizacion.replace(/\s+/g, " ").trim()
      : "";

  if (!dependencia) {
    throw new Error("Falta la dependencia responsable en el enrutamiento.");
  }
  if (
    typeof canal !== "string" ||
    !(VALID_CANALES as readonly string[]).includes(canal)
  ) {
    throw new Error("Canal principal inválido en el enrutamiento.");
  }
  if (!nota) {
    throw new Error("Falta la nota de canalización.");
  }

  const rawGeo =
    obj.validacion_geografica && typeof obj.validacion_geografica === "object"
      ? (obj.validacion_geografica as Record<string, unknown>)
      : {};

  const colonia_detectada =
    typeof rawGeo.colonia_detectada === "string"
      ? rawGeo.colonia_detectada.trim()
      : "";
  const alcaldia_ingresada =
    typeof rawGeo.alcaldia_ingresada === "string"
      ? rawGeo.alcaldia_ingresada.trim()
      : "";
  const alcaldia_sugerida =
    typeof rawGeo.alcaldia_sugerida === "string"
      ? rawGeo.alcaldia_sugerida.trim()
      : "";
  const rawMensajeAlerta =
    typeof rawGeo.mensaje_alerta === "string"
      ? rawGeo.mensaje_alerta.replace(/\s+/g, " ").trim()
      : "";

  let coincide =
    typeof rawGeo.coincide === "boolean" ? rawGeo.coincide : true;

  // Prevent false-positive mismatch if both strings normalize to the same alcaldía or suggestion is empty
  if (
    !coincide &&
    (!alcaldia_sugerida ||
      !alcaldia_ingresada ||
      normalizeComparable(alcaldia_ingresada) ===
        normalizeComparable(alcaldia_sugerida))
  ) {
    coincide = true;
  }

  const mensaje_alerta = coincide
    ? ""
    : rawMensajeAlerta ||
      `La colonia ${colonia_detectada || "indicada"} pertenece a la alcaldía ${alcaldia_sugerida}, no a ${alcaldia_ingresada}.`;

  return {
    dependencia,
    canal_principal: canal as CanalPrincipal,
    nota_canalizacion: nota,
    validacion_geografica: {
      coincide,
      colonia_detectada,
      alcaldia_ingresada,
      alcaldia_sugerida,
      mensaje_alerta,
    },
  };
}

async function runWithTransientRetry<T>(fn: () => Promise<T>): Promise<T> {
  const maxAttempts = 2;
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isTransient =
        msg.includes("503") ||
        msg.includes("500") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("fetch failed");

      if (!isTransient || attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

async function classifyCitizenReport(
  texto: string
): Promise<ClasificacionReporte> {
  const ai = getGeminiClient();

  return runWithTransientRetry(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Reporte ciudadano:\n"""\n${texto.trim()}\n"""`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categoria: {
              type: Type.STRING,
              enum: [...VALID_CATEGORIAS],
              description: "Categoría municipal de la incidencia en CDMX.",
            },
            urgencia: {
              type: Type.STRING,
              enum: [...VALID_URGENCIAS],
              description: "Nivel de urgencia según riesgo vial o sanitario.",
            },
            resumen_tecnico: {
              type: Type.STRING,
              description: "Resumen técnico claro en una sola línea.",
            },
            datos_faltantes: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
                enum: [...VALID_DATOS_FALTANTES],
              },
              description:
                "Lista de datos de ubicación ausentes entre calle, entre_calles, colonia y alcaldia.",
            },
          },
          required: [
            "categoria",
            "urgencia",
            "resumen_tecnico",
            "datos_faltantes",
          ],
          propertyOrdering: [
            "categoria",
            "urgencia",
            "resumen_tecnico",
            "datos_faltantes",
          ],
        },
      },
    });

    const rawText = (response.text ?? "").trim();
    if (!rawText) {
      throw new Error("El modelo devolvió una respuesta vacía.");
    }

    const parsed = JSON.parse(rawText);
    return normalizeClassification(parsed);
  });
}

async function routeCitizenReport(
  texto: string,
  clasificacion: ClasificacionReporte,
  ubicacionExtra?: Record<string, string>
): Promise<EnrutamientoInstitucional> {
  const ai = getGeminiClient();
  const extraLines = ubicacionExtra
    ? Object.entries(ubicacionExtra)
        .filter(([, val]) => typeof val === "string" && val.trim().length > 0)
        .map(([k, v]) => `- ${k}: ${v.trim()}`)
        .join("\n")
    : "";

  const prompt = [
    "Salida del Agente Clasificador:",
    JSON.stringify(clasificacion, null, 2),
    "",
    "Reporte ciudadano original:",
    `"""\n${texto.trim()}\n"""`,
    extraLines ? `\nDatos de ubicación confirmados por el vecino:\n${extraLines}` : "",
  ].join("\n");

  return runWithTransientRetry(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction: ROUTER_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dependencia: {
              type: Type.STRING,
              description:
                "Dependencia responsable en CDMX: SACMEX, SOBSE o Alcaldía correspondiente.",
            },
            canal_principal: {
              type: Type.STRING,
              enum: [...VALID_CANALES],
              description: "Canal oficial recomendado: SUAC o WhatsApp Locatel.",
            },
            nota_canalizacion: {
              type: Type.STRING,
              description: "Nota breve de canalización institucional.",
            },
            validacion_geografica: {
              type: Type.OBJECT,
              description:
                "Validación geográfica CDMX entre colonia y alcaldía ingresada.",
              properties: {
                coincide: {
                  type: Type.BOOLEAN,
                  description:
                    "false si colonia y alcaldía están presentes y NO coinciden en la CDMX; true si coinciden o si falta alguno de los dos datos.",
                },
                colonia_detectada: {
                  type: Type.STRING,
                  description: "Nombre de la colonia detectada o cadena vacía.",
                },
                alcaldia_ingresada: {
                  type: Type.STRING,
                  description: "Alcaldía ingresada por el vecino o cadena vacía.",
                },
                alcaldia_sugerida: {
                  type: Type.STRING,
                  description:
                    "Nombre oficial correcto de la alcaldía en CDMX cuando no coincide (o cadena vacía).",
                },
                mensaje_alerta: {
                  type: Type.STRING,
                  description:
                    "Alerta breve y amigable sugiriendo la alcaldía correcta cuando coincide es false; cadena vacía cuando coincide es true.",
                },
              },
              required: [
                "coincide",
                "colonia_detectada",
                "alcaldia_ingresada",
                "alcaldia_sugerida",
                "mensaje_alerta",
              ],
              propertyOrdering: [
                "coincide",
                "colonia_detectada",
                "alcaldia_ingresada",
                "alcaldia_sugerida",
                "mensaje_alerta",
              ],
            },
          },
          required: [
            "dependencia",
            "canal_principal",
            "nota_canalizacion",
            "validacion_geografica",
          ],
          propertyOrdering: [
            "dependencia",
            "canal_principal",
            "nota_canalizacion",
            "validacion_geografica",
          ],
        },
      },
    });

    const rawText = (response.text ?? "").trim();
    if (!rawText) {
      throw new Error("El enrutador devolvió una respuesta vacía.");
    }
    return normalizeRouting(JSON.parse(rawText));
  });
}

async function draftFolioMessage(
  texto: string,
  clasificacion: ClasificacionReporte,
  enrutamiento: EnrutamientoInstitucional,
  ubicacionExtra?: Record<string, string>
): Promise<RedaccionFolio> {
  const ai = getGeminiClient();
  const extraLines = ubicacionExtra
    ? Object.entries(ubicacionExtra)
        .filter(([, val]) => typeof val === "string" && val.trim().length > 0)
        .map(([k, v]) => `- ${k}: ${v.trim()}`)
        .join("\n")
    : "";

  const basePrompt = [
    "Clasificación:",
    JSON.stringify(clasificacion, null, 2),
    "",
    "Enrutamiento institucional:",
    JSON.stringify(enrutamiento, null, 2),
    "",
    "Reporte ciudadano completo:",
    `"""\n${texto.trim()}\n"""`,
    extraLines ? `\nUbicación validada:\n${extraLines}` : "",
  ].join("\n");

  const generateDraft = async (extraInstruction?: string) => {
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: extraInstruction
        ? `${basePrompt}\n\nIMPORTANTE: ${extraInstruction}`
        : basePrompt,
      config: {
        systemInstruction: DRAFTER_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            asunto_corto: {
              type: Type.STRING,
              description: "Asunto breve para el formulario SUAC (máximo 10 palabras).",
            },
            mensaje_formal: {
              type: Type.STRING,
              description:
                "Mensaje formal ciudadano de máximo 60 palabras listo para copiar y pegar.",
            },
          },
          required: ["asunto_corto", "mensaje_formal"],
          propertyOrdering: ["asunto_corto", "mensaje_formal"],
        },
      },
    });

    const rawText = (response.text ?? "").trim();
    if (!rawText) {
      throw new Error("El redactor devolvió una respuesta vacía.");
    }
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    const asunto_corto =
      typeof parsed.asunto_corto === "string"
        ? parsed.asunto_corto.replace(/\s+/g, " ").trim()
        : clasificacion.categoria;
    const mensaje_formal =
      typeof parsed.mensaje_formal === "string"
        ? parsed.mensaje_formal.replace(/\s+/g, " ").trim()
        : "";

    if (!mensaje_formal) {
      throw new Error("El redactor no generó el mensaje formal.");
    }
    return {
      asunto_corto,
      mensaje_formal,
      conteo_palabras: countWords(mensaje_formal),
    };
  };

  return runWithTransientRetry(async () => {
    let draft = await generateDraft();
    if (draft.conteo_palabras > 60) {
      draft = await generateDraft(
        `Tu borrador anterior tuvo ${draft.conteo_palabras} palabras. Redúcelo estrictamente a entre 42 y 56 palabras sin perder calle, entre calles, colonia, alcaldía ni la solicitud de folio.`
      );
    }
    return draft;
  });
}

function mapApiError(error: unknown): { status: number; message: string } {
  const msg = error instanceof Error ? error.message : String(error);

  if (msg === "MISSING_API_KEY") {
    return {
      status: 503,
      message:
        "No se encontró GEMINI_API_KEY en el servidor. Configura la clave en Settings > Secrets para activar los agentes.",
    };
  }
  if (msg.includes("API_KEY_INVALID") || msg.includes("PERMISSION_DENIED") || msg.includes("403")) {
    return {
      status: 403,
      message:
        "La clave de Gemini API no es válida o no tiene permisos. Verifica tu clave en Settings > Secrets.",
    };
  }
  if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
    return {
      status: 429,
      message:
        "Se alcanzó el límite temporal de solicitudes de la API. Espera unos segundos e inténtalo nuevamente.",
    };
  }
  return {
    status: 502,
    message: `No se pudo completar la operación con el agente: ${msg}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/classify", async (req: Request, res: Response) => {
    const texto = typeof req.body?.texto === "string" ? req.body.texto.trim() : "";

    if (!texto) {
      res.status(400).json({
        error: "Ingresa el texto del reporte ciudadano antes de clasificar.",
      });
      return;
    }

    if (texto.length > 3000) {
      res.status(400).json({
        error: "El reporte excede el límite de 3,000 caracteres.",
      });
      return;
    }

    try {
      const result = await classifyCitizenReport(texto);
      res.json(result);
    } catch (error) {
      const { status, message } = mapApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/route", async (req: Request, res: Response) => {
    const texto = typeof req.body?.texto === "string" ? req.body.texto.trim() : "";
    const rawClasificacion = req.body?.clasificacion;
    const ubicacionExtra =
      req.body?.ubicacionComplementaria &&
      typeof req.body.ubicacionComplementaria === "object"
        ? (req.body.ubicacionComplementaria as Record<string, string>)
        : undefined;

    if (!texto) {
      res.status(400).json({
        error: "Se requiere el texto del reporte para el enrutamiento institucional.",
      });
      return;
    }

    let clasificacion: ClasificacionReporte;
    try {
      clasificacion = normalizeClassification(rawClasificacion);
    } catch (error) {
      res.status(400).json({
        error:
          error instanceof Error
            ? error.message
            : "Clasificación inválida para enrutar.",
      });
      return;
    }

    try {
      const enrutamiento = await routeCitizenReport(
        texto,
        clasificacion,
        ubicacionExtra
      );
      res.json(enrutamiento);
    } catch (error) {
      const { status, message } = mapApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/draft", async (req: Request, res: Response) => {
    const texto = typeof req.body?.texto === "string" ? req.body.texto.trim() : "";
    const rawClasificacion = req.body?.clasificacion;
    const rawEnrutamiento = req.body?.enrutamiento;
    const ubicacionExtra =
      req.body?.ubicacionCompleta &&
      typeof req.body.ubicacionCompleta === "object"
        ? (req.body.ubicacionCompleta as Record<string, string>)
        : undefined;

    if (!texto) {
      res.status(400).json({
        error: "Se requiere el texto del reporte para redactar el folio.",
      });
      return;
    }

    let clasificacion: ClasificacionReporte;
    let enrutamiento: EnrutamientoInstitucional;
    try {
      clasificacion = normalizeClassification(rawClasificacion);
      enrutamiento = normalizeRouting(rawEnrutamiento);
    } catch (error) {
      res.status(400).json({
        error:
          error instanceof Error
            ? error.message
            : "Datos de clasificación o enrutamiento inválidos.",
      });
      return;
    }

    try {
      const redaccion = await draftFolioMessage(
        texto,
        clasificacion,
        enrutamiento,
        ubicacionExtra
      );
      res.json(redaccion);
    } catch (error) {
      const { status, message } = mapApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/classify-batch", async (req: Request, res: Response) => {
    const rawList = Array.isArray(req.body?.textos) ? req.body.textos : null;
    if (!rawList || rawList.length === 0) {
      res.status(400).json({
        error: "Envía al menos un reporte ciudadano para procesar el lote.",
      });
      return;
    }

    const textos = rawList
      .map((item: unknown) => (typeof item === "string" ? item.trim() : ""))
      .filter((item: string) => item.length > 0)
      .slice(0, 12);

    if (textos.length === 0) {
      res.status(400).json({
        error: "No se encontraron reportes válidos en el lote enviado.",
      });
      return;
    }

    const results: Array<{
      index: number;
      texto: string;
      resultado: ClasificacionReporte | null;
      error?: string;
    }> = new Array(textos.length);

    let cursor = 0;
    const concurrency = Math.min(3, textos.length);

    async function worker() {
      while (cursor < textos.length) {
        const currentIndex = cursor++;
        const texto = textos[currentIndex];
        try {
          const resultado = await classifyCitizenReport(texto);
          results[currentIndex] = { index: currentIndex, texto, resultado };
        } catch (error) {
          const { message } = mapApiError(error);
          results[currentIndex] = {
            index: currentIndex,
            texto,
            resultado: null,
            error: message,
          };
        }
      }
    }

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    res.json({ items: results });
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`ReporteVecinal MX servidor activo en http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Error al iniciar el servidor:", err);
  process.exit(1);
});
