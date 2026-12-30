import { useCallback, useEffect, useState } from "react";
import {
  fetchCiclos,
  fetchPeriodos,
  activarCiclo,
  cerrarCiclo,
  deleteCiclo,
  activarPeriodo,
  cerrarPeriodo,
  deletePeriodo,
} from "../../services/ciclos";
import { useCicloActivo } from "../../contexto/cicloActivo";
import { ESTADOS, formatearFecha, obtenerMensajeError } from "./ciclosHelpers";
import { ModalCiclo } from "./ModalCiclo";
import { ModalPeriodo } from "./ModalPeriodo";
import { PopupConfirmarAccion } from "./PopupConfirmarAccion";
import { PopupEliminar } from "./PopupEliminar";

// Clases de los botones chicos de cada fila y del pie de cada ciclo
const BOTON_CHICO =
  "text-[11px] font-medium px-2.5 py-[4px] rounded-[6px] border bg-white cursor-pointer transition disabled:opacity-40 disabled:cursor-not-allowed";
const BOTON_PIE =
  "text-[12px] font-medium px-3 py-[6px] rounded-[7px] border bg-white cursor-pointer transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed";

// Etiqueta de color del estado: Próximo / Activo / Cerrado
function EtiquetaEstado({ estado }) {
  let datos = { texto: estado, clases: "bg-[#f5f5f5] text-[#888]", colorPunto: "#bbb" };
  if (ESTADOS[estado]) {
    datos = ESTADOS[estado];
  }
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-[4px] rounded-[20px] text-[11px] font-semibold ${datos.clases}`}>
      <span style={{ backgroundColor: datos.colorPunto }} className="w-1.5 h-1.5 rounded-full"></span>
      {datos.texto}
    </span>
  );
}

// Una fila de periodo dentro de la tarjeta de su ciclo, con sus botones según el estado
function FilaPeriodo({ periodo, ciclo, onAccion, onEditar }) {
  let colorBarra = "#bbb";
  if (ESTADOS[periodo.estado]) {
    colorBarra = ESTADOS[periodo.estado].colorPunto;
  }

  // Un periodo solo se activa si su ciclo está activo (regla del backend): se avisa desde antes
  const cicloActivo = ciclo.estado === "activo";
  let ayudaActivar = "";
  if (!cicloActivo) {
    ayudaActivar = `Primero activa el ciclo ${ciclo.nombre}`;
  }

  return (
    <div className="flex items-center gap-3 px-6 py-3 border-b border-[#f0f2f7] last:border-b-0">
      <div style={{ backgroundColor: colorBarra }} className="w-[3px] h-8 rounded-sm flex-shrink-0"></div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-text-ccv">{periodo.nombre}</p>
        <p className="text-[11px] text-muted-ccv mt-0.5">
          {formatearFecha(periodo.fecha_inicio)} — {formatearFecha(periodo.fecha_fin)}
        </p>
      </div>
      <EtiquetaEstado estado={periodo.estado} />
      <div className="flex items-center gap-1.5 w-[210px] justify-end">
        {periodo.estado === "proximo" && (
          <button
            type="button"
            onClick={() => onAccion("activar", "periodo", periodo)}
            disabled={!cicloActivo}
            title={ayudaActivar}
            className={`${BOTON_CHICO} border-[#9FE1CB] text-[#0F6E56] hover:bg-success-bg-ccv`}
          >
            Activar
          </button>
        )}
        {periodo.estado === "activo" && (
          <button
            type="button"
            onClick={() => onAccion("cerrar", "periodo", periodo)}
            className={`${BOTON_CHICO} border-[#f5ddb8] text-[#854F0B] hover:bg-warning-bg-ccv`}
          >
            Cerrar
          </button>
        )}
        {periodo.estado !== "cerrado" && (
          <button
            type="button"
            onClick={() => onEditar(periodo)}
            className={`${BOTON_CHICO} border-border-ccv text-muted-ccv hover:bg-bg-ccv`}
          >
            Editar
          </button>
        )}
        {periodo.estado === "proximo" && (
          <button
            type="button"
            onClick={() => onAccion("eliminar", "periodo", periodo)}
            className={`${BOTON_CHICO} border-[#f5c0b8] text-[#A32D2D] hover:bg-[#FCEBEB]`}
          >
            Eliminar
          </button>
        )}
      </div>
    </div>
  );
}

