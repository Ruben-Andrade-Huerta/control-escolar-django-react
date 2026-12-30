import { useEffect, useState } from "react";
import { useAuth } from "../../auth/authProvider";
import { fetchResumenAlumno } from "../../services/dashboard";
import { useCicloActivo } from "../../contexto/cicloActivo";
import { TURNOS } from "../admin/gruposHelpers";
import { NumeroBienvenida, TarjetaPendiente } from "../comun/TarjetasDashboard";

export function DashboardAlumnoContent() {
  const { user } = useAuth();
  const { texto: textoCiclo } = useCicloActivo();

  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarResumen() {
      try {
        const datos = await fetchResumenAlumno();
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

  // Línea de datos debajo del saludo, como en el diseño: "Matrícula: A001 · Grupo: 1°A · Turno Matutino"
  const partes = [];
  if (resumen.matricula) {
    partes.push(`Matrícula: ${resumen.matricula}`);
  }
  if (resumen.grupo) {
    partes.push(`Grupo: ${resumen.grupo.nombre}`);
    let turno = resumen.grupo.turno;
    if (TURNOS[turno]) {
      turno = TURNOS[turno].texto;
    }
    partes.push(`Turno ${turno}`);
  }
  partes.push(textoCiclo);
  const lineaDatos = partes.join(" · ");

  let textoGrupo = "—";
  if (resumen.grupo) {
    textoGrupo = resumen.grupo.nombre;
  }

  return (
    <div className="flex-1 overflow-y-auto bg-bg-ccv px-8 py-7 flex flex-col gap-5">
      {/* Barra de bienvenida */}
      <div className="bg-primary-ccv rounded-[14px] px-8 py-6 flex items-center justify-between gap-6">
        <div>
          <h2 className="text-[19px] font-semibold text-white">Hola, {user.first_name}</h2>
          <p className="text-[13px] text-white/50 mt-1">{lineaDatos}</p>
        </div>
        <div className="flex gap-3">
          <NumeroBienvenida numero={textoGrupo} texto="Grupo" />
          <NumeroBienvenida numero={resumen.materias.length} texto="Materias" />
        </div>
      </div>

      {/* Avisos cuando falta algo en su registro */}
      {!resumen.tiene_perfil && (
        <div className="px-4 py-3 bg-warning-bg-ccv border border-[#f5ddb8] rounded-[10px] text-[13px] text-warning-ccv">
          Tu registro de alumno aún no está completo. Acude a administración para que registren tu matrícula.
        </div>
      )}
      {resumen.tiene_perfil && !resumen.grupo && (
        <div className="px-4 py-3 bg-warning-bg-ccv border border-[#f5ddb8] rounded-[10px] text-[13px] text-warning-ccv">
          Todavía no tienes un grupo asignado. Acude a administración para que te inscriban.
        </div>
      )}

      {/* Mis materias, con su docente */}
      <div className="bg-white rounded-[12px] border border-border-ccv p-6">
        <h3 className="text-[14px] font-semibold text-text-ccv mb-4">Mis materias</h3>

        {resumen.materias.length === 0 && (
          <p className="text-[13px] text-[#bbb] italic py-4">Aún no hay materias asignadas a tu grupo.</p>
        )}

        {resumen.materias.length > 0 && (
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr>
                <th className="text-left text-[11px] font-medium text-[#999] uppercase tracking-wider px-2.5 py-1.5 border-b border-[#f0f0f0]">
                  Materia
                </th>
                <th className="text-left text-[11px] font-medium text-[#999] uppercase tracking-wider px-2.5 py-1.5 border-b border-[#f0f0f0]">
                  Docente
                </th>
              </tr>
            </thead>
            <tbody>
              {resumen.materias.map((materia) => (
                <tr key={materia.id} className="border-b border-[#f6f6f6] last:border-b-0 hover:bg-[#fafbfd]">
                  <td className="px-2.5 py-2.5 text-[#333]">
                    {materia.materia}{" "}
                    <span className="text-[11px] text-muted-ccv font-mono">{materia.clave}</span>
                  </td>
                  <td className="px-2.5 py-2.5 text-[#555]">{materia.docente}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Lo que llega con calificaciones y asistencias */}
      <div className="grid grid-cols-2 gap-4">
        <TarjetaPendiente
          titulo="Mis calificaciones"
          texto="Aquí verás tu promedio y tus calificaciones por materia cuando los docentes empiecen a registrarlas."
        />
        <TarjetaPendiente
          titulo="Mi asistencia"
          texto="Aquí verás tu porcentaje de asistencia cuando los docentes empiecen a pasar lista."
        />
      </div>
    </div>
  );
}
