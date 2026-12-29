import api from "../api/axios";

const API_URL = "usuarios/usuarios/";

export const fetchUsuarios = async () => {
  try {
    const response = await api.get(API_URL);
    let usuarios = response.data;
    console.log(usuarios);
    return usuarios;
  } catch (error) {
    console.error("Error al obtener la lista de usuarios", error);
    throw error;
  }
};

export const registerUser = async (userData) => {
  try {
    const response = await api.post(API_URL, userData);
    console.log("Usuario registrado exitosamente", response.data);
    return response.data;
  } catch (error) {
    console.error("Error al registrar usuario", error);
    throw error;
  }
};

// PATCH: solo se mandan los campos que cambian (por ejemplo { is_active: false })
export const updateUser = async (id, cambios) => {
  try {
    const response = await api.patch(`${API_URL}${id}/`, cambios);
    console.log("Usuario actualizado", response.data);
    return response.data;
  } catch (error) {
    console.error("Error al actualizar usuario", error);
    throw error;
  }
};

// Solo admin: genera una contraseña temporal para el usuario.
// Regresa { password_temporal, detail }. La temporal solo se puede ver en esta respuesta.
export const restablecerPassword = async (id) => {
  try {
    const response = await api.post(`${API_URL}${id}/restablecer-password/`);
    return response.data;
  } catch (error) {
    console.error("Error al restablecer la contraseña", error);
    throw error;
  }
};

// Cualquier usuario: cambia SU propia contraseña
export const cambiarMiPassword = async (passwordActual, passwordNueva) => {
  try {
    const response = await api.post("usuarios/me/cambiar-password/", {
      password_actual: passwordActual,
      password_nueva: passwordNueva,
    });
    return response.data;
  } catch (error) {
    console.error("Error al cambiar la contraseña", error);
    throw error;
  }
};
