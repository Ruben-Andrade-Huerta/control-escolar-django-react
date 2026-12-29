import dayjs from "dayjs";
import { ROLES, obtenerIdentificador } from "./usuariosHelpers";
import { TURNOS, obtenerNivel } from "./gruposHelpers";

// Qué columnas lleva cada tabla al exportar (CSV y PDF).
// Las funciones que generan los archivos están en exportarTabla.js
//
// - columnasCSV: todos los datos, para trabajar en Excel
// - columnasPDF: menos columnas, para que la hoja impresa se lea bien
// - descripcionPDF: texto chico de la opción "Exportar PDF" en el menú

// ---------- Funciones de apoyo ----------

function textoActivo(registro) {
  if (registro.is_active) {
    return "Activo";
  }
  return "Inactivo";
}

// Materias es femenino: "Activa" / "Inactiva"
function textoActiva(registro) {
  if (registro.is_active) {
    return "Activa";
  }
  return "Inactiva";
}

function textoRol(usuario) {
  if (ROLES[usuario.rol]) {
    return ROLES[usuario.rol].texto;
  }
  return usuario.rol;
}

function textoTurno(grupo) {
  if (TURNOS[grupo.turno]) {
    return TURNOS[grupo.turno].texto;
  }
  return grupo.turno;
}

// "1°A, 1°B, 2°A" o "Sin grupos"
function textoGruposDeMateria(materia) {
  if (materia.asignaciones.length === 0) {
    return "Sin grupos";
  }
  const nombres = materia.asignaciones.map((asignacion) => asignacion.grupo_nombre);
  return nombres.join(", ");
}

// ---------- Usuarios ----------

export const EXPORTAR_USUARIOS = {
  nombreArchivo: "usuarios_ccv",
  tituloPDF: "Listado de Usuarios — Control Escolar CCV",
  descripcionPDF: "Lista imprimible de usuarios",
  columnasCSV: [
    { titulo: "ID", valor: (usuario) => usuario.id },
    { titulo: "Nombre", valor: (usuario) => usuario.first_name },
    { titulo: "Apellido", valor: (usuario) => usuario.last_name },
    { titulo: "Correo electrónico", valor: (usuario) => usuario.email },
    { titulo: "Matrícula / No. empleado", valor: obtenerIdentificador },
    { titulo: "Rol", valor: textoRol },
    { titulo: "Estado", valor: textoActivo },
    { titulo: "Fecha de registro", valor: (usuario) => dayjs(usuario.date_joined).format("DD/MM/YYYY") },
  ],
  columnasPDF: [
    { titulo: "Nombre completo", valor: (usuario) => `${usuario.first_name} ${usuario.last_name}` },
    { titulo: "Correo", valor: (usuario) => usuario.email },
    { titulo: "Matrícula / No. emp.", valor: obtenerIdentificador },
    { titulo: "Rol", valor: textoRol },
    { titulo: "Estado", valor: textoActivo },
    { titulo: "Fecha de registro", valor: (usuario) => dayjs(usuario.date_joined).format("DD/MM/YYYY") },
  ],
};

// ---------- Grupos ----------

export const EXPORTAR_GRUPOS = {
  nombreArchivo: "grupos_ccv",
  tituloPDF: "Listado de Grupos — Control Escolar CCV",
  descripcionPDF: "Lista imprimible de grupos",
  columnasCSV: [
    { titulo: "ID", valor: (grupo) => grupo.id },
    { titulo: "Grupo", valor: (grupo) => grupo.nombre },
    { titulo: "Grado", valor: (grupo) => grupo.grado },
    { titulo: "Letra", valor: (grupo) => grupo.letra },
    { titulo: "Nivel", valor: (grupo) => obtenerNivel(grupo.grado) },
    { titulo: "Turno", valor: textoTurno },
    { titulo: "Alumnos", valor: (grupo) => grupo.total_alumnos },
    { titulo: "Estado", valor: textoActivo },
  ],
  columnasPDF: [
    { titulo: "Grupo", valor: (grupo) => grupo.nombre },
    { titulo: "Nivel", valor: (grupo) => obtenerNivel(grupo.grado) },
    { titulo: "Turno", valor: textoTurno },
    { titulo: "Alumnos", valor: (grupo) => grupo.total_alumnos },
    { titulo: "Estado", valor: textoActivo },
  ],
};

// ---------- Materias ----------

export const EXPORTAR_MATERIAS = {
  nombreArchivo: "materias_ccv",
  tituloPDF: "Listado de Materias — Control Escolar CCV",
  descripcionPDF: "Lista imprimible de materias",
  columnasCSV: [
    { titulo: "ID", valor: (materia) => materia.id },
    { titulo: "Materia", valor: (materia) => materia.nombre },
    { titulo: "Clave", valor: (materia) => materia.clave },
    { titulo: "Cantidad de grupos", valor: (materia) => materia.asignaciones.length },
    { titulo: "Grupos asignados", valor: textoGruposDeMateria },
    { titulo: "Estado", valor: textoActiva },
  ],
  columnasPDF: [
    { titulo: "Materia", valor: (materia) => materia.nombre },
    { titulo: "Clave", valor: (materia) => materia.clave },
    { titulo: "Grupos asignados", valor: textoGruposDeMateria },
    { titulo: "Estado", valor: textoActiva },
  ],
};
