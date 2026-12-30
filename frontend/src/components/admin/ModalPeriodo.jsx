import { useState } from "react";
import { useForm } from "react-hook-form";
import { createPeriodo, updatePeriodo } from "../../services/ciclos";
import { formatearFecha, repartirErroresDelBackend } from "./ciclosHelpers";

const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

// Modal para crear un periodo académico dentro de un ciclo, o editar uno que no esté cerrado.
//
// Props:
// - ciclo: el ciclo al que pertenece (un periodo no se cambia de ciclo)
// - periodo: null para crear; el periodo para editar
// - onClose / onGuardado
export function ModalPeriodo({ ciclo, periodo, onClose, onGuardado }) {
  const [errorServidor, setErrorServidor] = useState("");
  const esNuevo = periodo === null;

  let valoresIniciales = { nombre: "", fecha_inicio: "", fecha_fin: "" };
  if (!esNuevo) {
    valoresIniciales = {
      nombre: periodo.nombre,
      fecha_inicio: periodo.fecha_inicio,
      fecha_fin: periodo.fecha_fin,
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
    const datosPeriodo = {
      nombre: datos.nombre.trim(),
      fecha_inicio: datos.fecha_inicio,
      fecha_fin: datos.fecha_fin,
    };

    try {
      setErrorServidor("");
      if (esNuevo) {
        datosPeriodo.ciclo = ciclo.id;
        await createPeriodo(datosPeriodo);
      } else {
        await updatePeriodo(periodo.id, datosPeriodo);
      }
      await onGuardado();
      onClose();
    } catch (error) {
      console.error(error);
      // Los mensajes de "se enciman" y "fuera del ciclo" llegan como generales (non_field_errors)
      const mensaje = repartirErroresDelBackend(
        error,
        setError,
        ["nombre", "fecha_inicio", "fecha_fin"],
        "No se pudo guardar el periodo. Inténtalo de nuevo."
      );
      setErrorServidor(mensaje);
    }
  };

  let titulo = "Nuevo periodo";
  let textoBoton = "Crear periodo";
  if (!esNuevo) {
    titulo = `Editar ${periodo.nombre}`;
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
              <p className="text-[12px] text-muted-ccv mt-0.5">Ciclo escolar {ciclo.nombre}</p>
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
              <label htmlFor="periodo_nombre" className={CLASES_LABEL}>
                Nombre del periodo
              </label>
              <input
                id="periodo_nombre"
                type="text"
                placeholder="Ej. Primer Parcial"
                className={CLASES_INPUT}
                {...register("nombre", {
                  required: "El nombre es obligatorio",
                  maxLength: { value: 50, message: "Máximo 50 caracteres" },
                })}
              />
              {errors.nombre && <span className="text-[11px] text-danger-ccv">{errors.nombre.message}</span>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="periodo_inicio" className={CLASES_LABEL}>
                  Fecha de inicio
                </label>
                {/* min y max: el calendario del navegador solo deja elegir días dentro del ciclo */}
                <input
                  id="periodo_inicio"
                  type="date"
                  min={ciclo.fecha_inicio}
                  max={ciclo.fecha_fin}
                  className={CLASES_INPUT}
                  {...register("fecha_inicio", { required: "La fecha es obligatoria" })}
                />
                {errors.fecha_inicio && (
                  <span className="text-[11px] text-danger-ccv">{errors.fecha_inicio.message}</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="periodo_fin" className={CLASES_LABEL}>
                  Fecha de cierre
                </label>
                <input
                  id="periodo_fin"
                  type="date"
                  min={ciclo.fecha_inicio}
                  max={ciclo.fecha_fin}
                  className={CLASES_INPUT}
                  {...register("fecha_fin", {
                    required: "La fecha es obligatoria",
                    validate: (valor) => {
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

            <div className="px-3.5 py-2.5 bg-info-bg-ccv rounded-[8px] border border-[#B5D4F4] text-[12px] text-[#185FA5] leading-relaxed">
              Debe quedar dentro del ciclo ({formatearFecha(ciclo.fecha_inicio)} — {formatearFecha(ciclo.fecha_fin)})
              y sin encimarse con otros periodos.
              {esNuevo && (
                <>
                  {" "}Se creará en estado <strong>Próximo</strong> y deberás activarlo manualmente.
                </>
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
