import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import { useAuth } from "../../auth/authProvider";
import { fetchResumenDashboard } from "../../services/dashboard";
import { CICLO_ESCOLAR } from "../../constantes";
import { ROLES } from "./usuariosHelpers";
import { GraficaAlumnosPorGrupo } from "./GraficaAlumnosPorGrupo";

// ---------- Piezas pequeñas de la página ----------

// Cuadrito con un número dentro de la barra azul de bienvenida
function NumeroBienvenida({ numero, texto }) {
  return (
    <div className="bg-white/10 border border-white/15 rounded-[10px] px-[22px] py-3 text-center">
      <p className="text-[22px] font-semibold text-white">{numero}</p>
      <p className="text-[11px] text-white/50 mt-0.5">{texto}</p>
    </div>
  );
}

// Tarjeta de métrica: icono, número grande, etiqueta y una nota abajo.
// tipoNota: "bien" (verde), "aviso" (ámbar) o "neutral" (gris)
function TarjetaMetrica({ icono, fondoIcono, numero, etiqueta, nota, tipoNota }) {
  let colorNota = "text-muted-ccv";
  if (tipoNota === "bien") {
    colorNota = "text-success-ccv";
  }
  if (tipoNota === "aviso") {
    colorNota = "text-warning-ccv";
  }

  return (
    <div className="bg-white rounded-[12px] border border-border-ccv px-6 py-5 flex items-center gap-4">
      <div
        style={{ backgroundColor: fondoIcono }}
        className="w-12 h-12 rounded-[12px] flex items-center justify-center flex-shrink-0"
      >
        {icono}
      </div>
      <div>
        <p className="text-[28px] font-bold text-text-ccv leading-none">{numero}</p>
        <p className="text-[13px] text-muted-ccv mt-1">{etiqueta}</p>
        <p className={`text-[12px] font-medium mt-0.5 ${colorNota}`}>{nota}</p>
      </div>
    </div>
  );
}

// Tarjeta para lo que todavía no existe (calificaciones, asistencias, actividad).
// Mejor avisar que mostrar números inventados.
function TarjetaPendiente({ titulo, texto }) {
  return (
    <div className="bg-white rounded-[12px] border border-border-ccv p-6 flex flex-col">
      <h3 className="text-[14px] font-semibold text-text-ccv mb-5">{titulo}</h3>
      <div className="flex-1 flex flex-col items-center justify-center gap-2 py-6 px-4 bg-bg-ccv rounded-[10px] border border-dashed border-border-ccv text-center">
        <svg width="22" height="22" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6" stroke="#aaa" strokeWidth="1.2" />
          <path d="M8 5v3.5l2 2" stroke="#aaa" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <p className="text-[12px] text-muted-ccv leading-relaxed max-w-[260px]">{texto}</p>
      </div>
    </div>
  );
}

// ---------- Página ----------

