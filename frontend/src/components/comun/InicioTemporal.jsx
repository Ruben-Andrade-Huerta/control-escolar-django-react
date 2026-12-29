import { useAuth } from "../../auth/authProvider";
import { CICLO_ESCOLAR } from "../../constantes";
import { BotonCerrarSesion } from "./BotonCerrarSesion";

// Página de inicio provisional para docentes y alumnos.
// Sus dashboards reales se hacen en el bloque 5 del Sprint 6; mientras tanto, esta página
// confirma que la redirección por rol funciona y permite cerrar sesión.
//
// Props:
// - textoRol: "Docente" o "Alumno"
export function InicioTemporal({ textoRol }) {
  const { user } = useAuth();

  let nombre = "";
  if (user) {
    nombre = `${user.first_name} ${user.last_name}`;
  }

  return (
    <div className="min-h-screen bg-bg-ccv">
      {/* Barra superior: logo, nombre del usuario y botón para salir */}
      <header className="h-[60px] bg-white border-b border-border-ccv px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/logos/ccv_logo.jpg" alt="CCV Logo" className="w-8 h-8" />
          <span className="text-[14px] font-semibold text-text-ccv">Control Escolar CCV</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[13px] text-text-ccv">{nombre}</span>
          <span className="text-[11px] font-medium px-2.5 py-[3px] rounded-[10px] bg-info-bg-ccv text-[#185FA5]">
            {textoRol}
          </span>
          <BotonCerrarSesion variante="claro" />
        </div>
      </header>

      <main className="px-8 py-7">
        <div className="bg-primary-ccv rounded-[14px] px-8 py-6">
          <h2 className="text-[19px] font-semibold text-white">Hola, {user ? user.first_name : ""}</h2>
          <p className="text-[13px] text-white/50 mt-1">{CICLO_ESCOLAR}</p>
        </div>

        <div className="mt-5 bg-white rounded-[12px] border border-dashed border-border-ccv px-6 py-10 text-center">
          <p className="text-[14px] font-medium text-text-ccv">Tu panel de {textoRol.toLowerCase()} está en construcción</p>
          <p className="text-[12px] text-muted-ccv mt-1">
            Aquí verás tus grupos, materias, calificaciones y asistencias.
          </p>
        </div>
      </main>
    </div>
  );
}
