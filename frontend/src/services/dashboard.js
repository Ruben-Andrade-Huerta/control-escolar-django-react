import api from "../api/axios";

// Todos los números del Dashboard del admin en una sola petición (ver resumen_dashboard en gestion/views.py)
export const fetchResumenDashboard = async () => {
  try {
    const response = await api.get("gestion/dashboard/");
    return response.data;
  } catch (error) {
    console.error("Error al obtener el resumen del dashboard", error);
    throw error;
  }
};

// Dashboard del docente: sus clases (grupo + materia) y totales
export const fetchResumenDocente = async () => {
  try {
    const response = await api.get("gestion/docente/resumen/");
    return response.data;
  } catch (error) {
    console.error("Error al obtener el resumen del docente", error);
    throw error;
  }
};

// Dashboard del alumno: su grupo y sus materias con su docente
export const fetchResumenAlumno = async () => {
  try {
    const response = await api.get("gestion/alumno/resumen/");
    return response.data;
  } catch (error) {
    console.error("Error al obtener el resumen del alumno", error);
    throw error;
  }
};
