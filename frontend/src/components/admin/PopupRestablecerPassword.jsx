// Popup que pide confirmación antes de generar una contraseña temporal (como en el diseño).
// Después de confirmar, el modal muestra la temporal con PopupPasswordTemporal.
//
// Props:
// - nombre: a quién se le restablece
// - onCancelar / onConfirmar
// - estaGuardando: true mientras se espera al backend
export function PopupRestablecerPassword({ nombre, onCancelar, onConfirmar, estaGuardando }) {
  return (
    // z-[300]: encima del modal de editar (z-[200])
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
          <div className="w-[38px] h-[38px] rounded-[10px] bg-info-bg-ccv flex items-center justify-center flex-shrink-0">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="4" y="8" width="10" height="8" rx="1.5" stroke="#185FA5" strokeWidth="1.3" />
              <path d="M6 8V6a3 3 0 016 0v2" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" />
              <circle cx="9" cy="12" r="1.2" fill="#185FA5" />
            </svg>
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-text-ccv">Restablecer contraseña</h3>
            <p className="text-[12px] text-muted-ccv mt-0.5">Se generará una contraseña temporal</p>
          </div>
        </div>

        {/* Mensaje */}
        <div className="px-6 py-5">
          <p className="text-[13px] text-[#444] leading-relaxed">
            Se generará una contraseña temporal para <strong>{nombre}</strong> y su contraseña actual dejará de
            funcionar. Deberás entregársela en persona; al iniciar sesión tendrá que cambiarla por una propia.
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
            className="h-9 px-[18px] rounded-[8px] bg-[#185FA5] text-white text-[13px] font-medium cursor-pointer transition hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {estaGuardando ? "Generando..." : "Sí, restablecer"}
          </button>
        </div>
      </div>
    </div>
  );
}
