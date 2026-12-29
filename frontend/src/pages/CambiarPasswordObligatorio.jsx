import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/authProvider";
import { obtenerRutaInicio } from "../auth/rutasPorRol";
import { FormCambiarPassword } from "../components/comun/FormCambiarPassword";
import { BotonCerrarSesion } from "../components/comun/BotonCerrarSesion";

// Pantalla a la que llega un usuario que inició sesión con una contraseña temporal
// (la que le dio el admin). No puede usar el sistema hasta cambiarla: PrivateRoute lo regresa aquí.
export function CambiarPasswordObligatorio() {
  const { user, recargarUsuario } = useAuth();
  const navigate = useNavigate();

  // Si ya no tiene contraseña temporal (por ejemplo, escribió la dirección a mano), va a su inicio
  if (!user.debe_cambiar_password) {
    const rutaInicio = obtenerRutaInicio(user.rol);
    if (rutaInicio !== null) {
      return <Navigate to={rutaInicio} replace />;
    }
  }

  // Cuando el backend confirma el cambio: se vuelve a pedir /me (para que la bandera venga en false)
  // y se manda al usuario a su página de inicio
  const despuesDeCambiar = async () => {
    const usuarioActualizado = await recargarUsuario();
    const rutaInicio = obtenerRutaInicio(usuarioActualizado.rol);
    if (rutaInicio !== null) {
      navigate(rutaInicio, { replace: true });
    }
  };

  return (
    <main className="min-h-screen bg-[#f4f6fa] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-[420px]">
        <div className="bg-white rounded-2xl border border-[#e0e4ed] overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.06)]">
          {/* Encabezado azul, igual que el login */}
          <div className="bg-[#1a3a6b] px-8 py-7 flex flex-col items-center gap-3 text-center">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 18 18" fill="none">
                <rect x="4" y="8" width="10" height="8" rx="1.5" stroke="#fff" strokeWidth="1.3" />
                <path d="M6 8V6a3 3 0 016 0v2" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="9" cy="12" r="1.2" fill="#fff" />
              </svg>
            </div>
            <div>
              <h1 className="text-[17px] font-semibold text-white">Crea tu contraseña</h1>
              <p className="text-[12px] text-white/60 mt-1">
                Hola, {user.first_name}. Estás usando una contraseña temporal.
              </p>
            </div>
          </div>

          <div className="px-8 py-7 flex flex-col gap-5">
            <p className="text-[12px] text-muted-ccv leading-relaxed">
              Por seguridad, cámbiala por una que solo tú conozcas. Después de esto, ni el administrador
              podrá verla.
            </p>

            <FormCambiarPassword
              etiquetaActual="Contraseña temporal"
              textoBoton="Guardar y continuar"
              onPasswordCambiada={despuesDeCambiar}
            />

            <div className="flex justify-center">
              <BotonCerrarSesion variante="claro" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
