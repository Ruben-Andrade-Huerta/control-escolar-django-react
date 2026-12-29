import { useState } from "react";

// Texto que hay que escribir para poder confirmar
const PALABRA_CONFIRMACION = "ELIMINAR";

// Popup rojo que pide escribir ELIMINAR antes de borrar algo para siempre (un grupo, una materia...).
//
// Props:
// - tipo: "grupo", "materia"... (se usa en el título: "Eliminar grupo")
// - articulo: "El" o "La", para que el mensaje concuerde ("La materia...")
// - nombre: lo que se muestra en negritas ("5°A", "Física")
// - onCancelar / onConfirmar
// - estaEliminando: true mientras se espera la respuesta del backend
export function PopupEliminar({ tipo, articulo = "El", nombre, onCancelar, onConfirmar, estaEliminando }) {
  const [textoEscrito, setTextoEscrito] = useState("");

  // El botón solo se habilita cuando se escribió exactamente ELIMINAR
  const escribioLaPalabra = textoEscrito.trim() === PALABRA_CONFIRMACION;
  const botonDeshabilitado = !escribioLaPalabra || estaEliminando;

  return (
    // z-[300]: tiene que quedar encima del modal de editar (que usa z-[200])
    <div
      onClick={onCancelar}
      className="fixed inset-0 z-[300] bg-[rgba(10,20,40,0.35)] flex items-center justify-center px-4"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[400px] bg-white rounded-[14px] border border-[#f5c0b8] overflow-hidden"
      >
        {/* Encabezado */}
        <div className="px-6 py-5 border-b border-[#fde8e8] flex items-center gap-3">
          <div className="w-[38px] h-[38px] rounded-[10px] bg-[#FCEBEB] flex items-center justify-center flex-shrink-0">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M3 5h12M7 5V3h4v2M8 8v5M10 8v5M4 5l1 10h8l1-10"
                stroke="#A32D2D"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#A32D2D]">Eliminar {tipo}</h3>
            <p className="text-[12px] text-[#999] mt-0.5">Esta acción no se puede deshacer</p>
          </div>
        </div>

        {/* Mensaje y campo de confirmación */}
        <div className="px-6 py-5 flex flex-col gap-3">
          <p className="text-[13px] text-[#444] leading-relaxed">
            {articulo} {tipo} <strong>{nombre}</strong> se eliminará de forma permanente.
          </p>

          <div className="px-3 py-2.5 bg-[#FCEBEB] rounded-[8px] border border-[#f5c0b8] text-[12px] text-[#791F1F] leading-relaxed">
            Solo se puede eliminar porque no tiene registros relacionados. Si te equivocaste al crearlo,
            esta es la opción correcta; si ya se usó, mejor desactívalo.
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirmar_eliminar" className="text-[12px] text-[#666]">
              Escribe <strong>{PALABRA_CONFIRMACION}</strong> para confirmar
            </label>
            <input
              id="confirmar_eliminar"
              type="text"
              value={textoEscrito}
              onChange={(event) => setTextoEscrito(event.target.value)}
              placeholder={PALABRA_CONFIRMACION}
              autoComplete="off"
              className="h-[38px] border border-[#f5c0b8] rounded-[8px] px-3 text-[13px] text-[#A32D2D] font-medium outline-none focus:border-[#A32D2D] placeholder:text-[#e8b4ad]"
            />
          </div>
        </div>

        {/* Botones */}
        <div className="px-6 py-4 border-t border-[#fde8e8] flex justify-end gap-2">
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
            disabled={botonDeshabilitado}
            className="h-9 px-[18px] rounded-[8px] bg-[#A32D2D] text-white text-[13px] font-medium cursor-pointer transition hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {estaEliminando ? "Eliminando..." : "Eliminar"}
          </button>
        </div>
      </div>
    </div>
  );
}
