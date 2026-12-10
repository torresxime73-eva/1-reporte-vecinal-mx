import { useMemo, useState } from "react";
import {
  Download,
  ExternalLink,
  Search,
  Trash2,
} from "lucide-react";
import type {
  CategoriaReporte,
  NivelUrgencia,
  ReporteHistorial,
} from "../types";
import { CATEGORIAS_CATALOGO } from "../data/cdmx";
import {
  exportHistorialAsCsv,
  exportJsonPayload,
  formatShortDate,
} from "../lib/storage";
import { JsonCodeBlock } from "./JsonCodeBlock";
import { UrgencyLabel } from "./UrgencyLabel";

interface HistoryViewProps {
  items: ReporteHistorial[];
  onInspectInClassifier: (item: ReporteHistorial) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onGoToClassifier: () => void;
}

export function HistoryView({
  items,
  onInspectInClassifier,
  onDeleteItem,
  onClearAll,
  onGoToClassifier,
}: HistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState<NivelUrgencia | "Todas">(
    "Todas"
  );
  const [categoryFilter, setCategoryFilter] = useState<
    CategoriaReporte | "Todas"
  >("Todas");
  const [selectedId, setSelectedId] = useState<string | null>(
    items[0]?.id ?? null
  );
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (
        urgencyFilter !== "Todas" &&
        item.clasificacion.urgencia !== urgencyFilter
      ) {
        return false;
      }
      if (
        categoryFilter !== "Todas" &&
        item.clasificacion.categoria !== categoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.folio.toLowerCase().includes(q) ||
        item.textoOriginal.toLowerCase().includes(q) ||
        item.clasificacion.resumen_tecnico.toLowerCase().includes(q) ||
        item.clasificacion.categoria.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, urgencyFilter, categoryFilter]);

  const selectedItem =
    filteredItems.find((item) => item.id === selectedId) ??
    filteredItems[0] ??
    null;

  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Historial de folios
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Registro local de reportes ciudadanos clasificados en este equipo.
          </p>
        </div>

        <section className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-base font-semibold text-slate-900">
              Aún no hay reportes clasificados
            </h2>
            <p className="text-sm text-slate-600">
              Cada reporte procesado en el clasificador individual o en lote se
              guarda aquí para consulta rápida, filtrado y exportación JSON/CSV.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToClassifier}
            className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Clasificar primer reporte
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Historial de folios
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            <span className="font-mono tabular-nums text-slate-900 font-medium">
              {items.length}
            </span>{" "}
            {items.length === 1
              ? "reporte guardado localmente"
              : "reportes guardados localmente"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportJsonPayload(
                filteredItems.map((i) => i.clasificacion),
                `reportevecinal-cdmx-${new Date().toISOString().slice(0, 10)}.json`
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar JSON</span>
          </button>

          <button
            type="button"
            onClick={() => exportHistorialAsCsv(filteredItems)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar CSV</span>
          </button>

          {confirmClear ? (
            <div className="inline-flex items-center gap-2 pl-2">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="px-3 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Confirmar borrado
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 rounded-lg hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Vaciar historial</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por folio, calle, colonia o resumen técnico..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filtrar por categoría"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as CategoriaReporte | "Todas")
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-teal-700"
          >
            <option value="Todas">Todas las categorías</option>
            {CATEGORIAS_CATALOGO.map((cat) => (
              <option key={cat.nombre} value={cat.nombre}>
                {cat.nombre}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Filtrar por urgencia"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          >
            {(["Todas", "Alta", "Media", "Baja"] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setUrgencyFilter(level)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  urgencyFilter === level
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Table */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              Ningún reporte coincide con los filtros actuales.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 pl-4 pr-3 font-medium">Folio</th>
                    <th className="py-3 px-3 font-medium">Categoría</th>
                    <th className="py-3 px-3 font-medium">Urgencia</th>
                    <th className="py-3 px-3 font-medium">Faltantes</th>
                    <th className="py-3 pl-3 pr-4 font-medium text-right">
                      Fecha
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredItems.map((item) => {
                    const isSelected = selectedItem?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? "bg-teal-50/60" : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="py-3 pl-4 pr-3 font-mono text-xs font-medium text-slate-900 whitespace-nowrap tabular-nums">
                          {item.folio}
                        </td>
                        <td className="py-3 px-3 text-slate-800 whitespace-nowrap">
                          {item.clasificacion.categoria}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <UrgencyLabel nivel={item.clasificacion.urgencia} />
                        </td>
                        <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                          {item.clasificacion.datos_faltantes.length === 0
                            ? "0"
                            : item.clasificacion.datos_faltantes.length}
                        </td>
                        <td className="py-3 pl-3 pr-4 text-xs text-slate-500 text-right whitespace-nowrap tabular-nums">
                          {formatShortDate(item.creadoEn)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Inspector */}
        {selectedItem && (
          <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 font-mono tabular-nums">
                  {selectedItem.folio}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {formatShortDate(selectedItem.creadoEn)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onInspectInClassifier(selectedItem)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Abrir</span>
                </button>
                <button
                  type="button"
                  aria-label="Eliminar folio"
                  onClick={() => onDeleteItem(selectedItem.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3.5 space-y-1">
              <div className="text-xs text-slate-500">Reporte original</div>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                {selectedItem.textoOriginal}
              </p>
            </div>

            {selectedItem.enrutamiento && (
              <div className="border-t border-slate-200 pt-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Enrutamiento</span>
                  <span className="font-semibold text-teal-800">
                    {selectedItem.enrutamiento.dependencia} ·{" "}
                    {selectedItem.enrutamiento.canal_principal}
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {selectedItem.enrutamiento.nota_canalizacion}
                </p>
              </div>
            )}

            {selectedItem.folioSuacOficial && (
              <div className="border-t border-slate-200 pt-3.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">Folio SUAC registrado</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {selectedItem.folioSuacOficial}
                </span>
              </div>
            )}

            {selectedItem.redaccion && (
              <div className="border-t border-slate-200 pt-3.5 space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-slate-500">Mensaje formal redactado</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {selectedItem.redaccion.conteo_palabras} pal.
                  </span>
                </div>
                <p className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-md p-2.5 leading-relaxed">
                  {selectedItem.redaccion.mensaje_formal}
                </p>
              </div>
            )}

            <JsonCodeBlock
              data={selectedItem.clasificacion}
              filename={`${selectedItem.folio.toLowerCase()}.json`}
              compact
            />
          </section>
        )}
      </div>
    </div>
  );
}
