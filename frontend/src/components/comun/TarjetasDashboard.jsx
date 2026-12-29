// Piezas que comparten los dashboards de admin, docente y alumno

// Cuadrito con un número dentro de la barra azul de bienvenida
export function NumeroBienvenida({ numero, texto }) {
  return (
    <div className="bg-white/10 border border-white/15 rounded-[10px] px-[22px] py-3 text-center">
      <p className="text-[22px] font-semibold text-white">{numero}</p>
      <p className="text-[11px] text-white/50 mt-0.5">{texto}</p>
    </div>
  );
}

// Tarjeta de métrica: icono, número grande, etiqueta y una nota abajo.
// tipoNota: "bien" (verde), "aviso" (ámbar) o "neutral" (gris)
export function TarjetaMetrica({ icono, fondoIcono, numero, etiqueta, nota, tipoNota }) {
  let colorNota = "text-muted-ccv";
  if (tipoNota === "bien") {
    colorNota = "text-success-ccv";
  }
  if (tipoNota === "aviso") {
    colorNota = "text-warning-ccv";
  }

  return (
    <div className="bg-white rounded-[12px] border border-border-ccv px-6 py-5 flex items-center gap-4">
      <div
        style={{ backgroundColor: fondoIcono }}
        className="w-12 h-12 rounded-[12px] flex items-center justify-center flex-shrink-0"
      >
        {icono}
      </div>
      <div>
        <p className="text-[28px] font-bold text-text-ccv leading-none">{numero}</p>
        <p className="text-[13px] text-muted-ccv mt-1">{etiqueta}</p>
        <p className={`text-[12px] font-medium mt-0.5 ${colorNota}`}>{nota}</p>
      </div>
    </div>
  );
}

// Tarjeta para lo que todavía no existe (calificaciones, asistencias, actividad).
// Mejor avisar que mostrar números inventados.
export function TarjetaPendiente({ titulo, texto }) {
  return (
    <div className="bg-white rounded-[12px] border border-border-ccv p-6 flex flex-col">
      <h3 className="text-[14px] font-semibold text-text-ccv mb-5">{titulo}</h3>
      <div className="flex-1 flex flex-col items-center justify-center gap-2 py-6 px-4 bg-bg-ccv rounded-[10px] border border-dashed border-border-ccv text-center">
        <svg width="22" height="22" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6" stroke="#aaa" strokeWidth="1.2" />
          <path d="M8 5v3.5l2 2" stroke="#aaa" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <p className="text-[12px] text-muted-ccv leading-relaxed max-w-[260px]">{texto}</p>
      </div>
    </div>
  );
}
