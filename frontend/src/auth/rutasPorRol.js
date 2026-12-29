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
