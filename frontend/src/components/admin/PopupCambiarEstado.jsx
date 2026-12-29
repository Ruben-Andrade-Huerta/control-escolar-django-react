// Popup que pide confirmación antes de desactivar o activar algo (un usuario, un grupo...).
// Sirve para las dos acciones: el texto y los colores cambian según el estado actual.
//
// Props:
// - tipo: "usuario", "grupo"... (se usa en el título: "Desactivar grupo")
// - articulo: "El" o "La", para que el mensaje concuerde ("La materia..."). Si no se manda, es "El"
// - nombre: lo que se muestra en negritas ("Juan Pérez", "5°A")
// - estaActivo: true si hoy está activo (entonces la acción es desactivar)
// - mensajeDesactivar / mensajeActivar: lo que pasa después de confirmar
export function PopupCambiarEstado({
  tipo,
  articulo = "El",
  nombre,
  estaActivo,
  mensajeDesactivar,
  mensajeActivar,
  onCancelar,
  onConfirmar,
  estaGuardando,
}) {
  // Si está activo, la acción es desactivar; si está inactivo, es activar
  const vaADesactivar = estaActivo;

  let titulo = `Activar ${tipo}`;
  let textoBoton = "Activar";
  let colorPrincipal = "#0F6E56";
  let fondoIcono = "#E1F5EE";
  let mensaje = mensajeActivar;

  if (vaADesactivar) {
    titulo = `Desactivar ${tipo}`;
    textoBoton = "Desactivar";
    colorPrincipal = "#854F0B";
    fondoIcono = "#FAEEDA";
    mensaje = mensajeDesactivar;
  }

  return (
    // z-[300]: tiene que quedar encima del modal de editar (que usa z-[200])
    <div
      onClick={onCancelar}
      className="fixed inset-0 z-[300] bg-[rgba(10,20,40,0.35)] flex items-center justify-center px-4"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[400px] bg-white rounded-[14px] border border-border-ccv overflow-hidden"
      >
        {/* Encabezado */}
        <div className="px-6 py-5 border-b border-border-ccv flex items-center gap-3">
          <div
            style={{ backgroundColor: fondoIcono }}
            className="w-[38px] h-[38px] rounded-[10px] flex items-center justify-center flex-shrink-0"
          >
            {vaADesactivar ? (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="9" cy="9" r="7" stroke={colorPrincipal} strokeWidth="1.3" />
                <path d="M9 5v4M9 12v.5" stroke={colorPrincipal} strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="9" cy="9" r="7" stroke={colorPrincipal} strokeWidth="1.3" />
                <path d="M5.5 9l2.5 2.5 4.5-4.5" stroke={colorPrincipal} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-text-ccv">{titulo}</h3>
            <p className="text-[12px] text-muted-ccv mt-0.5">Esta acción se puede deshacer</p>
          </div>
        </div>

        {/* Mensaje */}
        <div className="px-6 py-5">
          <p className="text-[13px] text-[#444] leading-relaxed">
            {articulo} {tipo} <strong>{nombre}</strong> {mensaje}
          </p>
        </div>

        {/* Botones */}
        <div className="px-6 py-4 border-t border-border-ccv flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancelar}
            className="h-9 px-4 border border-border-ccv rounded-[8px] bg-bg-ccv text-[13px] text-muted-ccv cursor-pointer transition hover:bg-[#eaedf3]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={estaGuardando}
            style={{ backgroundColor: colorPrincipal }}
            className="h-9 px-[18px] rounded-[8px] text-white text-[13px] font-medium cursor-pointer transition hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {estaGuardando ? "Guardando..." : textoBoton}
          </button>
        </div>
      </div>
    </div>
  );
}
