import { useState } from "react";
import { useForm } from "react-hook-form";
import dayjs from "dayjs";
import { updateUser, restablecerPassword } from "../../services/usuarios";
import { useAuth } from "../../auth/authProvider";
import { ROLES, obtenerIniciales, obtenerColorAvatar, obtenerMensajeErrorUsuario } from "./usuariosHelpers";
import { PopupCambiarEstado } from "./PopupCambiarEstado";
import { PopupRestablecerPassword } from "./PopupRestablecerPassword";
import { PopupPasswordTemporal } from "./PopupPasswordTemporal";
import { CamposAlumno } from "./CamposAlumno";
import { CamposDocente } from "./CamposDocente";
import { convertirGrupo } from "./gruposHelpers";

// Clases que comparten todos los inputs del formulario (iguales a ModalCrearUsuario)
const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

export function ModalEditarUsuario({ usuario, onClose, onUsuarioActualizado }) {
  const { user } = useAuth();
  const [errorServidor, setErrorServidor] = useState("");
  const [mostrarPopupEstado, setMostrarPopupEstado] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);

  // Restablecer contraseña: popup de confirmación y, después, la temporal generada
  const [mostrarPopupRestablecer, setMostrarPopupRestablecer] = useState(false);
  const [restableciendo, setRestableciendo] = useState(false);
  const [passwordTemporal, setPasswordTemporal] = useState(null);

  // Perfil de alumno (null si no es alumno o si todavía no tiene perfil)
  const esAlumno = usuario.rol === "alumno";
  const perfil = usuario.perfil_alumno;

  // Valores iniciales de matrícula y grupo. El select trabaja con texto: "" = sin grupo
  let matriculaInicial = "";
  let grupoInicial = "";
  let grupoActual = null;
  if (perfil) {
    matriculaInicial = perfil.matricula;
    if (perfil.grupo !== null) {
      grupoInicial = String(perfil.grupo);
      grupoActual = perfil.grupo;
    }
  }

  // Perfil de docente (null si no es docente o si todavía no tiene perfil)
  const esDocente = usuario.rol === "docente";
  const perfilDocente = usuario.perfil_docente;

  // Valores iniciales. Los inputs trabajan con texto: un null del backend se convierte en ""
  let numeroEmpleadoInicial = "";
  let cedulaInicial = "";
  if (perfilDocente) {
    if (perfilDocente.numero_empleado) {
      numeroEmpleadoInicial = perfilDocente.numero_empleado;
    }
    if (perfilDocente.cedula) {
      cedulaInicial = perfilDocente.cedula;
    }
  }

  // El número es obligatorio si el docente aún no tiene perfil (se le va a crear)
  // o si ya tenía número (para que no se borre por accidente)
  let numeroObligatorio = false;
  if (!perfilDocente || numeroEmpleadoInicial !== "") {
    numeroObligatorio = true;
  }

  // El formulario empieza con los datos actuales del usuario
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      first_name: usuario.first_name,
      last_name: usuario.last_name,
      email: usuario.email,
      matricula: matriculaInicial,
      grupo: grupoInicial,
      numero_empleado: numeroEmpleadoInicial,
      cedula: cedulaInicial,
    },
  });

  // Datos para el encabezado
  const nombreCompleto = `${usuario.first_name} ${usuario.last_name}`;
  const fechaRegistro = dayjs(usuario.date_joined).format("DD/MM/YYYY");

  let textoRol = usuario.rol;
  if (ROLES[usuario.rol]) {
    textoRol = ROLES[usuario.rol].texto;
  }

  // El admin no puede desactivarse a sí mismo (se quedaría sin poder entrar)
  let esElMismoUsuario = false;
  if (user && user.id === usuario.id) {
    esElMismoUsuario = true;
  }

  // Texto del recuadro de contraseña: avisa si todavía no cambia su temporal
  let textoEstadoPassword = "Genera una contraseña temporal para entregársela en persona";
  if (usuario.debe_cambiar_password) {
    textoEstadoPassword = "Aún no cambia su contraseña temporal";
  }

  // Textos y colores de la barra de estado
  let textoEstado = "Inactivo";
  let colorPuntoEstado = "#bbb";
  let textoBotonEstado = "Activar";
  let clasesBotonEstado = "border-[#9FE1CB] text-[#0F6E56]";
  if (usuario.is_active) {
    textoEstado = "Activo";
    colorPuntoEstado = "#1D9E75";
    textoBotonEstado = "Desactivar";
    clasesBotonEstado = "border-[#f5ddb8] text-[#854F0B]";
  }

  // Guardar cambios de nombre, apellido y correo (y matrícula y grupo si es alumno)
  const onSubmitForm = async (datos) => {
    const cambios = {
      first_name: datos.first_name,
      last_name: datos.last_name,
      email: datos.email,
    };

    if (esAlumno) {
      cambios.matricula = datos.matricula;
      cambios.grupo = convertirGrupo(datos.grupo);
    }

    if (esDocente) {
      cambios.numero_empleado = datos.numero_empleado;
      cambios.cedula = datos.cedula;
    }

    try {
      setErrorServidor("");
      const usuarioActualizado = await updateUser(usuario.id, cambios);
      onUsuarioActualizado(usuarioActualizado);
      onClose();
    } catch (error) {
      console.error(error);

      // Mensaje según lo que responda el backend (ver usuariosHelpers.js)
      const mensaje = obtenerMensajeErrorUsuario(error, "No se pudieron guardar los cambios.");
      setErrorServidor(mensaje);
    }
  };

  // Se llama cuando el admin confirma en el popup
  // Se llama cuando el admin confirma "Sí, restablecer"
  const restablecer = async () => {
    try {
      setRestableciendo(true);
      setErrorServidor("");
      const respuesta = await restablecerPassword(usuario.id);
      setMostrarPopupRestablecer(false);
      setPasswordTemporal(respuesta.password_temporal);

      // En la tabla, el usuario queda marcado como "debe cambiar su contraseña"
      onUsuarioActualizado({ ...usuario, debe_cambiar_password: true });
    } catch (error) {
      console.error(error);
      setMostrarPopupRestablecer(false);

      let mensaje = "No se pudo restablecer la contraseña.";
      if (error.response && error.response.data && error.response.data.detail) {
        mensaje = error.response.data.detail;
      }
      setErrorServidor(mensaje);
    } finally {
      setRestableciendo(false);
    }
  };

  const cambiarEstado = async () => {
    const nuevoEstado = !usuario.is_active;

    try {
      setCambiandoEstado(true);
      setErrorServidor("");
      const usuarioActualizado = await updateUser(usuario.id, { is_active: nuevoEstado });
      onUsuarioActualizado(usuarioActualizado);
      setMostrarPopupEstado(false);
      onClose();
    } catch (error) {
      console.error(error);
      setMostrarPopupEstado(false);
      setErrorServidor("No se pudo cambiar el estado del usuario.");
    } finally {
      setCambiandoEstado(false);
    }
  };

  return (
    // <> </> (fragmento): permite regresar el modal y el popup como hermanos.
    // Si el popup estuviera dentro del fondo del modal, el clic en su fondo también cerraría el modal.
    <>
      {/* Fondo oscuro: al hacer clic fuera del modal, se cierra */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-[200] bg-[rgba(10,20,40,0.35)] flex items-center justify-center px-4"
      >
        <div
          onClick={(event) => event.stopPropagation()}
          className="w-full max-w-[520px] bg-white rounded-[14px] border border-border-ccv overflow-hidden"
        >
          <form onSubmit={handleSubmit(onSubmitForm)}>
            {/* Encabezado: avatar, nombre y datos del usuario */}
            <div className="px-6 py-5 border-b border-border-ccv flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  style={{ backgroundColor: obtenerColorAvatar(usuario) }}
                  className="w-[44px] h-[44px] rounded-full flex items-center justify-center text-[15px] font-semibold text-white flex-shrink-0"
                >
                  {obtenerIniciales(usuario)}
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-text-ccv">{nombreCompleto}</h2>
                  <p className="text-[12px] text-muted-ccv mt-0.5">
                    ID #{usuario.id} · {textoRol} · Registrado el {fechaRegistro}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-[30px] h-[30px] rounded-[7px] border border-border-ccv bg-white text-[16px] text-muted-ccv flex items-center justify-center cursor-pointer transition hover:bg-bg-ccv hover:text-text-ccv"
              >
                ×
              </button>
            </div>

            {/* Cuerpo */}
            <div className="p-6 flex flex-col gap-4">
              {/* Error que regresa el backend */}
              {errorServidor && (
                <div className="px-4 py-3 bg-danger-bg-ccv border border-danger-border-ccv rounded-[8px] text-[12px] text-danger-ccv font-medium">
                  {errorServidor}
                </div>
              )}

              {/* Barra de estado con el botón Desactivar / Activar */}
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-bg-ccv rounded-[8px] border border-border-ccv">
                <div className="flex items-center gap-2.5">
                  <span
                    style={{ backgroundColor: colorPuntoEstado }}
                    className="w-2 h-2 rounded-full"
                  ></span>
                  <span className="text-[13px] font-medium text-text-ccv">{textoEstado}</span>
                </div>

                {esElMismoUsuario ? (
                  <span className="text-[11px] text-muted-ccv">No puedes desactivar tu propia cuenta</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMostrarPopupEstado(true)}
                    className={`text-[12px] font-medium px-3 py-[5px] rounded-[7px] border bg-white cursor-pointer transition hover:bg-bg-ccv ${clasesBotonEstado}`}
                  >
                    {textoBotonEstado}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Nombre */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="editar_first_name" className={CLASES_LABEL}>
                    Nombre
                  </label>
                  <input
                    id="editar_first_name"
                    type="text"
                    placeholder="Nombre"
                    className={CLASES_INPUT}
                    {...register("first_name", {
                      required: "El nombre es obligatorio",
                    })}
                  />
                  {errors.first_name && (
                    <span className="text-[11px] text-danger-ccv">
                      {errors.first_name.message}
                    </span>
                  )}
                </div>

                {/* Apellido */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="editar_last_name" className={CLASES_LABEL}>
                    Apellido
                  </label>
                  <input
                    id="editar_last_name"
                    type="text"
                    placeholder="Apellido"
                    className={CLASES_INPUT}
                    {...register("last_name", {
                      required: "El apellido es obligatorio",
                    })}
                  />
                  {errors.last_name && (
                    <span className="text-[11px] text-danger-ccv">
                      {errors.last_name.message}
                    </span>
                  )}
                </div>

                {/* Correo */}
                <div className="col-span-2 flex flex-col gap-1.5">
                  <label htmlFor="editar_email" className={CLASES_LABEL}>
                    Correo electrónico
                  </label>
                  <input
                    id="editar_email"
                    type="email"
                    placeholder="correo@ccv.edu.mx"
                    className={CLASES_INPUT}
                    {...register("email", {
                      required: "El correo es obligatorio",
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: "Ingresa un correo válido",
                      },
                    })}
                  />
                  {errors.email && (
                    <span className="text-[11px] text-danger-ccv">
                      {errors.email.message}
                    </span>
                  )}
                </div>
              </div>

              {/* Matrícula y grupo: solo para alumnos */}
              {esAlumno && (
                <CamposAlumno register={register} errors={errors} grupoActual={grupoActual} />
              )}

              {/* Número de empleado y cédula: solo para docentes */}
              {esDocente && (
                <CamposDocente register={register} errors={errors} numeroObligatorio={numeroObligatorio} />
              )}

              {/* Contraseña: el admin genera una temporal (no se muestra para su propia cuenta) */}
              {!esElMismoUsuario && (
                <div className="px-3.5 py-2.5 bg-info-bg-ccv rounded-[8px] border border-[#B5D4F4] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-medium text-[#0C447C]">Contraseña</p>
                    <p className="text-[11px] text-[#185FA5] mt-0.5">{textoEstadoPassword}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMostrarPopupRestablecer(true)}
                    className="flex-shrink-0 text-[12px] font-medium px-3 py-[5px] rounded-[7px] border border-[#85B7EB] bg-white text-[#185FA5] cursor-pointer transition hover:bg-[#f0f6fc]"
                  >
                    Restablecer contraseña
                  </button>
                </div>
              )}
            </div>

            {/* Pie */}
            <div className="px-6 py-4 border-t border-border-ccv flex items-center justify-between gap-2">
              <p className="text-[11px] text-muted-ccv">Rol: {textoRol} (no editable aquí)</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-bg-ccv text-muted-ccv border border-border-ccv px-4 py-2 rounded-[8px] text-[13px] cursor-pointer transition hover:bg-[#eaedf3]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-primary-ccv text-white px-5 py-2 rounded-[8px] text-[13px] font-medium cursor-pointer flex items-center gap-1.5 transition hover:bg-[#0f2548] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8l3.5 3.5L13 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {isSubmitting ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Popup de confirmación (encima del modal) */}
      {mostrarPopupEstado && (
        <PopupCambiarEstado
          tipo="usuario"
          nombre={nombreCompleto}
          estaActivo={usuario.is_active}
          mensajeDesactivar="ya no podrá iniciar sesión en el sistema. Su historial académico se conservará completamente."
          mensajeActivar="podrá iniciar sesión nuevamente en el sistema."
          onCancelar={() => setMostrarPopupEstado(false)}
          onConfirmar={cambiarEstado}
          estaGuardando={cambiandoEstado}
        />
      )}

      {/* Confirmar el restablecimiento */}
      {mostrarPopupRestablecer && (
        <PopupRestablecerPassword
          nombre={nombreCompleto}
          onCancelar={() => setMostrarPopupRestablecer(false)}
          onConfirmar={restablecer}
          estaGuardando={restableciendo}
        />
      )}

      {/* La temporal generada (solo se puede ver aquí) */}
      {passwordTemporal && (
        <PopupPasswordTemporal
          titulo="Contraseña restablecida"
          nombre={nombreCompleto}
          passwordTemporal={passwordTemporal}
          onCerrar={() => setPasswordTemporal(null)}
        />
      )}
    </>
  );
}
