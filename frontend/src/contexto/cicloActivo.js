import { createContext, useContext } from "react";

// El ciclo escolar y el periodo académico activos, compartidos por toda la app
// (los usan el navbar y los dashboards). Los llena CicloActivoProvider.
export const CicloActivoContexto = createContext(null);

export function useCicloActivo() {
  return useContext(CicloActivoContexto);
}

// Texto para mostrar: "Ciclo 2026–2027 · Primer Parcial", "Ciclo 2026–2027" o "Sin ciclo activo"
export function textoCicloActivo(ciclo, periodo) {
  if (!ciclo) {
    return "Sin ciclo activo";
  }
  let texto = `Ciclo ${ciclo.nombre}`;
  if (periodo) {
    texto = `${texto} · ${periodo.nombre}`;
  }
  return texto;
}
