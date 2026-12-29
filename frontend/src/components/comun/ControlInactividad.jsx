import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../auth/authProvider";
import { decidirPorInactividad } from "../../auth/inactividad";

// Dónde se guarda la hora de la última actividad, para compartirla entre pestañas
const CLAVE_ULTIMA_ACTIVIDAD = "auth:ultimaActividad";

// Qué cuenta como "estar usando el sistema"
const EVENTOS_DE_ACTIVIDAD = ["mousemove", "mousedown", "keydown", "scroll", "wheel", "touchstart"];

// El mouse genera muchísimos eventos por segundo: a localStorage solo se escribe cada 5 segundos
const MILISEGUNDOS_ENTRE_GUARDADOS = 5000;

// Convierte 75 → "1:15"
function formatearSegundos(totalSegundos) {
  const minutos = Math.floor(totalSegundos / 60);
  const segundos = totalSegundos % 60;
  let textoSegundos = String(segundos);
  if (segundos < 10) {
    textoSegundos = "0" + textoSegundos;
  }
  return `${minutos}:${textoSegundos}`;
}

// Cierra la sesión si el usuario pasa MINUTOS_INACTIVIDAD (constantes.js) sin usar el sistema.
// Un poco antes muestra un aviso con cuenta regresiva y el botón "Seguir conectado".
// No dibuja nada mientras no hay sesión o mientras no toca mostrar el aviso.
export function ControlInactividad() {
  const { isAuthenticated, logout, cerrarSesionPorInactividad } = useAuth();

  // null = sin aviso; un número = segundos que faltan para cerrar la sesión
  const [segundosRestantes, setSegundosRestantes] = useState(null);

  // useRef guarda valores que cambian muy seguido SIN volver a dibujar el componente
  // (con useState, cada movimiento del mouse provocaría un nuevo render)
  const ultimaActividadRef = useRef(Date.now());
  const ultimoGuardadoRef = useRef(0);
  const avisoVisibleRef = useRef(false);

  // Anota "hubo actividad ahora" en esta pestaña y en localStorage (para las demás pestañas)
  function registrarActividad(forzarGuardado) {
    const ahora = Date.now();
    ultimaActividadRef.current = ahora;

    const pasoSuficienteTiempo = ahora - ultimoGuardadoRef.current > MILISEGUNDOS_ENTRE_GUARDADOS;
    if (forzarGuardado || pasoSuficienteTiempo) {
      localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(ahora));
      ultimoGuardadoRef.current = ahora;
    }
  }

  useEffect(() => {
    // Sin sesión no hay nada que vigilar
    if (!isAuthenticated) {
      return;
    }

    // Al iniciar sesión, la cuenta empieza de cero
    registrarActividad(true);

    function alHaberActividad() {
      // Con el aviso en pantalla, mover el mouse no basta: hay que dar "Seguir conectado"
      if (avisoVisibleRef.current) {
        return;
      }
      registrarActividad(false);
    }

    // passive: true le dice al navegador que este listener no bloquea el scroll (mejor rendimiento)
    for (const evento of EVENTOS_DE_ACTIVIDAD) {
      window.addEventListener(evento, alHaberActividad, { passive: true });
    }

    // Cada segundo se revisa cuánto tiempo lleva sin actividad
    const intervalo = setInterval(() => {
      // La actividad más reciente entre esta pestaña y las demás
      const ultimaEnOtraPestana = Number(localStorage.getItem(CLAVE_ULTIMA_ACTIVIDAD)) || 0;
      const ultimaActividad = Math.max(ultimaActividadRef.current, ultimaEnOtraPestana);

      const decision = decidirPorInactividad(ultimaActividad, Date.now());

      if (decision.accion === "cerrar") {
        // Se acabó el tiempo
        avisoVisibleRef.current = false;
        setSegundosRestantes(null);
        cerrarSesionPorInactividad();
        return;
      }

      if (decision.accion === "avisar") {
        // Falta poco: se muestra (o se actualiza) el aviso
        avisoVisibleRef.current = true;
        setSegundosRestantes(decision.segundosRestantes);
        return;
      }

      // Todavía hay tiempo. Si el aviso estaba abierto (porque hubo actividad en otra pestaña), se quita
      if (avisoVisibleRef.current) {
        avisoVisibleRef.current = false;
        setSegundosRestantes(null);
      }
    }, 1000);

    // Al cerrar sesión (o desmontar), se quitan los listeners y el intervalo
    return () => {
      for (const evento of EVENTOS_DE_ACTIVIDAD) {
        window.removeEventListener(evento, alHaberActividad);
      }
      clearInterval(intervalo);
    };
    // cerrarSesionPorInactividad no cambia entre renders (useCallback en el AuthProvider),
    // así que el efecto solo se vuelve a ejecutar al iniciar o cerrar sesión
  }, [isAuthenticated, cerrarSesionPorInactividad]);

  const seguirConectado = () => {
    avisoVisibleRef.current = false;
    setSegundosRestantes(null);
    registrarActividad(true);
  };

  const salirAhora = () => {
    avisoVisibleRef.current = false;
    setSegundosRestantes(null);
    logout();
  };

  if (!isAuthenticated || segundosRestantes === null) {
    return null;
  }

  return (
    // z-[400]: encima de cualquier modal o popup de la app
    <div className="fixed inset-0 z-[400] bg-[rgba(10,20,40,0.45)] flex items-center justify-center px-4">
      <div
        role="alertdialog"
        aria-labelledby="titulo_inactividad"
        className="w-full max-w-[380px] bg-white rounded-[14px] border border-border-ccv overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-border-ccv flex items-center gap-3">
          <div className="w-[38px] h-[38px] rounded-[10px] bg-warning-bg-ccv flex items-center justify-center flex-shrink-0">
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6" stroke="#854F0B" strokeWidth="1.3" />
              <path d="M8 5v3.5l2 2" stroke="#854F0B" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <h3 id="titulo_inactividad" className="text-[15px] font-semibold text-text-ccv">
              ¿Sigues ahí?
            </h3>
            <p className="text-[12px] text-muted-ccv mt-0.5">Llevas un rato sin usar el sistema</p>
          </div>
        </div>

        <div className="px-6 py-5 text-center">
          <p className="text-[13px] text-[#444]">Por seguridad, tu sesión se cerrará en</p>
          <p className="text-[32px] font-bold text-text-ccv mt-1 font-mono">{formatearSegundos(segundosRestantes)}</p>
        </div>

        <div className="px-6 py-4 border-t border-border-ccv flex justify-end gap-2">
          <button
            type="button"
            onClick={salirAhora}
            className="h-9 px-4 border border-border-ccv rounded-[8px] bg-bg-ccv text-[13px] text-muted-ccv cursor-pointer transition hover:bg-[#eaedf3]"
          >
            Cerrar sesión
          </button>
          <button
            type="button"
            onClick={seguirConectado}
            autoFocus
            className="h-9 px-[18px] rounded-[8px] bg-primary-ccv text-white text-[13px] font-medium cursor-pointer transition hover:bg-[#0f2548]"
          >
            Seguir conectado
          </button>
        </div>
      </div>
    </div>
  );
}
