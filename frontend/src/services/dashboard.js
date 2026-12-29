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
