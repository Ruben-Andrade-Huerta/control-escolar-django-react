import { useState } from "react";

// Colores según el tipo de acción
const VARIANTES = {
  // Acción normal (ej. activar un ciclo)
  verde: { fondoIcono: "#E1F5EE", color: "#0F6E56", borde: "border-border-ccv" },
  // Acción permanente (ej. cerrar un ciclo)
  ambar: { fondoIcono: "#FAEEDA", color: "#854F0B", borde: "border-[#f5ddb8]" },
};

// Popup de confirmación genérico.
// Si recibe "palabraConfirmacion" (ej. "CERRAR"), el botón solo se habilita al escribirla:
// se usa en acciones que no se pueden deshacer.
//
// Props:
// - titulo, subtitulo, textoBoton
// - mensaje: lo que se explica en el cuerpo (puede llevar negritas)
// - variante: "verde" o "ambar"
// - palabraConfirmacion: opcional
// - onCancelar / onConfirmar / estaGuardando
export function PopupConfirmarAccion({
  titulo,
  subtitulo,
  mensaje,
  textoBoton,
  variante = "verde",
  palabraConfirmacion = "",
  onCancelar,
  onConfirmar,
  estaGuardando,
}) {
  const [textoEscrito, setTextoEscrito] = useState("");

  let colores = VARIANTES.verde;
  if (VARIANTES[variante]) {
    colores = VARIANTES[variante];
  }

  // Sin palabra que escribir, el botón está habilitado desde el inicio
  let puedeConfirmar = true;
  if (palabraConfirmacion !== "") {
    puedeConfirmar = textoEscrito.trim() === palabraConfirmacion;
  }

  return (
    // z-[300]: por encima de los modales (z-[200])
    <div
      onClick={onCancelar}
      className="fixed inset-0 z-[300] bg-[rgba(10,20,40,0.35)] flex items-center justify-center px-4"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`w-full max-w-[420px] bg-white rounded-[14px] border overflow-hidden ${colores.borde}`}
      >
        {/* Encabezado */}
        <div className="px-6 py-5 border-b border-border-ccv flex items-center gap-3">
          <div
            style={{ backgroundColor: colores.fondoIcono }}
            className="w-[38px] h-[38px] rounded-[10px] flex items-center justify-center flex-shrink-0"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <circle cx="9" cy="9" r="7" stroke={colores.color} strokeWidth="1.3" />
              <path d="M9 5v4M9 12v.5" stroke={colores.color} strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <h3 style={{ color: colores.color }} className="text-[15px] font-semibold">
              {titulo}
            </h3>
            <p className="text-[12px] text-muted-ccv mt-0.5">{subtitulo}</p>
          </div>
        </div>

        {/* Mensaje y, si aplica, la palabra que hay que escribir */}
        <div className="px-6 py-5 flex flex-col gap-3">
          <p className="text-[13px] text-[#444] leading-relaxed">{mensaje}</p>

          {palabraConfirmacion !== "" && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="palabra_confirmacion" className="text-[12px] text-[#666]">
                Escribe <strong>{palabraConfirmacion}</strong> para confirmar
              </label>
              <input
                id="palabra_confirmacion"
                type="text"
                value={textoEscrito}
                onChange={(event) => setTextoEscrito(event.target.value)}
                placeholder={palabraConfirmacion}
                autoComplete="off"
                className="h-[38px] border border-[#f5ddb8] rounded-[8px] px-3 text-[13px] text-[#854F0B] font-medium outline-none focus:border-[#854F0B]"
              />
            </div>
          )}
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
            disabled={!puedeConfirmar || estaGuardando}
            style={{ backgroundColor: colores.color }}
            className="h-9 px-[18px] rounded-[8px] text-white text-[13px] font-medium cursor-pointer transition hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {estaGuardando ? "Guardando..." : textoBoton}
          </button>
        </div>
      </div>
    </div>
  );
}
