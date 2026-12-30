import { useState } from "react";
import { useForm } from "react-hook-form";
import { createCiclo, updateCiclo } from "../../services/ciclos";
import { repartirErroresDelBackend } from "./ciclosHelpers";

const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

// Modal para crear un ciclo escolar o editar uno que no esté cerrado.
//
// Props:
// - ciclo: null para crear; el ciclo para editar
// - onClose
// - onGuardado: se llama después de guardar (la página vuelve a cargar los datos)
export function ModalCiclo({ ciclo, onClose, onGuardado }) {
  const [errorServidor, setErrorServidor] = useState("");
  const esNuevo = ciclo === null;

  let valoresIniciales = { nombre: "", fecha_inicio: "", fecha_fin: "" };
  if (!esNuevo) {
    valoresIniciales = {
      nombre: ciclo.nombre,
      fecha_inicio: ciclo.fecha_inicio,
      fecha_fin: ciclo.fecha_fin,
    };
  }

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: valoresIniciales });

  const onSubmitForm = async (datos) => {
    // Los inputs de tipo fecha ya entregan el texto "AAAA-MM-DD" que espera el backend
    const datosCiclo = {
      nombre: datos.nombre.trim(),
      fecha_inicio: datos.fecha_inicio,
      fecha_fin: datos.fecha_fin,
    };

    try {
      setErrorServidor("");
      if (esNuevo) {
        await createCiclo(datosCiclo);
      } else {
        await updateCiclo(ciclo.id, datosCiclo);
      }
      await onGuardado();
      onClose();
    } catch (error) {
      console.error(error);
      const mensaje = repartirErroresDelBackend(
        error,
        setError,
        ["nombre", "fecha_inicio", "fecha_fin"],
        "No se pudo guardar el ciclo. Inténtalo de nuevo."
      );
      setErrorServidor(mensaje);
    }
  };

  let titulo = "Nuevo ciclo escolar";
  let subtitulo = "Define el nombre y las fechas del ciclo";
  let textoBoton = "Crear ciclo";
  if (!esNuevo) {
    titulo = `Editar ciclo ${ciclo.nombre}`;
    subtitulo = "Puedes corregir el nombre y las fechas mientras no esté cerrado";
    textoBoton = "Guardar cambios";
  }

  return (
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
            <div>
              <h2 className="text-[16px] font-semibold text-text-ccv">{titulo}</h2>
              <p className="text-[12px] text-muted-ccv mt-0.5">{subtitulo}</p>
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
            {errorServidor && (
              <div className="px-4 py-3 bg-danger-bg-ccv border border-danger-border-ccv rounded-[8px] text-[12px] text-danger-ccv font-medium">
                {errorServidor}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ciclo_nombre" className={CLASES_LABEL}>
                Nombre del ciclo
              </label>
              <input
                id="ciclo_nombre"
                type="text"
                placeholder="Ej. 2026–2027"
                className={CLASES_INPUT}
                {...register("nombre", {
                  required: "El nombre es obligatorio",
                  maxLength: { value: 20, message: "Máximo 20 caracteres" },
                })}
              />
              {errors.nombre && <span className="text-[11px] text-danger-ccv">{errors.nombre.message}</span>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ciclo_inicio" className={CLASES_LABEL}>
                  Fecha de inicio
                </label>
                <input
                  id="ciclo_inicio"
                  type="date"
                  className={CLASES_INPUT}
                  {...register("fecha_inicio", { required: "La fecha es obligatoria" })}
                />
                {errors.fecha_inicio && (
                  <span className="text-[11px] text-danger-ccv">{errors.fecha_inicio.message}</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="ciclo_fin" className={CLASES_LABEL}>
                  Fecha de cierre
                </label>
                <input
                  id="ciclo_fin"
                  type="date"
                  className={CLASES_INPUT}
                  {...register("fecha_fin", {
                    required: "La fecha es obligatoria",
                    validate: (valor) => {
                      // Los textos "AAAA-MM-DD" se pueden comparar directo: el orden de texto es el de fechas
                      const inicio = watch("fecha_inicio");
                      if (inicio && valor <= inicio) {
                        return "Debe ser posterior al inicio";
                      }
                      return true;
                    },
                  })}
                />
                {errors.fecha_fin && <span className="text-[11px] text-danger-ccv">{errors.fecha_fin.message}</span>}
              </div>
            </div>

            {esNuevo && (
              <div className="px-3.5 py-2.5 bg-info-bg-ccv rounded-[8px] border border-[#B5D4F4] text-[12px] text-[#185FA5] leading-relaxed">
                El ciclo se creará en estado <strong>Próximo</strong>. Agrega sus periodos antes de activarlo.
              </div>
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
              className="bg-primary-ccv text-white px-5 py-2 rounded-[8px] text-[13px] font-medium cursor-pointer transition hover:bg-[#0f2548] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Guardando..." : textoBoton}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
