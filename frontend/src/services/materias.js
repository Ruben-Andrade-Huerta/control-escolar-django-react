import api from "../api/axios";

const API_URL = "gestion/materias/";

export const fetchMaterias = async () => {
  try {
    const response = await api.get(API_URL);
    return response.data;
  } catch (error) {
    console.error("Error al obtener la lista de materias", error);
    throw error;
  }
};

export const createMateria = async (materiaData) => {
  try {
    const response = await api.post(API_URL, materiaData);
    console.log("Materia creada exitosamente", response.data);
    return response.data;
  } catch (error) {
    console.error("Error al crear materia", error);
    throw error;
  }
};

// PATCH: solo se mandan los campos que cambian (por ejemplo { is_active: false })
export const updateMateria = async (id, cambios) => {
  try {
    const response = await api.patch(`${API_URL}${id}/`, cambios);
    console.log("Materia actualizada", response.data);
    return response.data;
  } catch (error) {
    console.error("Error al actualizar materia", error);
    throw error;
  }
};

// DELETE: el backend solo lo permite si la materia nunca se asignó a un grupo
export const deleteMateria = async (id) => {
  try {
    await api.delete(`${API_URL}${id}/`);
  } catch (error) {
    console.error("Error al eliminar materia", error);
    throw error;
  }
};
