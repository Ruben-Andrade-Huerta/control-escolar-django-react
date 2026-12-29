import { useState } from "react";
import { useForm } from "react-hook-form";
import { registerUser } from "../../services/usuarios";
import { CamposAlumno } from "./CamposAlumno";
import { CamposDocente } from "./CamposDocente";
import { obtenerMensajeErrorUsuario } from "./usuariosHelpers";
import { convertirGrupo } from "./gruposHelpers";

// Opciones de rol que se muestran como tarjetas (igual que en el mockup)
const OPCIONES_DE_ROL = [
  {
    valor: "admin",
    texto: "Administrador",
    etiqueta: "Admin",
    descripcion: "Acceso total al sistema",
    colorPunto: "#185FA5",
    colorAvatar: "#185FA5",
    clasesEtiqueta: "bg-info-bg-ccv text-[#185FA5]",
  },
  {
    valor: "docente",
    texto: "Docente",
    etiqueta: "Docente",
    descripcion: "Grupos, calif. y asistencias",
    colorPunto: "#0F6E56",
    colorAvatar: "#0F6E56",
    clasesEtiqueta: "bg-success-bg-ccv text-success-ccv",
  },
  {
    valor: "alumno",
    texto: "Alumno",
    etiqueta: "Alumno",
    descripcion: "Solo sus propios datos",
    colorPunto: "#854F0B",
    colorAvatar: "#1a3a6b",
    clasesEtiqueta: "bg-warning-bg-ccv text-warning-ccv",
  },
];

// Clases que comparten todos los inputs del formulario
const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

