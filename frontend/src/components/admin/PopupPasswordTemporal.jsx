import { useState } from "react";

// Popup que muestra la contraseña temporal que generó el sistema (al crear un usuario o al restablecerla).
// Es la ÚNICA vez que se puede ver: en la base solo queda cifrada.
// A propósito, NO se cierra al hacer clic afuera: solo con el botón "Listo",
// para que el admin no la pierda por un clic accidental.
//
// Props:
// - nombre: a quién pertenece ("Juan Pérez")
// - passwordTemporal: la contraseña generada
// - titulo: "Usuario creado" o "Contraseña restablecida"
// - onCerrar
export function PopupPasswordTemporal({ nombre, passwordTemporal, titulo, onCerrar }) {
  // "" | "copiada" | "error"
  const [estadoCopia, setEstadoCopia] = useState("");

  const copiar = async () => {
    try {
      // navigator.clipboard: la API del navegador para escribir en el portapapeles
      await navigator.clipboard.writeText(passwordTemporal);
      setEstadoCopia("copiada");
    } catch (error) {
      // Puede fallar si el navegador no da permiso; entonces se copia a mano
      console.error(error);
      setEstadoCopia("error");
    }
  };

  let textoBotonCopiar = "Copiar";
  if (estadoCopia === "copiada") {
    textoBotonCopiar = "✓ Copiada";
  }

  return (
    <div className="fixed inset-0 z-[300] bg-[rgba(10,20,40,0.35)] flex items-center justify-center px-4">
      <div className="w-full max-w-[420px] bg-white rounded-[14px] border border-border-ccv overflow-hidden">
        {/* Encabezado */}
        <div className="px-6 py-5 border-b border-border-ccv flex items-center gap-3">
          <div className="w-[38px] h-[38px] rounded-[10px] bg-success-bg-ccv flex items-center justify-center flex-shrink-0">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="4" y="8" width="10" height="8" rx="1.5" stroke="#0F6E56" strokeWidth="1.3" />
              <path d="M6 8V6a3 3 0 016 0v2" stroke="#0F6E56" strokeWidth="1.3" strokeLinecap="round" />
              <circle cx="9" cy="12" r="1.2" fill="#0F6E56" />
            </svg>
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-text-ccv">{titulo}</h3>
            <p className="text-[12px] text-muted-ccv mt-0.5">Contraseña temporal de {nombre}</p>
          </div>
        </div>

        {/* La contraseña */}
        <div className="px-6 py-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            {/* select-all: un clic selecciona todo el texto, por si hay que copiarla a mano */}
            <div className="flex-1 h-[44px] px-4 flex items-center bg-bg-ccv border border-border-ccv rounded-[8px] font-mono text-[18px] tracking-[0.12em] text-text-ccv select-all">
              {passwordTemporal}
            </div>
            <button
              type="button"
              onClick={copiar}
              className="h-[44px] px-4 rounded-[8px] border border-[#85B7EB] bg-white text-[13px] font-medium text-[#185FA5] cursor-pointer transition hover:bg-info-bg-ccv"
            >
              {textoBotonCopiar}
            </button>
          </div>

          {estadoCopia === "error" && (
            <p className="text-[11px] text-danger-ccv">
              No se pudo copiar automáticamente. Selecciónala y cópiala a mano.
            </p>
          )}

          <div className="px-3.5 py-2.5 bg-warning-bg-ccv rounded-[8px] border border-[#f5ddb8] text-[12px] text-warning-ccv leading-relaxed">
            <strong>Anótala o cópiala ahora:</strong> no se volverá a mostrar. Entrégasela al usuario en persona;
            al iniciar sesión tendrá que cambiarla por una propia.
          </div>
        </div>

        {/* Botón */}
        <div className="px-6 py-4 border-t border-border-ccv flex justify-end">
          <button
            type="button"
            onClick={onCerrar}
            className="h-9 px-5 rounded-[8px] bg-primary-ccv text-white text-[13px] font-medium cursor-pointer transition hover:bg-[#0f2548]"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
