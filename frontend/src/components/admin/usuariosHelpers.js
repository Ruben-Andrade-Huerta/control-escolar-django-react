// Funciones y constantes que comparten la tabla de usuarios y el modal de editar

// Colores del avatar (iguales al mockup); a cada usuario le toca uno según su id
export const COLORES_AVATAR = ["#185FA5", "#0F6E56", "#854F0B", "#1a3a6b", "#7F77DD", "#C0392B"];

// Texto y colores de la etiqueta de cada rol
export const ROLES = {
  admin: { texto: "Administrador", clases: "bg-info-bg-ccv text-[#185FA5]" },
  docente: { texto: "Docente", clases: "bg-success-bg-ccv text-success-ccv" },
  alumno: { texto: "Alumno", clases: "bg-warning-bg-ccv text-warning-ccv" },
};

export function obtenerIniciales(usuario) {
  let iniciales = "";
  if (usuario.first_name) {
    iniciales = iniciales + usuario.first_name[0];
  }
  if (usuario.last_name) {
    iniciales = iniciales + usuario.last_name[0];
  }
  return iniciales.toUpperCase();
}

export function obtenerColorAvatar(usuario) {
  const posicion = usuario.id % COLORES_AVATAR.length;
  return COLORES_AVATAR[posicion];
}
