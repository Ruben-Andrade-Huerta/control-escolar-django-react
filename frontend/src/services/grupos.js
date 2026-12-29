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
