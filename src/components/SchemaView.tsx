import {
  ALCALDIAS_CDMX,
  CATEGORIAS_CATALOGO,
  DATOS_UBICACION_META,
  TODOS_DATOS_UBICACION,
  URGENCIA_CRITERIOS,
} from "../data/cdmx";
import { JsonCodeBlock } from "./JsonCodeBlock";
import { UrgencyLabel } from "./UrgencyLabel";
import type { ClasificacionJSON } from "../types";

const SAMPLE_CONTRACT: ClasificacionJSON = {
  categoria: "Agua y drenaje",
  urgencia: "Alta",
  resumen_tecnico:
    "Fuga abundante de agua potable sobre arroyo vehicular con encharcamiento en carril de circulación.",
  datos_faltantes: ["entre_calles", "alcaldia"],
};

export function SchemaView() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Arquitectura de 3 agentes y esquema JSON
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Flujo encadenado de ReporteVecinal MX (CDMX): Agente Clasificador,
          Agente Enrutador Institucional, validación ciudadana y Agente Redactor
          de Folios.
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Cadena de 3 agentes institucionales
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-slate-200 pt-4 text-xs">
          <div className="space-y-1.5">
            <div className="font-mono font-semibold text-teal-700">
              01 · Agente Clasificador
            </div>
            <div className="text-sm font-semibold text-slate-900">
              Dictamen técnico JSON
            </div>
            <p className="text-slate-600 leading-relaxed">
              Clasifica en 4 categorías CDMX, evalúa urgencia por riesgo vial o
              sanitario, redacta resumen de 1 línea y audita los 4 campos de
              ubicación.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-mono font-semibold text-teal-700">
              02 · Agente Enrutador Institucional
            </div>
            <div className="text-sm font-semibold text-slate-900">
              Dependencia y canal oficial
            </div>
            <p className="text-slate-600 leading-relaxed">
              Asigna automáticamente SACMEX, SOBSE o Alcaldía correspondiente,
              define el canal principal (SUAC o WhatsApp Locatel) y emite nota
              de canalización.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-mono font-semibold text-teal-700">
              03 · Agente Redactor de Folios
            </div>
            <div className="text-sm font-semibold text-slate-900">
              Mensaje formal de ≤ 60 palabras
            </div>
            <p className="text-slate-600 leading-relaxed">
              Tras validar cualquier dato faltante, genera un texto formal listo
              para copiar en el portal SUAC o enviar por WhatsApp a Locatel (55
              5658 1111).
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Estructura JSON de respuesta
          </h2>
          <span className="text-xs text-slate-500">
            4 claves obligatorias · Sin campos adicionales
          </span>
        </div>

        <JsonCodeBlock
          data={SAMPLE_CONTRACT}
          filename="esquema-reportevecinal-cdmx.json"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Clave JSON</th>
                <th className="py-2.5 px-4 font-medium">Tipo</th>
                <th className="py-2.5 pl-4 font-medium">Regla de validación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-3 pr-4 font-mono text-xs text-slate-900">
                  categoria
                </td>
                <td className="py-3 px-4 font-mono text-xs text-slate-600">
                  string (enum)
                </td>
                <td className="py-3 pl-4 text-slate-700">
                  Agua y drenaje, Alumbrado público, Baches y vía pública, o
                  Árboles y residuos.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono text-xs text-slate-900">
                  urgencia
                </td>
                <td className="py-3 px-4 font-mono text-xs text-slate-600">
                  string (enum)
                </td>
                <td className="py-3 pl-4 text-slate-700">
                  Baja, Media o Alta evaluada según riesgo vial o sanitario.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono text-xs text-slate-900">
                  resumen_tecnico
                </td>
                <td className="py-3 px-4 font-mono text-xs text-slate-600">
                  string
                </td>
                <td className="py-3 pl-4 text-slate-700">
                  1 línea clara, objetiva y en lenguaje técnico municipal.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono text-xs text-slate-900">
                  datos_faltantes
                </td>
                <td className="py-3 px-4 font-mono text-xs text-slate-600">
                  string[]
                </td>
                <td className="py-3 pl-4 text-slate-700">
                  Subconjunto de: calle, entre_calles, colonia, alcaldia. Vacío
                  si el reporte incluye los cuatro datos explícitamente.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900">
            Catálogo de categorías CDMX
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Asignación de rubro y dependencia de atención
          </p>
          <div className="mt-4 divide-y divide-slate-200 flex-1">
            {CATEGORIAS_CATALOGO.map((cat) => (
              <div key={cat.nombre} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm font-semibold text-slate-900">
                    {cat.nombre}
                  </span>
                  <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                    {cat.dependencia}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {cat.alcance}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900">
            Matriz de urgencia vial y sanitaria
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Criterios operativos de priorización
          </p>
          <div className="mt-4 divide-y divide-slate-200 flex-1">
            {URGENCIA_CRITERIOS.map((item) => (
              <div key={item.nivel} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-4">
                  <UrgencyLabel nivel={item.nivel} />
                  <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
                    {item.tiempoObjetivo}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  {item.criterio}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Validación de ubicación obligatoria
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Campos auditados en cada reporte ciudadano y cobertura territorial
            CDMX
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-b border-slate-200 py-4">
          {TODOS_DATOS_UBICACION.map((key) => (
            <div key={key} className="space-y-1">
              <div className="font-mono text-xs font-medium text-teal-700">
                {key}
              </div>
              <div className="text-sm font-medium text-slate-900">
                {DATOS_UBICACION_META[key].etiqueta}
              </div>
              <div className="text-xs text-slate-500">
                Ej. {DATOS_UBICACION_META[key].ejemplo}
              </div>
            </div>
          ))}
        </div>

        <div>
          <div className="text-xs font-medium text-slate-600 mb-2.5">
            16 alcaldías reconocidas de la Ciudad de México
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1.5 text-xs text-slate-700">
            {ALCALDIAS_CDMX.map((alcaldia) => (
              <div key={alcaldia} className="truncate">
                {alcaldia}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
