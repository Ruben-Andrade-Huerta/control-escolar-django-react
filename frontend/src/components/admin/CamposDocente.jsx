// Mismas clases que los inputs de ModalCrearUsuario / ModalEditarUsuario
const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

// Campos del perfil de docente: número de empleado y cédula profesional.
// Se muestran dentro de los modales de Crear y Editar usuario solo cuando el rol es "docente".
// (Es el equivalente de CamposAlumno)
//
// Props:
// - register / errors: los de useForm del modal que lo usa
// - numeroObligatorio: true al crear, o al editar un docente que todavía no tiene perfil.
//   Los docentes que ya existían antes de este campo pueden guardarse sin número.
export function CamposDocente({ register, errors, numeroObligatorio }) {
  // Si el número es obligatorio, react-hook-form muestra este mensaje cuando el campo está vacío
  let reglaObligatorio = false;
  if (numeroObligatorio) {
    reglaObligatorio = "El número de empleado es obligatorio";
  }

  return (
    <div className="grid grid-cols-2 gap-3 px-3.5 py-3 bg-[#f0faf6] rounded-[8px] border border-[#c5ead9]">
      <p className="col-span-2 text-[11px] font-semibold text-success-ccv uppercase tracking-wider">
        Datos del docente
      </p>

      {/* Número de empleado */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="numero_empleado" className={CLASES_LABEL}>
          No. de empleado
        </label>
        <input
          id="numero_empleado"
          type="text"
          placeholder="Ej. EMP001"
          className={`${CLASES_INPUT} uppercase`}
          {...register("numero_empleado", {
            required: reglaObligatorio,
            maxLength: { value: 20, message: "Máximo 20 caracteres" },
            // shouldUnregister: si se cambia el rol a alumno/admin, este campo desaparece
            // y su valor y su validación ya no cuentan al enviar el formulario
            shouldUnregister: true,
          })}
        />
        {errors.numero_empleado && (
          <span className="text-[11px] text-danger-ccv">{errors.numero_empleado.message}</span>
        )}
      </div>

      {/* Cédula profesional (opcional) */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="cedula" className={CLASES_LABEL}>
          Cédula <span className="font-normal normal-case tracking-normal text-[#aaa]">(opcional)</span>
        </label>
        <input
          id="cedula"
          type="text"
          placeholder="Ej. 12345678"
          className={CLASES_INPUT}
          {...register("cedula", {
            maxLength: { value: 30, message: "Máximo 30 caracteres" },
            shouldUnregister: true,
          })}
        />
        {errors.cedula && (
          <span className="text-[11px] text-danger-ccv">{errors.cedula.message}</span>
        )}
      </div>
    </div>
  );
}
