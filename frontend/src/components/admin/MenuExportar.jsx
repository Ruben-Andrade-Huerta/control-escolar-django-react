import { useEffect, useRef, useState } from "react";
import { exportarCSV, exportarPDF } from "./exportarTabla";

// Botón "Exportar" con un menú para elegir CSV o PDF. Sirve para cualquier tabla.
//
// Props:
// - registros: lo que se ve en la tabla (ya filtrado y ordenado, de todas las páginas)
// - hayFiltros: true si hay búsqueda o filtros aplicados
// - configuracion: columnas y títulos de esa tabla (ver configuracionesExportar.js)
export function MenuExportar({ registros, hayFiltros, configuracion }) {
  const [menuAbierto, setMenuAbierto] = useState(false);

  // useRef guarda una referencia al <div> del menú para saber si un clic fue dentro o fuera de él
  const contenedorRef = useRef(null);

  // Cerrar el menú al hacer clic en cualquier parte fuera de él
  useEffect(() => {
    function cerrarSiEsFuera(event) {
      const contenedor = contenedorRef.current;
      if (contenedor && !contenedor.contains(event.target)) {
        setMenuAbierto(false);
      }
    }

    document.addEventListener("mousedown", cerrarSiEsFuera);

    // Al desmontar el componente se quita el listener para no dejarlo "colgado"
    return () => {
      document.removeEventListener("mousedown", cerrarSiEsFuera);
    };
  }, []);

  const elegirCSV = () => {
    setMenuAbierto(false);
    exportarCSV(registros, configuracion);
  };

  const elegirPDF = () => {
    setMenuAbierto(false);
    exportarPDF(registros, configuracion);
  };

  let textoAyuda = "Exporta los registros actualmente filtrados";
  if (hayFiltros) {
    textoAyuda = "Exportando con filtros aplicados";
  }

  let textoCantidad = `${registros.length} registros a exportar`;
  if (registros.length === 1) {
    textoCantidad = "1 registro a exportar";
  }

  // Si no hay registros que exportar, los botones se desactivan
  const noHayRegistros = registros.length === 0;

  let clasesFlecha = "transition";
  if (menuAbierto) {
    clasesFlecha = "transition rotate-180";
  }

  return (
    <div ref={contenedorRef} className="relative">
      <button
        type="button"
        onClick={() => setMenuAbierto(!menuAbierto)}
        className="h-[38px] border border-border-ccv rounded-[8px] px-3.5 text-[13px] text-muted-ccv bg-white cursor-pointer flex items-center gap-[7px] transition hover:border-primary-ccv hover:text-primary-ccv"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M8 2v8M5 7l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M2 12h12" strokeLinecap="round" />
        </svg>
        Exportar
        <svg width="10" height="10" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.4" className={clasesFlecha}>
          <path d="M1 1l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {menuAbierto && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 min-w-[220px] bg-white border border-border-ccv rounded-[10px] overflow-hidden shadow-sm">
          {/* Encabezado del menú */}
          <div className="px-3.5 pt-2.5 pb-2 border-b border-border-ccv">
            <p className="text-[11px] font-semibold text-muted-ccv uppercase tracking-wider">Exportar registros</p>
            <p className="text-[11px] text-muted-ccv mt-0.5">{textoAyuda}</p>
          </div>

          {/* Opciones */}
          <div className="p-1.5">
            <button
              type="button"
              onClick={elegirCSV}
              disabled={noHayRegistros}
              className="w-full flex items-center gap-2.5 px-2.5 py-[9px] rounded-[7px] text-left cursor-pointer transition hover:bg-[#f4f6fa] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <div className="w-8 h-8 rounded-[8px] bg-[#E1F5EE] flex items-center justify-center flex-shrink-0">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="1" width="10" height="13" rx="1.5" stroke="#0F6E56" strokeWidth="1.2" />
                  <path d="M5 5h4M5 7.5h4M5 10h2" stroke="#0F6E56" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <p className="text-[13px] font-medium text-text-ccv">Exportar CSV</p>
                <p className="text-[11px] text-muted-ccv">Abrir en Excel o Google Sheets</p>
              </div>
            </button>

            <button
              type="button"
              onClick={elegirPDF}
              disabled={noHayRegistros}
              className="w-full flex items-center gap-2.5 px-2.5 py-[9px] rounded-[7px] text-left cursor-pointer transition hover:bg-[#f4f6fa] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <div className="w-8 h-8 rounded-[8px] bg-[#FCEBEB] flex items-center justify-center flex-shrink-0">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="1" width="10" height="13" rx="1.5" stroke="#A32D2D" strokeWidth="1.2" />
                  <path d="M5 5h4M5 7.5h3M5 10h4" stroke="#A32D2D" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <p className="text-[13px] font-medium text-text-ccv">Exportar PDF</p>
                <p className="text-[11px] text-muted-ccv">{configuracion.descripcionPDF}</p>
              </div>
            </button>
          </div>

          {/* Pie con la cantidad */}
          <div className="px-3.5 py-2 border-t border-border-ccv bg-[#fafbfc]">
            <p className="text-[11px] text-muted-ccv">{textoCantidad}</p>
          </div>
        </div>
      )}
    </div>
  );
}