export function CiclosContent() {
  const { recargarCicloActivo } = useCicloActivo();

  const [ciclos, setCiclos] = useState([]);
  const [periodos, setPeriodos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState("");

  // Ids de los ciclos que están desplegados (se ven sus periodos)
  const [expandidos, setExpandidos] = useState([]);

  // Modales: null = cerrado. modalCiclo = { ciclo } (ciclo null = crear); modalPeriodo = { ciclo, periodo }
  const [modalCiclo, setModalCiclo] = useState(null);
  const [modalPeriodo, setModalPeriodo] = useState(null);

  // Acción que se está confirmando: { tipo: "activar" | "cerrar" | "eliminar", objeto: "ciclo" | "periodo", registro }
  const [accion, setAccion] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // Pide ciclos y periodos al mismo tiempo (Promise.all espera a los dos)
  const cargarDatos = useCallback(async () => {
    try {
      const [listaCiclos, listaPeriodos] = await Promise.all([fetchCiclos(), fetchPeriodos()]);
      setCiclos(listaCiclos);
      setPeriodos(listaPeriodos);
      return listaCiclos;
    } catch (error) {
      console.error(error);
      setMensajeError("No se pudieron cargar los ciclos. Intenta recargar la página.");
      return [];
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    async function cargarPrimeraVez() {
      const listaCiclos = await cargarDatos();
      // Al entrar, se despliega el ciclo activo (o, si no hay, el más reciente)
      const activo = listaCiclos.find((ciclo) => ciclo.estado === "activo");
      if (activo) {
        setExpandidos([activo.id]);
      } else if (listaCiclos.length > 0) {
        setExpandidos([listaCiclos[0].id]);
      }
    }
    cargarPrimeraVez();
  }, [cargarDatos]);

  // Después de crear o editar: se recargan los datos y el navbar
  const despuesDeGuardar = async () => {
    await cargarDatos();
    await recargarCicloActivo();
  };

  const alternarCiclo = (cicloId) => {
    if (expandidos.includes(cicloId)) {
      setExpandidos(expandidos.filter((id) => id !== cicloId));
    } else {
      setExpandidos([...expandidos, cicloId]);
    }
  };

  const pedirConfirmacion = (tipo, objeto, registro) => {
    setMensajeError("");
    setAccion({ tipo, objeto, registro });
  };

  // Ejecuta la acción confirmada en el popup
  const ejecutarAccion = async () => {
    const { tipo, objeto, registro } = accion;
    try {
      setGuardando(true);
      if (objeto === "ciclo" && tipo === "activar") {
        await activarCiclo(registro.id);
      }
      if (objeto === "ciclo" && tipo === "cerrar") {
        await cerrarCiclo(registro.id);
      }
      if (objeto === "ciclo" && tipo === "eliminar") {
        await deleteCiclo(registro.id);
      }
      if (objeto === "periodo" && tipo === "activar") {
        await activarPeriodo(registro.id);
      }
      if (objeto === "periodo" && tipo === "cerrar") {
        await cerrarPeriodo(registro.id);
      }
      if (objeto === "periodo" && tipo === "eliminar") {
        await deletePeriodo(registro.id);
      }
      // Cerrar un ciclo también cierra sus periodos: lo más seguro es volver a pedir todo
      await despuesDeGuardar();
    } catch (error) {
      console.error(error);
      // El backend explica qué regla no se cumplió (ej. "Ya hay un ciclo activo…")
      setMensajeError(obtenerMensajeError(error, "No se pudo completar la acción."));
    } finally {
      setGuardando(false);
      setAccion(null);
    }
  };

  if (cargando) {
    return (
      <div className="flex-1 bg-bg-ccv px-8 py-7">
        <p className="text-[13px] text-muted-ccv">Cargando ciclos...</p>
      </div>
    );
  }

  const cicloActivo = ciclos.find((ciclo) => ciclo.estado === "activo");
  let periodosDelActivo = [];
  let periodoActivo = null;
  if (cicloActivo) {
    periodosDelActivo = periodos.filter((periodo) => periodo.ciclo === cicloActivo.id);
    periodoActivo = periodosDelActivo.find((periodo) => periodo.estado === "activo");
  }

  // ----- Textos del popup de confirmación -----
  let popupConfirmar = null;
  if (accion && accion.tipo !== "eliminar") {
    const nombre = accion.registro.nombre;
    if (accion.objeto === "ciclo" && accion.tipo === "activar") {
      popupConfirmar = {
        titulo: "Activar ciclo escolar",
        subtitulo: "Solo puede haber un ciclo activo a la vez",
        mensaje: <>El ciclo <strong>{nombre}</strong> pasará a ser el ciclo activo. Después podrás activar sus periodos.</>,
        textoBoton: "Activar ciclo",
        variante: "verde",
        palabra: "",
      };
    }
    if (accion.objeto === "ciclo" && accion.tipo === "cerrar") {
      popupConfirmar = {
        titulo: "Cerrar ciclo escolar",
        subtitulo: "Esta acción no se puede deshacer",
        mensaje: <>Al cerrar el ciclo <strong>{nombre}</strong>, todos sus periodos se cerrarán y nadie podrá registrar o modificar calificaciones ni asistencias. Esta acción es permanente.</>,
        textoBoton: "Cerrar ciclo",
        variante: "ambar",
        palabra: "CERRAR",
      };
    }
    if (accion.objeto === "periodo" && accion.tipo === "activar") {
      popupConfirmar = {
        titulo: "Activar periodo",
        subtitulo: "Solo puede haber un periodo activo a la vez",
        mensaje: <><strong>{nombre}</strong> pasará a ser el periodo activo: los docentes podrán registrar calificaciones y asistencias en él.</>,
        textoBoton: "Activar periodo",
        variante: "verde",
        palabra: "",
      };
    }
    if (accion.objeto === "periodo" && accion.tipo === "cerrar") {
      popupConfirmar = {
        titulo: "Cerrar periodo",
        subtitulo: "Esta acción no se puede deshacer",
        mensaje: <>Al cerrar <strong>{nombre}</strong>, los docentes ya no podrán registrar ni modificar calificaciones ni asistencias de este periodo.</>,
        textoBoton: "Cerrar periodo",
        variante: "ambar",
        palabra: "CERRAR",
      };
    }
  }

  return (
    <div className="flex-1 overflow-y-auto bg-bg-ccv px-8 py-7 flex flex-col gap-5">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[20px] font-semibold text-text-ccv">Ciclos escolares</h2>
          <p className="text-[13px] text-muted-ccv mt-0.5">
            Cada ciclo engloba sus periodos académicos (parciales, exámenes)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalCiclo({ ciclo: null })}
          className="bg-primary-ccv text-white px-[18px] py-[9px] rounded-[8px] text-[13px] font-medium cursor-pointer flex items-center gap-[7px] transition hover:bg-[#0f2548]"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Nuevo ciclo escolar
        </button>
      </div>

      {/* Error de la última acción (lo explica el backend) */}
      {mensajeError && (
        <div className="flex items-start justify-between gap-3 px-4 py-3 bg-danger-bg-ccv border border-danger-border-ccv rounded-[8px] text-[13px] text-danger-ccv font-medium">
          <span>{mensajeError}</span>
          <button type="button" onClick={() => setMensajeError("")} className="cursor-pointer text-[16px] leading-none">
            ×
          </button>
        </div>
      )}

      {/* Banner del ciclo activo */}
      {cicloActivo && (
        <div className="bg-primary-ccv rounded-[14px] px-8 py-5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-[10px] bg-white/10 flex items-center justify-center flex-shrink-0">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <rect x="2" y="4" width="18" height="15" rx="2.5" stroke="rgba(255,255,255,0.8)" strokeWidth="1.4" />
                <path d="M7 2v4M15 2v4M2 9h18" stroke="rgba(255,255,255,0.8)" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <p className="text-[16px] font-semibold text-white">Ciclo escolar {cicloActivo.nombre}</p>
              <p className="text-[12px] text-white/55 mt-0.5">
                {formatearFecha(cicloActivo.fecha_inicio)} — {formatearFecha(cicloActivo.fecha_fin)} · {periodosDelActivo.length} periodos
              </p>
            </div>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-[10px] px-5 py-2.5 text-center">
            <p className="text-[15px] font-semibold text-white">{periodoActivo ? periodoActivo.nombre : "—"}</p>
            <p className="text-[11px] text-white/50 mt-0.5">Periodo activo</p>
          </div>
        </div>
      )}

      {!cicloActivo && (
        <div className="px-4 py-3 bg-warning-bg-ccv border border-[#f5ddb8] rounded-[10px] text-[13px] text-warning-ccv">
          No hay un ciclo escolar activo. Crea uno (o usa uno en estado Próximo), agrega sus periodos y actívalo.
        </div>
      )}

      {/* Reglas del sistema (como en el diseño) */}
      <div className="px-4 py-3 bg-info-bg-ccv border border-[#B5D4F4] rounded-[10px]">
        <p className="text-[12px] font-semibold text-[#0C447C] mb-1">Reglas del sistema</p>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-0.5 text-[12px] text-[#185FA5]">
          <li>· Solo un ciclo y un periodo activos a la vez</li>
          <li>· Lo cerrado no se puede reabrir</li>
          <li>· Los periodos quedan dentro de las fechas de su ciclo</li>
          <li>· Al cerrar un ciclo se cierran todos sus periodos</li>
        </ul>
      </div>

      {/* Lista de ciclos */}
      {ciclos.length === 0 && (
        <p className="text-[13px] text-[#bbb] italic text-center py-8">Todavía no hay ciclos escolares.</p>
      )}

      <div className="flex flex-col gap-3">
        {ciclos.map((ciclo) => {
          const periodosDelCiclo = periodos.filter((periodo) => periodo.ciclo === ciclo.id);
          const estaExpandido = expandidos.includes(ciclo.id);

          let bordeIzquierdo = "";
          if (ciclo.estado === "activo") {
            bordeIzquierdo = "border-l-4 border-l-[#1D9E75]";
          }

          let textoPeriodos = `${periodosDelCiclo.length} periodos`;
          if (periodosDelCiclo.length === 1) {
            textoPeriodos = "1 periodo";
          }

          let claseFlecha = "transition";
          if (estaExpandido) {
            claseFlecha = "transition rotate-180";
          }

          return (
            <div key={ciclo.id} className={`bg-white border border-border-ccv rounded-[12px] overflow-hidden ${bordeIzquierdo}`}>
              {/* Encabezado del ciclo: al hacer clic se despliega o se oculta */}
              <div
                onClick={() => alternarCiclo(ciclo.id)}
                className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-[#fafbfd]"
              >
                <div className="flex items-center gap-3">
                  <EtiquetaEstado estado={ciclo.estado} />
                  <div>
                    <p className="text-[14px] font-semibold text-text-ccv">Ciclo escolar {ciclo.nombre}</p>
                    <p className="text-[12px] text-muted-ccv mt-0.5">
                      {formatearFecha(ciclo.fecha_inicio)} — {formatearFecha(ciclo.fecha_fin)} · {textoPeriodos}
                    </p>
                  </div>
                </div>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className={`text-muted-ccv ${claseFlecha}`}>
                  <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              {estaExpandido && (
                <div className="border-t border-border-ccv">
                  <p className="px-6 pt-3 pb-1 text-[10px] font-semibold text-muted-ccv uppercase tracking-wider">
                    Periodos académicos
                  </p>

                  {periodosDelCiclo.length === 0 && (
                    <p className="px-6 py-5 text-center text-[13px] text-[#bbb] italic">Sin periodos creados aún</p>
                  )}

                  {periodosDelCiclo.map((periodo) => (
                    <FilaPeriodo
                      key={periodo.id}
                      periodo={periodo}
                      ciclo={ciclo}
                      onAccion={pedirConfirmacion}
                      onEditar={(periodoElegido) => setModalPeriodo({ ciclo, periodo: periodoElegido })}
                    />
                  ))}

                  {/* Acciones del ciclo (según su estado) */}
                  {ciclo.estado !== "cerrado" && (
                    <div className="flex items-center gap-2 px-6 py-3 bg-[#fafbfd] border-t border-border-ccv">
                      {ciclo.estado === "proximo" && (
                        <button
                          type="button"
                          onClick={() => pedirConfirmacion("activar", "ciclo", ciclo)}
                          className={`${BOTON_PIE} border-[#9FE1CB] text-[#0F6E56] hover:bg-success-bg-ccv`}
                        >
                          Activar ciclo
                        </button>
                      )}
                      {ciclo.estado === "activo" && (
                        <button
                          type="button"
                          onClick={() => pedirConfirmacion("cerrar", "ciclo", ciclo)}
                          className={`${BOTON_PIE} border-[#f5ddb8] text-[#854F0B] hover:bg-warning-bg-ccv`}
                        >
                          Cerrar ciclo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setModalPeriodo({ ciclo, periodo: null })}
                        className={`${BOTON_PIE} border-border-ccv text-text-ccv hover:bg-bg-ccv`}
                      >
                        + Agregar periodo
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalCiclo({ ciclo })}
                        className={`${BOTON_PIE} border-border-ccv text-muted-ccv hover:bg-bg-ccv`}
                      >
                        Editar ciclo
                      </button>
                      {ciclo.estado === "proximo" && (
                        <button
                          type="button"
                          onClick={() => pedirConfirmacion("eliminar", "ciclo", ciclo)}
                          disabled={periodosDelCiclo.length > 0}
                          title={periodosDelCiclo.length > 0 ? "Primero elimina sus periodos" : ""}
                          className={`${BOTON_PIE} ml-auto border-[#f5c0b8] text-[#A32D2D] hover:bg-[#FCEBEB]`}
                        >
                          Eliminar ciclo
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ---------- Modales y popups ---------- */}

      {modalCiclo && (
        <ModalCiclo ciclo={modalCiclo.ciclo} onClose={() => setModalCiclo(null)} onGuardado={despuesDeGuardar} />
      )}

      {modalPeriodo && (
        <ModalPeriodo
          ciclo={modalPeriodo.ciclo}
          periodo={modalPeriodo.periodo}
          onClose={() => setModalPeriodo(null)}
          onGuardado={despuesDeGuardar}
        />
      )}

      {popupConfirmar && (
        <PopupConfirmarAccion
          titulo={popupConfirmar.titulo}
          subtitulo={popupConfirmar.subtitulo}
          mensaje={popupConfirmar.mensaje}
          textoBoton={popupConfirmar.textoBoton}
          variante={popupConfirmar.variante}
          palabraConfirmacion={popupConfirmar.palabra}
          onCancelar={() => setAccion(null)}
          onConfirmar={ejecutarAccion}
          estaGuardando={guardando}
        />
      )}

      {accion && accion.tipo === "eliminar" && (
        <PopupEliminar
          tipo={accion.objeto}
          nombre={accion.registro.nombre}
          onCancelar={() => setAccion(null)}
          onConfirmar={ejecutarAccion}
          estaEliminando={guardando}
        />
      )}
    </div>
  );
}
