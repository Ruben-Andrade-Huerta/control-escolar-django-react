import { MINUTOS_INACTIVIDAD, SEGUNDOS_AVISO_INACTIVIDAD } from "../constantes";

// Decide qué hacer según el tiempo sin actividad. Es una función "pura": no toca el navegador
// ni React, solo recibe números y regresa un resultado, así que se puede probar fácilmente.
//
// Regresa:
// - { accion: "cerrar" }                          → se acabó el tiempo
// - { accion: "avisar", segundosRestantes: 45 }   → mostrar la cuenta regresiva
// - { accion: "nada" }                            → todavía hay tiempo
export function decidirPorInactividad(ultimaActividad, ahora) {
  const segundosSinActividad = Math.floor((ahora - ultimaActividad) / 1000);
  const segundosLimite = MINUTOS_INACTIVIDAD * 60;
  const segundosParaAvisar = segundosLimite - SEGUNDOS_AVISO_INACTIVIDAD;

  if (segundosSinActividad >= segundosLimite) {
    return { accion: "cerrar" };
  }

  if (segundosSinActividad >= segundosParaAvisar) {
    return { accion: "avisar", segundosRestantes: segundosLimite - segundosSinActividad };
  }

  return { accion: "nada" };
}
