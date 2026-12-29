import api from "../api/axios";

const API_URL = "gestion/grupos/";

export const fetchGrupos = async () => {
  try {
    const response = await api.get(API_URL);
    return response.data;
  } catch (error) {
    console.error("Error al obtener la lista de grupos", error);
    throw error;
  }
};

export const createGrupo = async (grupoData) => {
  try {
    const response = await api.post(API_URL, grupoData);
    console.log("Grupo creado exitosamente", response.data);
    return response.data;
  } catch (error) {
    console.error("Error al crear grupo", error);
    throw error;
  }
};

// PATCH: solo se mandan los campos que cambian (por ejemplo { is_active: false })
export const updateGrupo = async (id, cambios) => {
  try {
    const response = await api.patch(`${API_URL}${id}/`, cambios);
    console.log("Grupo actualizado", response.data);
    return response.data;
  } catch (error) {
    console.error("Error al actualizar grupo", error);
    throw error;
  }
};

// DELETE: el backend solo lo permite si el grupo no tiene alumnos ni materias
export const deleteGrupo = async (id) => {
  try {
    await api.delete(`${API_URL}${id}/`);
  } catch (error) {
    console.error("Error al eliminar grupo", error);
    throw error;
  }
};
