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

// Convierte el error que regresa el backend al crear/editar un usuario en un mensaje para mostrar.
// DRF manda los errores por campo, por ejemplo: { matricula: ["Ya existe un alumno con la matrícula X."] }
export function obtenerMensajeErrorUsuario(error, mensajePorDefecto) {
  if (!error.response || !error.response.data) {
    return mensajePorDefecto;
  }

  const datosError = error.response.data;

  if (datosError.matricula) {
    return datosError.matricula[0];
  }
  if (datosError.numero_empleado) {
    return datosError.numero_empleado[0];
  }
  if (datosError.cedula) {
    return datosError.cedula[0];
  }
  if (datosError.email) {
    return "Ya existe un usuario con ese correo.";
  }
  // La contraseña puede tener varios problemas a la vez: se muestran todos juntos
  if (datosError.password) {
    return datosError.password.join(" ");
  }
  return mensajePorDefecto;
}

// Texto de la columna "Matrícula / No. empleado": la matrícula si es alumno, el número si es docente.
// Regresa "" si no tiene (admin, o un perfil sin ese dato)
export function obtenerIdentificador(usuario) {
  if (usuario.perfil_alumno && usuario.perfil_alumno.matricula) {
    return usuario.perfil_alumno.matricula;
  }
  if (usuario.perfil_docente && usuario.perfil_docente.numero_empleado) {
    return usuario.perfil_docente.numero_empleado;
  }
  return "";
}
