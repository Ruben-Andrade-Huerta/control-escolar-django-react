import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/authProvider";

// Botón para cerrar sesión. Lo usan el sidebar del admin y las páginas de docente y alumno.
//
// Props:
// - variante: "oscuro" (sobre el sidebar azul) o "claro" (sobre fondo blanco)
export function BotonCerrarSesion({ variante = "claro" }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const cerrarSesion = () => {
    logout();
    // replace: al dar "atrás" no se regresa a una página que ya no se puede ver
    navigate("/login", { replace: true });
  };

  let clases = "border-border-ccv text-muted-ccv bg-white hover:border-danger-ccv hover:text-danger-ccv";
  if (variante === "oscuro") {
    clases = "border-white/15 text-white/60 bg-transparent hover:text-white hover:bg-white/10";
  }

  return (
    <button
      type="button"
      onClick={cerrarSesion}
      title="Cerrar sesión"
      className={`h-8 px-2.5 rounded-[7px] border text-[12px] flex items-center gap-1.5 cursor-pointer transition ${clases}`}
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path d="M6 2H3.5A1.5 1.5 0 002 3.5v9A1.5 1.5 0 003.5 14H6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M10.5 11L14 8l-3.5-3M14 8H6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Salir
    </button>
  );
}
