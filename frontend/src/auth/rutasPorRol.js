// Página de inicio de cada rol: a dónde se manda al usuario al iniciar sesión,
// o cuando intenta abrir una página que no es de su rol.
const RUTA_INICIO_POR_ROL = {
  admin: "/dashboard-admin",
  docente: "/docente",
  alumno: "/alumno",
};

// Regresa la ruta de inicio del rol, o null si el rol no es ninguno de los conocidos
export function obtenerRutaInicio(rol) {
  if (RUTA_INICIO_POR_ROL[rol]) {
    return RUTA_INICIO_POR_ROL[rol];
  }
  return null;
}

// Página donde el usuario cambia la contraseña temporal que le dio el admin
export const RUTA_CAMBIAR_PASSWORD = "/cambiar-password";

// A dónde va el usuario al iniciar sesión (o al abrir "/"):
// si tiene una contraseña temporal, primero a cambiarla; si no, al inicio de su rol
export function obtenerRutaDespuesDeLogin(usuario) {
  if (usuario.debe_cambiar_password) {
    return RUTA_CAMBIAR_PASSWORD;
  }
  return obtenerRutaInicio(usuario.rol);
}
