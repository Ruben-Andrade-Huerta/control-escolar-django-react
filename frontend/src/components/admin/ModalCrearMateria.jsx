import { useState } from "react";
import { useForm } from "react-hook-form";
import { createMateria } from "../../services/materias";
import { obtenerInicialesMateria } from "./materiasHelpers";

// Clases que comparten todos los inputs del formulario (iguales a ModalCrearGrupo)
const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

export function ModalCrearMateria({ onClose, onMateriaCreada }) {
  const [errorServidor, setErrorServidor] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      nombre: "",
      clave: "",
    },
  });

  // Valores para la vista previa (se actualizan mientras se escribe)
  const nombre = watch("nombre").trim();
  const clave = watch("clave").trim().toUpperCase();

  let textoIcono = "?";
  let colorIcono = "#ccc";
  let nombrePreview = "Nombre de la materia";
  if (nombre !== "") {
    textoIcono = obtenerInicialesMateria(nombre);
    colorIcono = "#185FA5";
    nombrePreview = nombre;
  }

  let clavePreview = "Clave";
  if (clave !== "") {
    clavePreview = clave;
  }

  const onSubmitForm = async (datos) => {
    const nuevaMateria = {
      nombre: datos.nombre.trim(),
      // La clave se manda en mayúsculas (el backend también lo hace, por si acaso)
      clave: datos.clave.trim().toUpperCase(),
    };

    try {
      setErrorServidor("");
      const materiaCreada = await createMateria(nuevaMateria);
      onMateriaCreada(materiaCreada);
      onClose();
    } catch (error) {
      console.error(error);

      // Si el backend explica el problema, el mensaje se pone debajo del campo correspondiente.
      // DRF manda los errores así: { clave: ["Ya existe una materia con la clave MAT01."] }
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
        setErrorServidor("No se pudo crear la materia. Inténtalo de nuevo.");
      }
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
        className="w-full max-w-[460px] bg-white rounded-[14px] border border-border-ccv overflow-hidden"
      >
        <form onSubmit={handleSubmit(onSubmitForm)}>
          {/* Encabezado */}
          <div className="px-6 py-5 border-b border-border-ccv flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-[38px] h-[38px] rounded-[10px] bg-info-bg-ccv flex items-center justify-center flex-shrink-0">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <rect x="2" y="2" width="14" height="14" rx="2" stroke="#185FA5" strokeWidth="1.3" />
                  <path d="M5 7h8M5 10h5" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <h2 className="text-[16px] font-semibold text-text-ccv">Nueva materia</h2>
                <p className="text-[12px] text-muted-ccv mt-0.5">Los grupos se asignan después</p>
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

            {/* Vista previa de la materia */}
            <div className="flex items-center gap-3.5 px-3.5 py-3 bg-bg-ccv rounded-[8px] border border-border-ccv">
              <div
                style={{ backgroundColor: colorIcono }}
                className="w-[46px] h-[46px] rounded-[10px] flex items-center justify-center text-[14px] font-bold text-white flex-shrink-0"
              >
                {textoIcono}
              </div>
              <div>
                <p className="text-[14px] font-semibold text-text-ccv">{nombrePreview}</p>
                <p className="text-[11px] text-muted-ccv mt-0.5 font-mono">{clavePreview}</p>
              </div>
            </div>

            {/* Nombre */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="materia_nombre" className={CLASES_LABEL}>
                Nombre de la materia
              </label>
              <input
                id="materia_nombre"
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
              <label htmlFor="materia_clave" className={CLASES_LABEL}>
                Clave
              </label>
              <input
                id="materia_clave"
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

            <div className="px-3.5 py-2.5 bg-info-bg-ccv rounded-[8px] border border-[#B5D4F4] text-[12px] text-[#185FA5] leading-relaxed">
              La materia se creará como activa. Después podrá asignarse a grupos y docentes.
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
              {isSubmitting ? "Creando..." : "Crear materia"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
