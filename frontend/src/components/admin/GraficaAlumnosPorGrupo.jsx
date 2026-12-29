import { useState } from "react";
import { TURNOS } from "./gruposHelpers";

// Altura máxima de las barras, en píxeles (la barra del grupo con más alumnos)
const ALTURA_MAXIMA = 120;

// Gráfica de barras hecha con divs: una barra por grupo, alta según sus alumnos.
// Es una sola serie, así que todas las barras van del mismo color y no lleva leyenda
// (el título de la tarjeta dice qué se mide).
//
// Props:
// - grupos: [{ id, nombre, turno, total_alumnos }] (ya vienen ordenados del backend)
export function GraficaAlumnosPorGrupo({ grupos }) {
  // Grupo sobre el que está el mouse (para mostrar el tooltip)
  const [grupoResaltado, setGrupoResaltado] = useState(null);

  if (grupos.length === 0) {
    return <p className="text-[13px] text-[#bbb] italic py-10 text-center">No hay grupos activos</p>;
  }

  // El grupo con más alumnos define la escala (su barra mide ALTURA_MAXIMA)
  let maximo = 0;
  for (const grupo of grupos) {
    if (grupo.total_alumnos > maximo) {
      maximo = grupo.total_alumnos;
    }
  }

  // Texto del tooltip: "1°A · Matutino · 6 alumnos"
  let textoTooltip = "";
  if (grupoResaltado) {
    let turno = grupoResaltado.turno;
    if (TURNOS[turno]) {
      turno = TURNOS[turno].texto;
    }
    let alumnos = `${grupoResaltado.total_alumnos} alumnos`;
    if (grupoResaltado.total_alumnos === 1) {
      alumnos = "1 alumno";
    }
    textoTooltip = `${grupoResaltado.nombre} · ${turno} · ${alumnos}`;
  }

  return (
    <div className="relative">
      {/* Tooltip arriba a la derecha (solo cuando el mouse está sobre una barra) */}
      <div className="h-5 mb-2 text-right">
        {grupoResaltado && (
          <span className="text-[12px] text-text-ccv bg-bg-ccv border border-border-ccv rounded-[6px] px-2 py-[2px]">
            {textoTooltip}
          </span>
        )}
      </div>

      <div className="flex items-end gap-2" style={{ height: ALTURA_MAXIMA + 40 }}>
        {grupos.map((grupo) => {
          // Regla de tres: si el máximo mide 120px, ¿cuánto mide este grupo?
          let altura = 0;
          if (maximo > 0) {
            altura = Math.round((grupo.total_alumnos / maximo) * ALTURA_MAXIMA);
          }
          // Un grupo con 0 alumnos se ve como una rayita, para que se note que existe
          if (altura < 2) {
            altura = 2;
          }

          let colorBarra = "#1a3a6b";
          if (grupoResaltado && grupoResaltado.id === grupo.id) {
            colorBarra = "#185FA5";
          }

          return (
            // Toda la columna (número, barra y nombre) responde al mouse: es más fácil de apuntar
            <div
              key={grupo.id}
              onMouseEnter={() => setGrupoResaltado(grupo)}
              onMouseLeave={() => setGrupoResaltado(null)}
              className="flex-1 min-w-0 h-full flex flex-col items-center justify-end gap-1.5 cursor-default"
            >
              <span className="text-[12px] font-semibold text-text-ccv">{grupo.total_alumnos}</span>
              <div
                style={{ height: altura, backgroundColor: colorBarra }}
                className="w-full max-w-[36px] rounded-t-[4px] transition-colors"
              ></div>
              <span className="text-[11px] text-muted-ccv whitespace-nowrap">{grupo.nombre}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
