import { useEffect, useState } from "react";
import {
  BookOpen,
  FileJson,
  History,
  Layers,
  Menu,
  Plus,
  X,
} from "lucide-react";
import type {
  ActiveSection,
  ClasificacionJSON,
  EnrutamientoJSON,
  ReporteHistorial,
} from "./types";
import {
  generateFolio,
  loadHistorial,
  saveHistorial,
} from "./lib/storage";
import { ClassifierView } from "./components/ClassifierView";
import { BatchView } from "./components/BatchView";
import { HistoryView } from "./components/HistoryView";
import { SchemaView } from "./components/SchemaView";

const NAV_ITEMS: Array<{
  id: ActiveSection;
  label: string;
  breadcrumb: string;
  icon: typeof FileJson;
}> = [
  {
    id: "clasificador",
    label: "Flujo de 3 pasos",
    breadcrumb: "Flujo ciudadano",
    icon: FileJson,
  },
  {
    id: "lote",
    label: "Clasificación en lote",
    breadcrumb: "Clasificación en lote",
    icon: Layers,
  },
  {
    id: "historial",
    label: "Historial de folios",
    breadcrumb: "Historial de folios",
    icon: History,
  },
  {
    id: "esquema",
    label: "Esquema y agentes",
    breadcrumb: "Esquema y 3 agentes CDMX",
    icon: BookOpen,
  },
];

export default function App() {
  const [activeSection, setActiveSection] =
    useState<ActiveSection>("clasificador");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [historial, setHistorial] = useState<ReporteHistorial[]>(() =>
    loadHistorial()
  );
  const [inputText, setInputText] = useState("");
  const [activeResult, setActiveResult] = useState<ReporteHistorial | null>(
    null
  );
  const [focusTrigger, setFocusTrigger] = useState(0);

  useEffect(() => {
    saveHistorial(historial);
  }, [historial]);

  function handleReportCreated(
    texto: string,
    clasificacion: ClasificacionJSON,
    enrutamiento?: EnrutamientoJSON
  ): ReporteHistorial {
    const nuevo: ReporteHistorial = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      folio: generateFolio(historial.length),
      creadoEn: new Date().toISOString(),
      textoOriginal: texto,
      clasificacion,
      enrutamiento,
      checklistFolio: [false, false, false],
    };
    setActiveResult(nuevo);
    setHistorial((prev) => [nuevo, ...prev]);
    return nuevo;
  }

  function handleReportUpdated(
    id: string,
    updates: Partial<Omit<ReporteHistorial, "id" | "folio" | "creadoEn">>
  ) {
    setHistorial((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    setActiveResult((prev) =>
      prev && prev.id === id ? { ...prev, ...updates } : prev
    );
  }

  function handleSaveBatchToHistory(
    entries: Array<{ texto: string; resultado: ClasificacionJSON }>
  ) {
    const baseCount = historial.length;
    const created: ReporteHistorial[] = entries.map((entry, idx) => ({
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
      folio: generateFolio(baseCount + idx),
      creadoEn: new Date().toISOString(),
      textoOriginal: entry.texto,
      clasificacion: entry.resultado,
    }));
    setHistorial((prev) => [...created.reverse(), ...prev]);
  }

  function handleNewReport() {
    setActiveSection("clasificador");
    setInputText("");
    setActiveResult(null);
    setMobileMenuOpen(false);
    setFocusTrigger((n) => n + 1);
  }

  function handleInspectInClassifier(item: ReporteHistorial) {
    setInputText(item.textoOriginal);
    setActiveResult(item);
    setActiveSection("clasificador");
  }

  function handleDeleteItem(id: string) {
    setHistorial((prev) => prev.filter((item) => item.id !== id));
    if (activeResult?.id === id) {
      setActiveResult(null);
    }
  }

  function handleClearAll() {
    setHistorial([]);
    setActiveResult(null);
  }

  const currentNav =
    NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  const altaCount = historial.filter(
    (item) => item.clasificacion.urgencia === "Alta"
  ).length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <a
          href="#clasificador"
          onClick={(e) => {
            e.preventDefault();
            setActiveSection("clasificador");
            setMobileMenuOpen(false);
          }}
          className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          style={{ fontFamily: "var(--font-display)" }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="6" fill="#0F766E" />
            <path
              d="M6.5 8.5H13.5C15.1569 8.5 16.5 9.84315 16.5 11.5C16.5 13.1569 15.1569 14.5 13.5 14.5H9.5V17.5"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M14.5 14.5L17.5 17.5"
              stroke="#99F6E4"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span>ReporteVecinal MX</span>
        </a>

        <button
          type="button"
          aria-label="Cerrar navegación"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label="Navegación principal"
        className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-teal-50 text-teal-900"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <span className="inline-flex items-center gap-2.5 truncate">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-teal-700" : "text-slate-400"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === "historial" && historial.length > 0 && (
                <span className="font-mono text-xs tabular-nums text-slate-500 shrink-0">
                  {historial.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-200 space-y-2 text-xs">
        <div className="font-medium text-slate-700">Sesión CDMX</div>
        <div className="flex items-center justify-between text-slate-600">
          <span>Reportes clasificados</span>
          <span className="font-mono tabular-nums font-medium text-slate-900">
            {historial.length}
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <span>Urgencia alta</span>
          <span className="font-mono tabular-nums font-medium text-red-700">
            {altaCount}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Abrir navegación"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <nav
              aria-label="Ruta de navegación"
              className="flex items-center gap-2 text-sm min-w-0"
            >
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap shrink-0">
                CDMX
              </span>
              <span
                className="text-slate-300 hidden sm:inline shrink-0"
                aria-hidden="true"
              >
                /
              </span>
              <span className="text-slate-500 whitespace-nowrap shrink-0">
                ReporteVecinal MX
              </span>
              <span className="text-slate-300 shrink-0" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-900 truncate">
                {currentNav.breadcrumb}
              </span>
            </nav>
          </div>

          <button
            type="button"
            onClick={handleNewReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Nuevo reporte</span>
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1360px] w-full mx-auto">
          {activeSection === "clasificador" && (
            <ClassifierView
              inputText={inputText}
              onInputTextChange={setInputText}
              activeResult={activeResult}
              onReportCreated={handleReportCreated}
              onReportUpdated={handleReportUpdated}
              onClearActive={() => setActiveResult(null)}
              focusTrigger={focusTrigger}
            />
          )}

          {activeSection === "lote" && (
            <BatchView onSaveBatchToHistory={handleSaveBatchToHistory} />
          )}

          {activeSection === "historial" && (
            <HistoryView
              items={historial}
              onInspectInClassifier={handleInspectInClassifier}
              onDeleteItem={handleDeleteItem}
              onClearAll={handleClearAll}
              onGoToClassifier={handleNewReport}
            />
          )}

          {activeSection === "esquema" && <SchemaView />}
        </main>
      </div>
    </div>
  );
}
