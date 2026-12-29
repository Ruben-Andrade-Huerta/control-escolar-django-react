import { useState } from "react";
import { useForm } from "react-hook-form";
import { cambiarMiPassword } from "../../services/usuarios";

const CLASES_INPUT =
  "h-[40px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

// Formulario para que el usuario cambie SU contraseña.
// Lo usa la pantalla de cambio obligatorio (contraseña temporal) y, más adelante, el perfil.
//
// Props:
// - etiquetaActual: "Contraseña temporal" o "Contraseña actual"
// - textoBoton: texto del botón de guardar
// - onPasswordCambiada: se llama cuando el backend confirma el cambio
export function FormCambiarPassword({ etiquetaActual, textoBoton, onPasswordCambiada }) {
  const [errorServidor, setErrorServidor] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      password_actual: "",
      password_nueva: "",
      confirmar_password: "",
    },
  });

  const onSubmitForm = async (datos) => {
    try {
      setErrorServidor("");
      await cambiarMiPassword(datos.password_actual, datos.password_nueva);
      // Se vacían los campos: en el perfil el usuario se queda en la misma página
      reset();
      await onPasswordCambiada();
    } catch (error) {
      console.error(error);

      // El backend responde { password_actual: [...] } o { password_nueva: [...] }.
      // Cada mensaje se pone debajo de su campo; la nueva puede tener varios problemas a la vez.
      let datosError = null;
      if (error.response && error.response.data) {
        datosError = error.response.data;
      }

      let huboErrorDeCampo = false;
      if (datosError && datosError.password_actual) {
        setError("password_actual", { type: "servidor", message: datosError.password_actual[0] });
        huboErrorDeCampo = true;
      }
      if (datosError && datosError.password_nueva) {
        setError("password_nueva", { type: "servidor", message: datosError.password_nueva.join(" ") });
        huboErrorDeCampo = true;
      }

      if (!huboErrorDeCampo) {
        setErrorServidor("No se pudo cambiar la contraseña. Inténtalo de nuevo.");
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmitForm)} className="flex flex-col gap-4">
      {errorServidor && (
        <div className="px-4 py-3 bg-danger-bg-ccv border border-danger-border-ccv rounded-[8px] text-[12px] text-danger-ccv font-medium">
          {errorServidor}
        </div>
      )}

      {/* Contraseña actual (o la temporal) */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password_actual" className={CLASES_LABEL}>
          {etiquetaActual}
        </label>
        <input
          id="password_actual"
          type="password"
          autoComplete="current-password"
          className={CLASES_INPUT}
          {...register("password_actual", { required: "Escribe tu contraseña actual" })}
        />
        {errors.password_actual && (
          <span className="text-[11px] text-danger-ccv">{errors.password_actual.message}</span>
        )}
      </div>

      {/* Nueva */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password_nueva" className={CLASES_LABEL}>
          Contraseña nueva
        </label>
        <input
          id="password_nueva"
          type="password"
          // new-password: le dice al navegador que puede sugerir una contraseña segura
          autoComplete="new-password"
          className={CLASES_INPUT}
          {...register("password_nueva", {
            required: "Escribe la contraseña nueva",
            minLength: { value: 8, message: "Debe tener al menos 8 caracteres" },
          })}
        />
        {errors.password_nueva && (
          <span className="text-[11px] text-danger-ccv">{errors.password_nueva.message}</span>
        )}
      </div>

      {/* Confirmar */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="confirmar_password" className={CLASES_LABEL}>
          Confirmar contraseña nueva
        </label>
        <input
          id="confirmar_password"
          type="password"
          autoComplete="new-password"
          className={CLASES_INPUT}
          {...register("confirmar_password", {
            validate: (valor) => {
              if (!valor) {
                return "Confirma la contraseña nueva";
              }
              if (valor !== watch("password_nueva")) {
                return "Las contraseñas no coinciden";
              }
              return true;
            },
          })}
        />
        {errors.confirmar_password && (
          <span className="text-[11px] text-danger-ccv">{errors.confirmar_password.message}</span>
        )}
      </div>

      {/* Reglas (las mismas que revisa el backend) */}
      <ul className="px-3.5 py-2.5 bg-bg-ccv rounded-[8px] border border-border-ccv text-[11px] text-muted-ccv leading-relaxed list-disc list-inside">
        <li>Al menos 8 caracteres</li>
        <li>Que no sea solo números ni una contraseña común (como "12345678")</li>
        <li>Que no se parezca a tu nombre o a tu correo</li>
      </ul>

      <button
        type="submit"
        disabled={isSubmitting}
        className="h-[40px] bg-primary-ccv text-white rounded-[8px] text-[13px] font-medium cursor-pointer transition hover:bg-[#0f2548] disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting ? "Guardando..." : textoBoton}
      </button>
    </form>
  );
}
