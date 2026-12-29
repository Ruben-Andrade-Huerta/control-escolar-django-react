import { useState } from "react";
import { useForm } from "react-hook-form";
import { createGrupo } from "../../services/grupos";
import { TURNOS, GRADOS, obtenerNivel, obtenerTextoIcono } from "./gruposHelpers";

// Clases que comparten todos los inputs del formulario (iguales a ModalCrearUsuario)
const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

export function ModalCrearGrupo({ onClose, onGrupoCreado }) {
  const [errorServidor, setErrorServidor] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      nombre: "",
      grado: "1",
      turno: "matutino",
    },
  });

  // Valores para la vista previa (se actualizan mientras se escribe)
  const nombre = watch("nombre");
  const grado = Number(watch("grado"));
  const turno = watch("turno");

  let nombrePreview = "Nombre del grupo";
  let iconoPreview = "?";
  if (nombre) {
    nombrePreview = nombre;
    iconoPreview = obtenerTextoIcono(nombre);
  }

  const subtituloPreview = `${grado}° Grado · ${obtenerNivel(grado)}`;
  const turnoPreview = TURNOS[turno];

  const onSubmitForm = async (datos) => {
    const nuevoGrupo = {
      nombre: datos.nombre,
      grado: Number(datos.grado),
      turno: datos.turno,
    };

    try {
      setErrorServidor("");
      const grupoCreado = await createGrupo(nuevoGrupo);
      onGrupoCreado(grupoCreado);
      onClose();
    } catch (error) {
      console.error(error);

      // Si el backend explica el problema del nombre (por ejemplo, que ya existe), se muestra ese mensaje.
      // DRF manda los errores así: { nombre: ["Ya existe un grupo ..."] }
      let mensaje = "No se pudo crear el grupo. Inténtalo de nuevo.";
      if (error.response && error.response.data && error.response.data.nombre) {
        mensaje = error.response.data.nombre[0];
      }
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
        className="w-full max-w-[480px] bg-white rounded-[14px] border border-border-ccv overflow-hidden"
      >
        <form onSubmit={handleSubmit(onSubmitForm)}>
          {/* Encabezado */}
          <div className="px-6 py-5 border-b border-border-ccv flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-[38px] h-[38px] rounded-[10px] bg-info-bg-ccv flex items-center justify-center flex-shrink-0">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <rect x="2" y="4" width="14" height="11" rx="1.5" stroke="#185FA5" strokeWidth="1.3" />
                  <path d="M6 4V3a1 1 0 011-1h4a1 1 0 011 1v1" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" />
                  <path d="M9 8v4M7 10h4" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <h2 className="text-[16px] font-semibold text-text-ccv">Nuevo grupo</h2>
                <p className="text-[12px] text-muted-ccv mt-0.5">Los alumnos se asignan después</p>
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

            {/* Vista previa del grupo */}
            <div className="flex items-center gap-3.5 px-3.5 py-3 bg-bg-ccv rounded-[8px] border border-border-ccv">
              <div className="w-[46px] h-[46px] rounded-[10px] bg-info-bg-ccv flex items-center justify-center text-[17px] font-bold text-[#185FA5] flex-shrink-0">
                {iconoPreview}
              </div>
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-text-ccv">{nombrePreview}</p>
                <p className="text-[11px] text-muted-ccv mt-0.5">{subtituloPreview}</p>
              </div>
              <span className={`text-[11px] font-medium px-2.5 py-[3px] rounded-[10px] ${turnoPreview.clases}`}>
                {turnoPreview.texto}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Nombre */}
              <div className="col-span-2 flex flex-col gap-1.5">
                <label htmlFor="grupo_nombre" className={CLASES_LABEL}>
                  Nombre del grupo
                </label>
                <input
                  id="grupo_nombre"
                  type="text"
                  placeholder="Ej. 3°A"
                  className={CLASES_INPUT}
                  {...register("nombre", {
                    required: "El nombre es obligatorio",
                  })}
                />
                {errors.nombre && (
                  <span className="text-[11px] text-danger-ccv">{errors.nombre.message}</span>
                )}
              </div>

              {/* Grado */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="grupo_grado" className={CLASES_LABEL}>
                  Grado
                </label>
                <select
                  id="grupo_grado"
                  className={`${CLASES_INPUT} cursor-pointer`}
                  {...register("grado")}
                >
                  {GRADOS.map((numero) => (
                    <option key={numero} value={numero}>
                      {numero}° Grado · {obtenerNivel(numero)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Turno */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="grupo_turno" className={CLASES_LABEL}>
                  Turno
                </label>
                <select
                  id="grupo_turno"
                  className={`${CLASES_INPUT} cursor-pointer`}
                  {...register("turno")}
                >
                  <option value="matutino">Matutino</option>
                  <option value="vespertino">Vespertino</option>
                </select>
              </div>
            </div>

            <div className="px-3.5 py-2.5 bg-info-bg-ccv rounded-[8px] border border-[#B5D4F4] text-[12px] text-[#185FA5]">
              Los alumnos podrán asignarse al grupo después de crearlo.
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
              {isSubmitting ? "Creando..." : "Crear grupo"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