export function DashboardContent() {
  const { user } = useAuth();

  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarResumen() {
      try {
        const datos = await fetchResumenDashboard();
        setResumen(datos);
      } catch (errorPeticion) {
        console.error(errorPeticion);
        setError("No se pudo cargar el resumen. Intenta recargar la página.");
      } finally {
        setCargando(false);
      }
    }
    cargarResumen();
  }, []);

  // Nombre para el saludo (el usuario llega de /me a través del AuthProvider)
  let nombre = "";
  if (user && user.first_name) {
    nombre = user.first_name;
  }

  if (cargando) {
    return (
      <div className="flex-1 bg-bg-ccv px-8 py-7">
        <p className="text-[13px] text-muted-ccv">Cargando resumen...</p>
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

  const { alumnos, docentes, grupos, materias } = resumen;

  // ----- Notas de las tarjetas de métricas -----

  // Alumnos: avisar si hay alumnos sin grupo
  let notaAlumnos = "Todos tienen grupo";
  let tipoNotaAlumnos = "bien";
  if (alumnos.sin_grupo > 0) {
    notaAlumnos = `${alumnos.sin_grupo} sin grupo asignado`;
    tipoNotaAlumnos = "aviso";
  }

  // Docentes: cuántos hay registrados en total (activos + inactivos)
  let notaDocentes = "Todos activos";
  let tipoNotaDocentes = "bien";
  if (docentes.activos !== docentes.total) {
    notaDocentes = `de ${docentes.total} registrados`;
    tipoNotaDocentes = "neutral";
  }

  // Grupos: cuántos son de cada nivel
  const notaGrupos = `${grupos.secundaria} Sec. · ${grupos.preparatoria} Prep.`;

  // Materias: avisar si hay inactivas
  let notaMaterias = "Todas activas";
  let tipoNotaMaterias = "bien";
  if (materias.inactivas > 0) {
    notaMaterias = `${materias.inactivas} inactivas`;
    tipoNotaMaterias = "neutral";
  }

  return (
    <div className="flex-1 overflow-y-auto bg-bg-ccv px-8 py-7 flex flex-col gap-5">
      {/* Barra de bienvenida */}
      <div className="bg-primary-ccv rounded-[14px] px-8 py-6 flex items-center justify-between gap-6">
        <div>
          <h2 className="text-[19px] font-semibold text-white">Hola, {nombre}</h2>
          <p className="text-[13px] text-white/50 mt-1">Resumen general del sistema · {CICLO_ESCOLAR}</p>
        </div>
        <div className="flex gap-3">
          <NumeroBienvenida numero={alumnos.activos} texto="Alumnos" />
          <NumeroBienvenida numero={docentes.activos} texto="Docentes" />
          <NumeroBienvenida numero={grupos.activos} texto="Grupos" />
          <NumeroBienvenida numero={materias.activas} texto="Materias" />
        </div>
      </div>

      {/* Tarjetas de métricas */}
      <div className="grid grid-cols-4 gap-4">
        <TarjetaMetrica
          fondoIcono="#E6F1FB"
          icono={
            <svg width="22" height="22" viewBox="0 0 16 16" fill="none">
              <circle cx="6" cy="5" r="3" stroke="#185FA5" strokeWidth="1.3" />
              <path d="M1 14c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M11 6h4M13 4v4" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          }
          numero={alumnos.activos}
          etiqueta="Alumnos activos"
          nota={notaAlumnos}
          tipoNota={tipoNotaAlumnos}
        />
        <TarjetaMetrica
          fondoIcono="#E1F5EE"
          icono={
            <svg width="22" height="22" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="5" r="3" stroke="#0F6E56" strokeWidth="1.3" />
              <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="#0F6E56" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          }
          numero={docentes.activos}
          etiqueta="Docentes activos"
          nota={notaDocentes}
          tipoNota={tipoNotaDocentes}
        />
        <TarjetaMetrica
          fondoIcono="#FAEEDA"
          icono={
            <svg width="22" height="22" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="3" width="14" height="10" rx="1.5" stroke="#854F0B" strokeWidth="1.3" />
              <path d="M1 7h14" stroke="#854F0B" strokeWidth="1.3" />
              <path d="M5 3V1M11 3V1" stroke="#854F0B" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          }
          numero={grupos.activos}
          etiqueta="Grupos activos"
          nota={notaGrupos}
          tipoNota="neutral"
        />
        <TarjetaMetrica
          fondoIcono="#FCEBEB"
          icono={
            <svg width="22" height="22" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="2" width="12" height="12" rx="1.5" stroke="#A32D2D" strokeWidth="1.3" />
              <path d="M5 6h6M5 9h4" stroke="#A32D2D" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          }
          numero={materias.activas}
          etiqueta="Materias activas"
          nota={notaMaterias}
          tipoNota={tipoNotaMaterias}
        />
      </div>

      {/* Gráfica y asistencia */}
      <div className="grid grid-cols-[1.6fr_1fr] gap-4">
        <div className="bg-white rounded-[12px] border border-border-ccv p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[14px] font-semibold text-text-ccv">Alumnos por grupo</h3>
            <Link to="/admin/grupos" className="text-[12px] text-primary-ccv font-medium hover:underline">
              Ver grupos →
            </Link>
          </div>
          <GraficaAlumnosPorGrupo grupos={resumen.alumnos_por_grupo} />
        </div>

        <TarjetaPendiente
          titulo="Asistencia por grupo"
          texto="Se mostrará cuando los docentes empiecen a registrar asistencias (Sprints 7 y 8)."
        />
      </div>

      {/* Últimos usuarios y actividad */}
      <div className="grid grid-cols-[1.3fr_1fr] gap-4">
        <div className="bg-white rounded-[12px] border border-border-ccv p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-[14px] font-semibold text-text-ccv">Últimos usuarios registrados</h3>
            <Link to="/usuarios-admin" className="text-[12px] text-primary-ccv font-medium hover:underline">
              Ver todos →
            </Link>
          </div>
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr>
                <th className="text-left text-[11px] font-medium text-[#999] uppercase tracking-wider px-2.5 py-1.5 border-b border-[#f0f0f0]">
                  Nombre
                </th>
                <th className="text-left text-[11px] font-medium text-[#999] uppercase tracking-wider px-2.5 py-1.5 border-b border-[#f0f0f0]">
                  Rol
                </th>
                <th className="text-left text-[11px] font-medium text-[#999] uppercase tracking-wider px-2.5 py-1.5 border-b border-[#f0f0f0]">
                  Fecha de registro
                </th>
              </tr>
            </thead>
            <tbody>
              {resumen.ultimos_usuarios.map((usuario) => {
                let rol = { texto: usuario.rol, clases: "bg-[#f0f2f7] text-[#555]" };
                if (ROLES[usuario.rol]) {
                  rol = ROLES[usuario.rol];
                }
                return (
                  <tr key={usuario.id} className="border-b border-[#f6f6f6] last:border-b-0 hover:bg-[#fafbfd]">
                    <td className="px-2.5 py-2.5 text-[#333]">
                      {usuario.first_name} {usuario.last_name}
                    </td>
                    <td className="px-2.5 py-2.5">
                      <span className={`inline-block px-2.5 py-[3px] rounded-[12px] text-[11px] font-medium ${rol.clases}`}>
                        {rol.texto}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 text-[#333]">{dayjs(usuario.date_joined).format("DD/MM/YYYY")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <TarjetaPendiente
          titulo="Actividad reciente"
          texto="Se mostrará cuando exista el registro de actividad (calificaciones, asistencias y cambios), en el Sprint 7."
        />
      </div>
    </div>
  );
}
