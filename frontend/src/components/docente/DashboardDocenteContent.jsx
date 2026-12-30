import { useEffect, useState } from "react";
import { useAuth } from "../../auth/authProvider";
import { fetchResumenDocente } from "../../services/dashboard";
import { useCicloActivo } from "../../contexto/cicloActivo";
import { TURNOS } from "../admin/gruposHelpers";
import { NumeroBienvenida, TarjetaPendiente } from "../comun/TarjetasDashboard";

// Etiqueta de color del turno (Matutino / Vespertino)
function EtiquetaTurno({ turno }) {
  let datosTurno = { texto: turno, clases: "bg-[#f0f2f7] text-[#555]" };
  if (TURNOS[turno]) {
    datosTurno = TURNOS[turno];
  }
  return (
    <span className={`inline-block px-2.5 py-[3px] rounded-[10px] text-[11px] font-medium ${datosTurno.clases}`}>
      {datosTurno.texto}
    </span>
  );
}

export function DashboardDocenteContent() {
  const { user } = useAuth();
  const { texto: textoCiclo } = useCicloActivo();

  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarResumen() {
      try {
        const datos = await fetchResumenDocente();
        setResumen(datos);
      } catch (errorPeticion) {
        console.error(errorPeticion);
        setError("No se pudo cargar tu información. Intenta recargar la página.");
      } finally {
        setCargando(false);
      }
    }
    cargarResumen();
  }, []);

  if (cargando) {
    return (
      <div className="flex-1 bg-bg-ccv px-8 py-7">
        <p className="text-[13px] text-muted-ccv">Cargando...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 bg-bg-ccv px-8 py-7">
        <div className="px-4 py-3 bg-danger-bg-ccv border border-danger-border-ccv rounded-[8px] text-[13px] text-danger-ccv font-medium">
          {error}
        </div>
      </div>
    );
  }

  // Línea de datos debajo del saludo: "No. de empleado: EMP001 · Ciclo escolar 2025–2026"
  let textoNumero = "No. de empleado: sin registrar";
  if (resumen.numero_empleado) {
    textoNumero = `No. de empleado: ${resumen.numero_empleado}`;
  }

  return (
    <div className="flex-1 overflow-y-auto bg-bg-ccv px-8 py-7 flex flex-col gap-5">
      {/* Barra de bienvenida */}
      <div className="bg-primary-ccv rounded-[14px] px-8 py-6 flex items-center justify-between gap-6">
        <div>
          <h2 className="text-[19px] font-semibold text-white">Hola, {user.first_name}</h2>
          <p className="text-[13px] text-white/50 mt-1">
            {textoNumero} · {textoCiclo}
          </p>
        </div>
        <div className="flex gap-3">
          <NumeroBienvenida numero={resumen.total_grupos} texto="Grupos" />
          <NumeroBienvenida numero={resumen.total_materias} texto="Materias" />
          <NumeroBienvenida numero={resumen.total_alumnos} texto="Alumnos" />
        </div>
      </div>

      {/* Aviso si el docente todavía no tiene perfil (sin él no se le pueden asignar clases) */}
      {!resumen.tiene_perfil && (
        <div className="px-4 py-3 bg-warning-bg-ccv border border-[#f5ddb8] rounded-[10px] text-[13px] text-warning-ccv">
          Tu perfil de docente aún no está completo. Pide a administración que registre tu número de empleado
          para que puedan asignarte grupos y materias.
        </div>
      )}

      {/* Mis clases: cada combinación grupo + materia que imparte */}
      <div className="bg-white rounded-[12px] border border-border-ccv p-6">
        <h3 className="text-[14px] font-semibold text-text-ccv mb-4">Mis clases</h3>

        {resumen.clases.length === 0 && (
          <p className="text-[13px] text-[#bbb] italic py-4">Aún no tienes clases asignadas.</p>
        )}

        {resumen.clases.length > 0 && (
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr>
                <th className="text-left text-[11px] font-medium text-[#999] uppercase tracking-wider px-2.5 py-1.5 border-b border-[#f0f0f0]">
                  Grupo
                </th>
                <th className="text-left text-[11px] font-medium text-[#999] uppercase tracking-wider px-2.5 py-1.5 border-b border-[#f0f0f0]">
                  Turno
                </th>
                <th className="text-left text-[11px] font-medium text-[#999] uppercase tracking-wider px-2.5 py-1.5 border-b border-[#f0f0f0]">
                  Materia
                </th>
                <th className="text-left text-[11px] font-medium text-[#999] uppercase tracking-wider px-2.5 py-1.5 border-b border-[#f0f0f0]">
                  Alumnos
                </th>
              </tr>
            </thead>
            <tbody>
              {resumen.clases.map((clase) => (
                <tr key={clase.id} className="border-b border-[#f6f6f6] last:border-b-0 hover:bg-[#fafbfd]">
                  <td className="px-2.5 py-2.5">
                    <span className="text-[12px] font-semibold px-2 py-[2px] rounded-[6px] bg-info-bg-ccv text-[#0C447C]">
                      {clase.grupo}
                    </span>
                  </td>
                  <td className="px-2.5 py-2.5">
                    <EtiquetaTurno turno={clase.turno} />
                  </td>
                  <td className="px-2.5 py-2.5 text-[#333]">
                    {clase.materia}{" "}
                    <span className="text-[11px] text-muted-ccv font-mono">{clase.clave}</span>
                  </td>
                  <td className="px-2.5 py-2.5 text-[#333]">{clase.total_alumnos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Lo que llega con calificaciones y asistencias */}
      <div className="grid grid-cols-2 gap-4">
        <TarjetaPendiente
          titulo="Calificaciones por capturar"
          texto="Aquí verás qué calificaciones te faltan por registrar en el periodo actual (Sprints 7 y 8)."
        />
        <TarjetaPendiente
          titulo="Asistencia de hoy"
          texto="Aquí podrás pasar lista a tus grupos del día (Sprints 7 y 8)."
        />
      </div>
    </div>
  );
}
