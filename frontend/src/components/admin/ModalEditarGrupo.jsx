import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { updateGrupo, deleteGrupo } from "../../services/grupos";
import { fetchAlumnosDeGrupo } from "../../services/alumnos";
import { TURNOS, GRADOS, LETRAS, obtenerNivel, obtenerTextoIcono } from "./gruposHelpers";
import { obtenerIniciales, obtenerColorAvatar } from "./usuariosHelpers";
import { PopupCambiarEstado } from "./PopupCambiarEstado";
import { PopupEliminar } from "./PopupEliminar";

// Clases que comparten todos los inputs del formulario (iguales a ModalCrearGrupo)
const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv cursor-pointer";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

export function ModalEditarGrupo({ grupo, onClose, onGrupoActualizado, onGrupoEliminado }) {
  const [errorServidor, setErrorServidor] = useState("");
  const [mostrarPopupEstado, setMostrarPopupEstado] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const [mostrarPopupEliminar, setMostrarPopupEliminar] = useState(false);
  const [eliminando, setEliminando] = useState(false);

  // Alumnos del grupo (se piden al abrir el modal)
  const [alumnos, setAlumnos] = useState([]);
  const [cargandoAlumnos, setCargandoAlumnos] = useState(true);

  useEffect(() => {
    async function cargarAlumnos() {
      try {
        const lista = await fetchAlumnosDeGrupo(grupo.id);
        setAlumnos(lista);
      } catch (error) {
        console.error(error);
      } finally {
        setCargandoAlumnos(false);
      }
    }
    cargarAlumnos();
  }, [grupo.id]);

  // El formulario empieza con los datos actuales del grupo.
  // Los selects trabajan con texto, por eso el grado se convierte con String()
  const { register, handleSubmit, watch, formState: { isSubmitting } } = useForm({
    defaultValues: {
      grado: String(grupo.grado),
      letra: grupo.letra,
      turno: grupo.turno,
    },
  });

  // Nombre que quedará al guardar (para avisar si cambia)
  const gradoElegido = Number(watch("grado"));
  const letraElegida = watch("letra");
  const nombreNuevo = `${gradoElegido}°${letraElegida}`;

  let avisoNombre = "";
  if (nombreNuevo !== grupo.nombre) {
    avisoNombre = `Se guardará como ${nombreNuevo} · ${obtenerNivel(gradoElegido)}`;
  }

  // Datos para el encabezado
  let textoTurno = grupo.turno;
  if (TURNOS[grupo.turno]) {
    textoTurno = TURNOS[grupo.turno].texto;
  }
  const subtitulo = `ID #${grupo.id} · ${grupo.grado}° Grado · ${obtenerNivel(grupo.grado)} · ${textoTurno}`;

  // Textos y colores de la barra de estado
  let textoEstado = "Inactivo";
  let colorPuntoEstado = "#bbb";
  let textoBotonEstado = "Activar";
  let clasesBotonEstado = "border-[#9FE1CB] text-[#0F6E56]";
  if (grupo.is_active) {
    textoEstado = "Activo";
    colorPuntoEstado = "#1D9E75";
    textoBotonEstado = "Desactivar";
    clasesBotonEstado = "border-[#f5ddb8] text-[#854F0B]";
  }

  // Eliminar protegido: solo si el grupo no tiene alumnos ni materias (el backend también lo revisa)
  const sePuedeEliminar = grupo.total_alumnos === 0 && grupo.total_materias === 0;
  let razonNoEliminar = "";
  if (!sePuedeEliminar) {
    razonNoEliminar = `No se puede eliminar: tiene ${grupo.total_alumnos} alumno(s) y ${grupo.total_materias} materia(s). Puedes desactivarlo.`;
  }

  // Guardar cambios de grado, letra y turno
  const onSubmitForm = async (datos) => {
    const cambios = {
      grado: Number(datos.grado),
      letra: datos.letra,
      turno: datos.turno,
    };

    try {
      setErrorServidor("");
      const grupoActualizado = await updateGrupo(grupo.id, cambios);
      onGrupoActualizado(grupoActualizado);
      onClose();
    } catch (error) {
      console.error(error);

      // Si el grupo ya existe, el backend lo explica en non_field_errors
      let mensaje = "No se pudieron guardar los cambios.";
      if (error.response && error.response.data && error.response.data.non_field_errors) {
        mensaje = error.response.data.non_field_errors[0];
      }
      setErrorServidor(mensaje);
    }
  };

  // Se llama cuando el admin confirma en el popup
  const cambiarEstado = async () => {
    const nuevoEstado = !grupo.is_active;

    try {
      setCambiandoEstado(true);
      setErrorServidor("");
      const grupoActualizado = await updateGrupo(grupo.id, { is_active: nuevoEstado });
      onGrupoActualizado(grupoActualizado);
      setMostrarPopupEstado(false);
      onClose();
    } catch (error) {
      console.error(error);
      setMostrarPopupEstado(false);
      setErrorServidor("No se pudo cambiar el estado del grupo.");
    } finally {
      setCambiandoEstado(false);
    }
  };

  // Se llama cuando el admin escribe ELIMINAR y confirma
  const eliminarGrupo = async () => {
    try {
      setEliminando(true);
      setErrorServidor("");
      await deleteGrupo(grupo.id);
      onGrupoEliminado(grupo.id);
      setMostrarPopupEliminar(false);
      onClose();
    } catch (error) {
      console.error(error);
      setMostrarPopupEliminar(false);

      // Si el backend no lo permitió, explica por qué en "detail"
      let mensaje = "No se pudo eliminar el grupo.";
      if (error.response && error.response.data && error.response.data.detail) {
        mensaje = error.response.data.detail;
      }
      setErrorServidor(mensaje);
    } finally {
      setEliminando(false);
    }
  };

  // Texto del contador de alumnos: "(3)"
  let textoCantidadAlumnos = "";
  if (alumnos.length > 0) {
    textoCantidadAlumnos = `(${alumnos.length})`;
  }

  return (
    // Fragmento: el modal y el popup son hermanos (igual que en ModalEditarUsuario)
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
            {/* Encabezado: cuadrito, nombre y datos del grupo */}
            <div className="px-6 py-5 border-b border-border-ccv flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-[44px] h-[44px] rounded-[10px] bg-info-bg-ccv flex items-center justify-center text-[15px] font-bold text-[#185FA5] flex-shrink-0">
                  {obtenerTextoIcono(grupo.nombre)}
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-text-ccv">Grupo {grupo.nombre}</h2>
                  <p className="text-[12px] text-muted-ccv mt-0.5">{subtitulo}</p>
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
                  <span style={{ backgroundColor: colorPuntoEstado }} className="w-2 h-2 rounded-full"></span>
                  <span className="text-[13px] font-medium text-text-ccv">{textoEstado}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMostrarPopupEstado(true)}
                    className={`text-[12px] font-medium px-3 py-[5px] rounded-[7px] border bg-white cursor-pointer transition hover:bg-bg-ccv ${clasesBotonEstado}`}
                  >
                    {textoBotonEstado}
                  </button>
                  {/* Eliminar: deshabilitado si tiene registros relacionados (ver razonNoEliminar) */}
                  <button
                    type="button"
                    onClick={() => setMostrarPopupEliminar(true)}
                    disabled={!sePuedeEliminar}
                    title={razonNoEliminar}
                    className="text-[12px] font-medium px-3 py-[5px] rounded-[7px] border border-[#f5c0b8] text-[#A32D2D] bg-white cursor-pointer transition hover:bg-[#FCEBEB] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white"
                  >
                    Eliminar
                  </button>
                </div>
              </div>

              {/* Por qué no se puede eliminar */}
              {!sePuedeEliminar && (
                <p className="text-[11px] text-muted-ccv -mt-2">{razonNoEliminar}</p>
              )}

              {/* Grado, letra y turno */}
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="editar_grado" className={CLASES_LABEL}>
                    Grado
                  </label>
                  <select id="editar_grado" className={CLASES_INPUT} {...register("grado")}>
                    {GRADOS.map((numero) => (
                      <option key={numero} value={numero}>
                        {numero}° Grado
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="editar_letra" className={CLASES_LABEL}>
                    Grupo
                  </label>
                  <select id="editar_letra" className={CLASES_INPUT} {...register("letra")}>
                    {LETRAS.map((opcion) => (
                      <option key={opcion} value={opcion}>
                        {opcion}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="editar_turno" className={CLASES_LABEL}>
                    Turno
                  </label>
                  <select id="editar_turno" className={CLASES_INPUT} {...register("turno")}>
                    <option value="matutino">Matutino</option>
                    <option value="vespertino">Vespertino</option>
                  </select>
                </div>
              </div>

              {/* Aviso cuando el nombre va a cambiar */}
              {avisoNombre && (
                <p className="text-[12px] text-[#185FA5] -mt-1">{avisoNombre}</p>
              )}

              {/* Alumnos asignados (solo lectura) */}
              <div>
                <p className={`${CLASES_LABEL} mb-2`}>
                  Alumnos asignados{" "}
                  <span className="font-normal text-[#aaa]">{textoCantidadAlumnos}</span>
                </p>

                {cargandoAlumnos && (
                  <p className="text-[13px] text-muted-ccv py-2">Cargando alumnos...</p>
                )}

                {!cargandoAlumnos && alumnos.length === 0 && (
                  <p className="text-[13px] text-[#bbb] italic py-2">Sin alumnos asignados aún</p>
                )}

                {!cargandoAlumnos && alumnos.length > 0 && (
                  <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto">
                    {alumnos.map((alumno) => (
                      <div
                        key={alumno.id}
                        className="flex items-center gap-2.5 px-2.5 py-[7px] rounded-[8px] bg-bg-ccv border border-border-ccv text-[13px]"
                      >
                        <div
                          style={{ backgroundColor: obtenerColorAvatar(alumno.usuario) }}
                          className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-semibold text-white flex-shrink-0"
                        >
                          {obtenerIniciales(alumno.usuario)}
                        </div>
                        <span className="flex-1 text-text-ccv">
                          {alumno.usuario.first_name} {alumno.usuario.last_name}
                        </span>
                        <span className="text-[11px] text-muted-ccv">{alumno.matricula}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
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
                {isSubmitting ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Popup de confirmación (encima del modal) */}
      {mostrarPopupEstado && (
        <PopupCambiarEstado
          tipo="grupo"
          nombre={grupo.nombre}
          estaActivo={grupo.is_active}
          mensajeDesactivar="quedará marcado como inactivo. Sus alumnos y su historial se conservan."
          mensajeActivar="volverá a estar activo."
          onCancelar={() => setMostrarPopupEstado(false)}
          onConfirmar={cambiarEstado}
          estaGuardando={cambiandoEstado}
        />
      )}

      {/* Popup para eliminar (pide escribir ELIMINAR) */}
      {mostrarPopupEliminar && (
        <PopupEliminar
          tipo="grupo"
          nombre={grupo.nombre}
          onCancelar={() => setMostrarPopupEliminar(false)}
          onConfirmar={eliminarGrupo}
          estaEliminando={eliminando}
        />
      )}
    </>
  );
}
