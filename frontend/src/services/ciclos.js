import api from "../api/axios";

const URL_CICLOS = "gestion/ciclos/";
const URL_PERIODOS = "gestion/periodos/";

// Todas las funciones siguen el mismo patrón: piden, regresan response.data y, si falla,
// dejan pasar el error para que el componente muestre el mensaje del backend.

// ---------- Ciclos ----------

export const fetchCiclos = async () => {
  try {
    const response = await api.get(URL_CICLOS);
    return response.data;
  } catch (error) {
    console.error("Error al obtener los ciclos escolares", error);
    throw error;
  }
};

export const createCiclo = async (datos) => {
  try {
    const response = await api.post(URL_CICLOS, datos);
    return response.data;
  } catch (error) {
    console.error("Error al crear el ciclo", error);
    throw error;
  }
};

export const updateCiclo = async (id, cambios) => {
  try {
    const response = await api.patch(`${URL_CICLOS}${id}/`, cambios);
    return response.data;
  } catch (error) {
    console.error("Error al editar el ciclo", error);
    throw error;
  }
};

export const deleteCiclo = async (id) => {
  try {
    await api.delete(`${URL_CICLOS}${id}/`);
  } catch (error) {
    console.error("Error al eliminar el ciclo", error);
    throw error;
  }
};

export const activarCiclo = async (id) => {
  try {
    const response = await api.post(`${URL_CICLOS}${id}/activar/`);
    return response.data;
  } catch (error) {
    console.error("Error al activar el ciclo", error);
    throw error;
  }
};

export const cerrarCiclo = async (id) => {
  try {
    const response = await api.post(`${URL_CICLOS}${id}/cerrar/`);
    return response.data;
  } catch (error) {
    console.error("Error al cerrar el ciclo", error);
    throw error;
  }
};

// ---------- Periodos ----------

export const fetchPeriodos = async () => {
  try {
    const response = await api.get(URL_PERIODOS);
    return response.data;
  } catch (error) {
    console.error("Error al obtener los periodos", error);
    throw error;
  }
};

export const createPeriodo = async (datos) => {
  try {
    const response = await api.post(URL_PERIODOS, datos);
    return response.data;
  } catch (error) {
    console.error("Error al crear el periodo", error);
    throw error;
  }
};

export const updatePeriodo = async (id, cambios) => {
  try {
    const response = await api.patch(`${URL_PERIODOS}${id}/`, cambios);
    return response.data;
  } catch (error) {
    console.error("Error al editar el periodo", error);
    throw error;
  }
};

export const deletePeriodo = async (id) => {
  try {
    await api.delete(`${URL_PERIODOS}${id}/`);
  } catch (error) {
    console.error("Error al eliminar el periodo", error);
    throw error;
  }
};

export const activarPeriodo = async (id) => {
  try {
    const response = await api.post(`${URL_PERIODOS}${id}/activar/`);
    return response.data;
  } catch (error) {
    console.error("Error al activar el periodo", error);
    throw error;
  }
};

export const cerrarPeriodo = async (id) => {
  try {
    const response = await api.post(`${URL_PERIODOS}${id}/cerrar/`);
    return response.data;
  } catch (error) {
    console.error("Error al cerrar el periodo", error);
    throw error;
  }
};

// ---------- Ciclo y periodo activos (para el navbar y los dashboards) ----------

export const fetchCicloActivo = async () => {
  try {
    const response = await api.get("gestion/ciclo-activo/");
    return response.data;
  } catch (error) {
    console.error("Error al obtener el ciclo activo", error);
    throw error;
  }
};