export function ModalCrearUsuario({ onClose, onUsuarioCreado }) {
  const [errorServidor, setErrorServidor] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      rol: "alumno",
    },
  });

  // Valores que se usan para la vista previa (se actualizan mientras se escribe)
  const nombre = watch("first_name");
  const apellido = watch("last_name");
  const rolSeleccionado = watch("rol");

  let iniciales = "";
  if (nombre) {
    iniciales = iniciales + nombre[0];
  }
  if (apellido) {
    iniciales = iniciales + apellido[0];
  }
  iniciales = iniciales.toUpperCase();

  let nombrePreview = "Nombre del usuario";
  if (nombre || apellido) {
    nombrePreview = `${nombre || ""} ${apellido || ""}`;
  }

  const opcionSeleccionada = OPCIONES_DE_ROL.find(
    (opcion) => opcion.valor === rolSeleccionado
  );

  let colorAvatarPreview = "#cccccc";
  if (iniciales) {
    colorAvatarPreview = opcionSeleccionada.colorAvatar;
  }

  const onSubmitform = async (datos) => {
    // Solo se mandan los campos que espera el backend
    const nuevoUsuario = {
      first_name: datos.first_name,
      last_name: datos.last_name,
      email: datos.email,
      rol: datos.rol,
      password: datos.password,
    };

    // Si es alumno, también se manda su perfil: matrícula y grupo
    if (datos.rol === "alumno") {
      nuevoUsuario.matricula = datos.matricula;
      nuevoUsuario.grupo = convertirGrupo(datos.grupo);
    }

    // Si es docente, su perfil: número de empleado y cédula (la cédula puede ir vacía)
    if (datos.rol === "docente") {
      nuevoUsuario.numero_empleado = datos.numero_empleado;
      nuevoUsuario.cedula = datos.cedula;
    }

    try {
      setErrorServidor("");
      const usuarioCreado = await registerUser(nuevoUsuario);
      onUsuarioCreado(usuarioCreado);
      onClose();
    } catch (error) {
      console.error(error);

      // Mensaje según lo que responda el backend (ver usuariosHelpers.js)
      const mensaje = obtenerMensajeErrorUsuario(error, "No se pudo crear el usuario. Inténtalo de nuevo.");
      setErrorServidor(mensaje);
    }
  };

  return (
    // Fondo oscuro: al hacer clic fuera del modal, se cierra
    <div
      onClick={onClose}
      className="fixed inset-0 z-[200] bg-[rgba(10,20,40,0.35)] flex items-center justify-center px-4"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[520px] bg-white rounded-[14px] border border-border-ccv overflow-hidden"
      >
        <form onSubmit={handleSubmit(onSubmitform)}>
          {/* Encabezado */}
          <div className="px-6 py-5 border-b border-border-ccv flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-[38px] h-[38px] rounded-[10px] bg-info-bg-ccv flex items-center justify-center flex-shrink-0">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <circle cx="7" cy="6" r="3.5" stroke="#185FA5" strokeWidth="1.3" />
                  <path d="M1 16c0-3.3 2.7-6 6-6h0" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" />
                  <path d="M13 11v4M11 13h4" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <h2 className="text-[16px] font-semibold text-text-ccv">Nuevo usuario</h2>
                <p className="text-[12px] text-muted-ccv mt-0.5">
                  Completa los datos para registrar al usuario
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

            {/* Vista previa del usuario */}
            <div className="flex items-center gap-3.5 px-3.5 py-3 bg-bg-ccv rounded-[8px] border border-border-ccv">
              <div
                style={{ backgroundColor: colorAvatarPreview }}
                className="w-[46px] h-[46px] rounded-full flex items-center justify-center text-[15px] font-semibold text-white flex-shrink-0"
              >
                {iniciales || "?"}
              </div>
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-text-ccv">{nombrePreview}</p>
                <p className="text-[11px] text-muted-ccv mt-0.5">
                  Las iniciales se generan automáticamente
                </p>
              </div>
              <span
                className={`text-[11px] font-medium px-2.5 py-[3px] rounded-[10px] ${opcionSeleccionada.clasesEtiqueta}`}
              >
                {opcionSeleccionada.etiqueta}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Nombre */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="first_name" className={CLASES_LABEL}>
                  Nombre
                </label>
                <input
                  id="first_name"
                  type="text"
                  placeholder="Ej. Juan"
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
                <label htmlFor="last_name" className={CLASES_LABEL}>
                  Apellido
                </label>
                <input
                  id="last_name"
                  type="text"
                  placeholder="Ej. Pérez López"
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
                <label htmlFor="email" className={CLASES_LABEL}>
                  Correo electrónico
                </label>
                <input
                  id="email"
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

              {/* Contraseña */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="password" className={CLASES_LABEL}>
                  Contraseña
                </label>
                <input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className={CLASES_INPUT}
                  {...register("password", {
                    required: "La contraseña es obligatoria",
                    minLength: {
                      value: 8,
                      message: "Mínimo 8 caracteres",
                    },
                  })}
                />
                {errors.password && (
                  <span className="text-[11px] text-danger-ccv">
                    {errors.password.message}
                  </span>
                )}
              </div>

              {/* Confirmar contraseña */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="password_confirmation" className={CLASES_LABEL}>
                  Confirmar contraseña
                </label>
                <input
                  id="password_confirmation"
                  type="password"
                  placeholder="••••••••"
                  className={CLASES_INPUT}
                  {...register("password_confirmation", {
                    validate: (value) => {
                      const passwordActual = watch("password");

                      // Validación 1: Debe existir
                      if (!value) {
                        return "Debes confirmar la contraseña";
                      }

                      // Validación 2: Deben coincidir
                      if (value !== passwordActual) {
                        return "Las contraseñas no coinciden";
                      }

                      // Todo está bien ✅
                      return true;
                    },
                  })}
                />
                {errors.password_confirmation && (
                  <span className="text-[11px] text-danger-ccv">
                    {errors.password_confirmation.message}
                  </span>
                )}
              </div>
            </div>

            {/* Rol: cada tarjeta es un radio button escondido */}
            <div className="flex flex-col gap-1.5">
              <span className={CLASES_LABEL}>Rol del usuario</span>
              <div className="grid grid-cols-3 gap-2 mt-1">
                {OPCIONES_DE_ROL.map((opcion) => {
                  const estaSeleccionada = rolSeleccionado === opcion.valor;

                  let clasesTarjeta = "border border-border-ccv hover:border-primary-ccv hover:bg-[#f0f5fb]";
                  if (estaSeleccionada) {
                    clasesTarjeta = "border-[1.5px] border-primary-ccv bg-info-bg-ccv";
                  }

                  return (
                    <label
                      key={opcion.valor}
                      className={`rounded-[8px] px-3 py-2.5 cursor-pointer transition ${clasesTarjeta}`}
                    >
                      <input
                        type="radio"
                        value={opcion.valor}
                        className="sr-only"
                        {...register("rol")}
                      />
                      <div
                        style={{ backgroundColor: opcion.colorPunto }}
                        className="w-2 h-2 rounded-full mb-1.5"
                      ></div>
                      <p className="text-[13px] font-semibold text-text-ccv">{opcion.texto}</p>
                      <p className="text-[11px] text-muted-ccv mt-0.5">{opcion.descripcion}</p>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Matrícula y grupo: solo cuando el rol elegido es Alumno */}
            {rolSeleccionado === "alumno" && (
              <CamposAlumno register={register} errors={errors} grupoActual={null} />
            )}

            {/* Número de empleado y cédula: solo cuando el rol elegido es Docente */}
            {rolSeleccionado === "docente" && (
              <CamposDocente register={register} errors={errors} numeroObligatorio={true} />
            )}
          </div>

          {/* Pie */}
          <div className="px-6 py-4 border-t border-border-ccv flex items-center justify-end gap-2">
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
              {isSubmitting ? "Creando..." : "Crear usuario"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
