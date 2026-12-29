import { useState } from "react";
import { useForm } from "react-hook-form";
import { updateMateria, deleteMateria } from "../../services/materias";
import { obtenerColorMateria, obtenerInicialesMateria } from "./materiasHelpers";
import { TURNOS } from "./gruposHelpers";
import { PopupCambiarEstado } from "./PopupCambiarEstado";
import { PopupEliminar } from "./PopupEliminar";

// Clases que comparten todos los inputs del formulario (iguales a ModalCrearMateria)
const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

export function ModalEditarMateria({ materia, onClose, onMateriaActualizada, onMateriaEliminada }) {
  const [errorServidor, setErrorServidor] = useState("");
  const [mostrarPopupEstado, setMostrarPopupEstado] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const [mostrarPopupEliminar, setMostrarPopupEliminar] = useState(false);
  const [eliminando, setEliminando] = useState(false);

  // El formulario empieza con los datos actuales de la materia
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      nombre: materia.nombre,
      clave: materia.clave,
    },
  });

  const asignaciones = materia.asignaciones;

  // Subtítulo del encabezado: "Clave: MAT01 · 12 grupos asignados"
  let textoGrupos = `${asignaciones.length} grupos asignados`;
  if (asignaciones.length === 1) {
    textoGrupos = "1 grupo asignado";
  }
  if (asignaciones.length === 0) {
    textoGrupos = "Sin grupos asignados";
  }
  const subtitulo = `ID #${materia.id} · Clave: ${materia.clave} · ${textoGrupos}`;

  // Textos y colores de la barra de estado
  let textoEstado = "Inactiva";
  let colorPuntoEstado = "#bbb";
  let textoBotonEstado = "Activar";
  let clasesBotonEstado = "border-[#9FE1CB] text-[#0F6E56]";
  if (materia.is_active) {
    textoEstado = "Activa";
    colorPuntoEstado = "#1D9E75";
    textoBotonEstado = "Desactivar";
    clasesBotonEstado = "border-[#f5ddb8] text-[#854F0B]";
  }

  // Texto del contador de grupos: "(12)"
  let textoCantidadGrupos = "";
  if (asignaciones.length > 0) {
    textoCantidadGrupos = `(${asignaciones.length})`;
  }

  // Eliminar protegido: solo si la materia nunca se asignó a un grupo.
  // total_asignaciones cuenta también las inactivas (que no aparecen en la lista de abajo)
  const sePuedeEliminar = materia.total_asignaciones === 0;
  let razonNoEliminar = "";
  if (!sePuedeEliminar) {
    razonNoEliminar = `No se puede eliminar: está asignada a ${materia.total_asignaciones} grupo(s). Puedes desactivarla.`;
  }

  // Guardar cambios de nombre y clave
  const onSubmitForm = async (datos) => {
    const cambios = {
      nombre: datos.nombre.trim(),
      clave: datos.clave.trim().toUpperCase(),
    };

    try {
      setErrorServidor("");
      const materiaActualizada = await updateMateria(materia.id, cambios);
      onMateriaActualizada(materiaActualizada);
      onClose();
    } catch (error) {
      console.error(error);

      // Igual que en Crear: si el backend explica el problema, el mensaje va debajo del campo
      let datosError = null;
      if (error.response && error.response.data) {
        datosError = error.response.data;
      }

      let huboErrorDeCampo = false;
      if (datosError && datosError.nombre) {
        setError("nombre", { type: "servidor", message: datosError.nombre[0] });
        huboErrorDeCampo = true;
      }
      if (datosError && datosError.clave) {
        setError("clave", { type: "servidor", message: datosError.clave[0] });
        huboErrorDeCampo = true;
      }

      if (!huboErrorDeCampo) {
        setErrorServidor("No se pudieron guardar los cambios.");
      }
    }
  };

  // Se llama cuando el admin confirma en el popup
  const cambiarEstado = async () => {
    const nuevoEstado = !materia.is_active;

    try {
      setCambiandoEstado(true);
      setErrorServidor("");
      const materiaActualizada = await updateMateria(materia.id, { is_active: nuevoEstado });
      onMateriaActualizada(materiaActualizada);
      setMostrarPopupEstado(false);
      onClose();
    } catch (error) {
      console.error(error);
      setMostrarPopupEstado(false);
      setErrorServidor("No se pudo cambiar el estado de la materia.");
    } finally {
      setCambiandoEstado(false);
    }
  };

  // Se llama cuando el admin escribe ELIMINAR y confirma
  const eliminarMateria = async () => {
    try {
      setEliminando(true);
      setErrorServidor("");
      await deleteMateria(materia.id);
      onMateriaEliminada(materia.id);
      setMostrarPopupEliminar(false);
      onClose();
    } catch (error) {
      console.error(error);
      setMostrarPopupEliminar(false);

      // Si el backend no lo permitió, explica por qué en "detail"
      let mensaje = "No se pudo eliminar la materia.";
      if (error.response && error.response.data && error.response.data.detail) {
        mensaje = error.response.data.detail;
      }
      setErrorServidor(mensaje);
    } finally {
      setEliminando(false);
    }
  };

  return (
    // Fragmento: el modal y el popup son hermanos (igual que en ModalEditarGrupo)
    <>
      {/* Fondo oscuro: al hacer clic fuera del modal, se cierra */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-[200] bg-[rgba(10,20,40,0.35)] flex items-center justify-center px-4"
      >
        <div
          onClick={(event) => event.stopPropagation()}
          className="w-full max-w-[540px] bg-white rounded-[14px] border border-border-ccv overflow-hidden"
        >
          <form onSubmit={handleSubmit(onSubmitForm)}>
            {/* Encabezado: cuadrito de color, nombre y datos de la materia */}
            <div className="px-6 py-5 border-b border-border-ccv flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  style={{ backgroundColor: obtenerColorMateria(materia.id) }}
                  className="w-[44px] h-[44px] rounded-[10px] flex items-center justify-center text-[14px] font-bold text-white flex-shrink-0"
                >
                  {obtenerInicialesMateria(materia.nombre)}
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-text-ccv">{materia.nombre}</h2>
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
              {/* Error general que regresa el backend */}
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

              {/* Nombre */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="editar_materia_nombre" className={CLASES_LABEL}>
                  Nombre de la materia
                </label>
                <input
                  id="editar_materia_nombre"
                  type="text"
                  placeholder="Ej. Matemáticas I"
                  className={CLASES_INPUT}
                  {...register("nombre", {
                    required: "El nombre es obligatorio",
                    maxLength: { value: 100, message: "Máximo 100 caracteres" },
                  })}
                />
                {errors.nombre && (
                  <span className="text-[11px] text-danger-ccv">{errors.nombre.message}</span>
                )}
              </div>

              {/* Clave */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="editar_materia_clave" className={CLASES_LABEL}>
                  Clave
                </label>
                <input
                  id="editar_materia_clave"
                  type="text"
                  placeholder="Ej. MAT01"
                  className={`${CLASES_INPUT} font-mono tracking-wider uppercase`}
                  {...register("clave", {
                    required: "La clave es obligatoria",
                    maxLength: { value: 20, message: "Máximo 20 caracteres" },
                  })}
                />
                {errors.clave && (
                  <span className="text-[11px] text-danger-ccv">{errors.clave.message}</span>
                )}
              </div>

              {/* Grupos donde se imparte (solo lectura) */}
              <div>
                <p className={`${CLASES_LABEL} mb-2`}>
                  Grupos donde se imparte{" "}
                  <span className="font-normal text-[#aaa]">{textoCantidadGrupos}</span>
                </p>

                {asignaciones.length === 0 && (
                  <p className="text-[13px] text-[#bbb] italic py-2">Sin grupos asignados aún</p>
                )}

                {asignaciones.length > 0 && (
                  <div className="flex flex-col gap-1.5 max-h-[180px] overflow-y-auto">
                    {asignaciones.map((asignacion) => {
                      // Etiqueta del turno con sus colores (Matutino / Vespertino)
                      let turno = { texto: asignacion.turno, clases: "bg-[#f0f2f7] text-[#555]" };
                      if (TURNOS[asignacion.turno]) {
                        turno = TURNOS[asignacion.turno];
                      }

                      return (
                        <div
                          key={asignacion.id}
                          className="flex items-center gap-2.5 px-2.5 py-[7px] rounded-[8px] bg-bg-ccv border border-border-ccv text-[13px]"
                        >
                          <span className="min-w-[40px] text-center text-[11px] font-semibold px-[7px] py-[2px] rounded-[6px] bg-info-bg-ccv text-[#0C447C]">
                            {asignacion.grupo_nombre}
                          </span>
                          <span className={`text-[10px] font-medium px-2 py-[2px] rounded-[10px] ${turno.clases}`}>
                            {turno.texto}
                          </span>
                          <div className="flex-1 flex items-center justify-end gap-2 min-w-0">
                            <div className="w-6 h-6 rounded-full bg-[#1a3a6b] flex items-center justify-center text-[9px] font-semibold text-white flex-shrink-0">
                              {obtenerInicialesMateria(asignacion.docente)}
                            </div>
                            <span className="text-text-ccv truncate">{asignacion.docente}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <p className="mt-2 px-3 py-2 bg-[#f8f9fc] rounded-[8px] border border-border-ccv text-[12px] text-muted-ccv">
                  Los grupos y docentes de cada materia se asignarán desde su propia sección más adelante.
                </p>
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
          tipo="materia"
          articulo="La"
          nombre={materia.nombre}
          estaActivo={materia.is_active}
          mensajeDesactivar="quedará marcada como inactiva. Sus grupos asignados y su historial se conservan."
          mensajeActivar="volverá a estar activa."
          onCancelar={() => setMostrarPopupEstado(false)}
          onConfirmar={cambiarEstado}
          estaGuardando={cambiandoEstado}
        />
      )}

      {/* Popup para eliminar (pide escribir ELIMINAR) */}
      {mostrarPopupEliminar && (
        <PopupEliminar
          tipo="materia"
          articulo="La"
          nombre={materia.nombre}
          onCancelar={() => setMostrarPopupEliminar(false)}
          onConfirmar={eliminarMateria}
          estaEliminando={eliminando}
        />
      )}
    </>
  );
}
