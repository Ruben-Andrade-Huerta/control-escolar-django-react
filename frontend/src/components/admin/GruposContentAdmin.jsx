import { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  getSortedRowModel,
  getPaginationRowModel,
} from "@tanstack/react-table";
import { fetchGrupos } from "../../services/grupos";
import { ModalCrearGrupo } from "./ModalCrearGrupo";
import { ModalEditarGrupo } from "./ModalEditarGrupo";
import { MenuExportar } from "./MenuExportar";
import { EXPORTAR_GRUPOS } from "./configuracionesExportar";
import { TURNOS, GRADOS, obtenerNivel, obtenerTextoIcono } from "./gruposHelpers";

const GRUPOS_POR_PAGINA = 8;

// Regresa solo los grupos que cumplen con la búsqueda y los filtros
function filtrarGrupos(grupos, busqueda, filtroGrado, filtroTurno, filtroEstado) {
  // Se quita el "°" para que buscar "5a" encuentre "5°A"
  const textoBuscado = busqueda.toLowerCase().replaceAll("°", "");

  return grupos.filter((grupo) => {
    // Búsqueda por nombre
    const nombreSinGrado = grupo.nombre.toLowerCase().replaceAll("°", "");
    const coincideBusqueda = nombreSinGrado.includes(textoBuscado);

    // Filtro por grado ("" = todos los grados). El select regresa texto, por eso se compara con String()
    let coincideGrado = true;
    if (filtroGrado !== "") {
      coincideGrado = String(grupo.grado) === filtroGrado;
    }

    // Filtro por turno ("" = todos los turnos)
    let coincideTurno = true;
    if (filtroTurno !== "") {
      coincideTurno = grupo.turno === filtroTurno;
    }

    // Filtro por estado ("" = todos los estados)
    let coincideEstado = true;
    if (filtroEstado === "activo") {
      coincideEstado = grupo.is_active === true;
    }
    if (filtroEstado === "inactivo") {
      coincideEstado = grupo.is_active === false;
    }

    return coincideBusqueda && coincideGrado && coincideTurno && coincideEstado;
  });
}

const columns = [
  {
    accessorKey: "nombre",
    header: "Grupo",
    cell: (info) => (
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-[9px] bg-info-bg-ccv flex items-center justify-center text-[13px] font-bold text-[#185FA5] flex-shrink-0">
          {obtenerTextoIcono(info.getValue())}
        </div>
        <span className="font-medium">{info.getValue()}</span>
      </div>
    ),
  },
  {
    accessorKey: "grado",
    header: "Grado",
    cell: (info) => {
      const grado = info.getValue();
      return (
        <div>
          <p className="text-[#555]">{grado}° Grado</p>
          <p className="text-[11px] text-muted-ccv">{obtenerNivel(grado)}</p>
        </div>
      );
    },
  },
  {
    accessorKey: "turno",
    header: "Turno",
    cell: (info) => {
      const turno = TURNOS[info.getValue()];
      if (!turno) {
        return info.getValue();
      }
      return (
        <span className={`inline-block px-2.5 py-[3px] rounded-[10px] text-[11px] font-medium ${turno.clases}`}>
          {turno.texto}
        </span>
      );
    },
  },
  {
    accessorKey: "total_alumnos",
    header: "Alumnos",
    cell: (info) => {
      const total = info.getValue();
      if (total === 0) {
        return <span className="text-[#bbb]">0 alumnos</span>;
      }

      let texto = `${total} alumnos`;
      if (total === 1) {
        texto = "1 alumno";
      }
      return (
        <span className="inline-flex items-center gap-[5px]">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <circle cx="6" cy="5" r="3" stroke="#888" strokeWidth="1.2" />
            <path d="M1 14c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="#888" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          {texto}
        </span>
      );
    },
  },
  {
    accessorKey: "is_active",
    header: "Estado",
    cell: (info) => {
      const estaActivo = info.getValue();
      if (estaActivo) {
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-[3px] rounded-[10px] text-[11px] font-medium bg-success-bg-ccv text-success-ccv">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1D9E75]"></span>
            Activo
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-[3px] rounded-[10px] text-[11px] font-medium bg-[#f5f5f5] text-[#999]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#bbb]"></span>
          Inactivo
        </span>
      );
    },
  },
];

// Flecha que se muestra junto al encabezado según cómo esté ordenada la columna
function IconoOrden({ orden }) {
  if (orden === "asc") {
    return <span className="ml-1.5 text-primary-ccv">↑</span>;
  }
  if (orden === "desc") {
    return <span className="ml-1.5 text-primary-ccv">↓</span>;
  }
  return <span className="ml-1.5 opacity-40">↕</span>;
}

export function GruposContent() {
  const [data, setData] = useState([]);
  const [showModal, setShowModal] = useState(false);
  // Grupo al que se le hizo clic en la tabla (null = modal de editar cerrado)
  const [grupoSeleccionado, setGrupoSeleccionado] = useState(null);
  const [sorting, setSorting] = useState([]);

  // Búsqueda y filtros
  const [busqueda, setBusqueda] = useState("");
  const [filtroGrado, setFiltroGrado] = useState("");
  const [filtroTurno, setFiltroTurno] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");

  useEffect(() => {
    async function cargarGrupos() {
      try {
        const grupos = await fetchGrupos();
        setData(grupos);
      } catch (error) {
        console.error(error);
      }
    }
    cargarGrupos();
  }, []);

  // useMemo: la lista filtrada solo se recalcula cuando cambian los datos o los filtros
  const gruposFiltrados = useMemo(() => {
    return filtrarGrupos(data, busqueda, filtroGrado, filtroTurno, filtroEstado);
  }, [data, busqueda, filtroGrado, filtroTurno, filtroEstado]);

  const table = useReactTable({
    data: gruposFiltrados,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Igual que en Usuarios: no regresar a la página 1 cuando cambian los datos;
    // sí se regresa cuando cambian la búsqueda o los filtros (ver cambiarBusqueda, etc.)
    autoResetPageIndex: false,
    initialState: {
      pagination: {
        pageSize: GRUPOS_POR_PAGINA,
      },
    },
    state: {
      sorting,
    },
    onSortingChange: setSorting,
  });

  // Cuando el modal crea un grupo, se agrega a la lista sin volver a pedirla al backend
  const agregarGrupo = (grupoCreado) => {
    setData([...data, grupoCreado]);
  };

  // Cuando el modal de editar guarda, se reemplaza ese grupo en la lista
  const actualizarGrupo = (grupoActualizado) => {
    const nuevaLista = data.map((grupo) => {
      if (grupo.id === grupoActualizado.id) {
        return grupoActualizado;
      }
      return grupo;
    });
    setData(nuevaLista);
  };

  // Cuando el modal elimina un grupo, se quita de la lista (filter deja todos menos ese)
  const quitarGrupo = (idEliminado) => {
    const nuevaLista = data.filter((grupo) => grupo.id !== idEliminado);
    setData(nuevaLista);
  };

  // Al cambiar la búsqueda o un filtro, se regresa a la página 1
  const cambiarBusqueda = (event) => {
    setBusqueda(event.target.value);
    table.setPageIndex(0);
  };

  const cambiarFiltroGrado = (event) => {
    setFiltroGrado(event.target.value);
    table.setPageIndex(0);
  };

  const cambiarFiltroTurno = (event) => {
    setFiltroTurno(event.target.value);
    table.setPageIndex(0);
  };

  const cambiarFiltroEstado = (event) => {
    setFiltroEstado(event.target.value);
    table.setPageIndex(0);
  };

  // Contadores (de todos los grupos, sin filtros)
  const totalMatutino = data.filter((grupo) => grupo.turno === "matutino").length;
  const totalVespertino = data.filter((grupo) => grupo.turno === "vespertino").length;
  const totalActivos = data.filter((grupo) => grupo.is_active === true).length;

  // Texto "Mostrando 1–8 de 12 grupos"
  const totalFiltrados = gruposFiltrados.length;
  const paginaActual = table.getState().pagination.pageIndex;
  let primerGrupo = 0;
  if (totalFiltrados > 0) {
    primerGrupo = paginaActual * GRUPOS_POR_PAGINA + 1;
  }
  const ultimoGrupo = Math.min((paginaActual + 1) * GRUPOS_POR_PAGINA, totalFiltrados);

  // Grupos para exportar: todos los que pasan los filtros, en el orden de la tabla y de todas las páginas
  // (getPrePaginationRowModel = las filas antes de partirlas en páginas)
  const filasSinPaginar = table.getPrePaginationRowModel().rows;
  const gruposParaExportar = filasSinPaginar.map((fila) => fila.original);

  let hayFiltros = false;
  if (busqueda !== "" || filtroGrado !== "" || filtroTurno !== "" || filtroEstado !== "") {
    hayFiltros = true;
  }

  // Números de página para los botones (0, 1, 2...)
  const numerosDePagina = [];
  for (let i = 0; i < table.getPageCount(); i++) {
    numerosDePagina.push(i);
  }

  return (
    <div className="flex-1 overflow-y-auto bg-bg-ccv px-8 py-7 flex flex-col gap-5">
      {/* Encabezado de la página */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[20px] font-semibold text-text-ccv">Gestión de grupos</h2>
          <p className="text-[13px] text-muted-ccv mt-0.5">
            Administra los grupos del ciclo escolar activo
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-primary-ccv text-white px-[18px] py-[9px] rounded-[8px] text-[13px] font-medium cursor-pointer flex items-center gap-[7px] transition hover:bg-[#0f2548]"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Nuevo grupo
        </button>
      </div>

      {/* Contadores */}
      <div className="flex gap-3">
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#185FA5]"></span>
          Total: <strong className="text-text-ccv text-[15px] font-semibold">{data.length}</strong>
        </div>
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#854F0B]"></span>
          Matutino: <strong className="text-text-ccv text-[15px] font-semibold">{totalMatutino}</strong>
        </div>
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#534AB7]"></span>
          Vespertino: <strong className="text-text-ccv text-[15px] font-semibold">{totalVespertino}</strong>
        </div>
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#1D9E75]"></span>
          Activos: <strong className="text-text-ccv text-[15px] font-semibold">{totalActivos}</strong>
        </div>
      </div>

      {/* Búsqueda y filtros */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-[340px]">
          <svg
            className="absolute left-[11px] top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-muted-ccv pointer-events-none"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <circle cx="6.5" cy="6.5" r="4.5" />
            <path d="M10 10l3.5 3.5" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={busqueda}
            onChange={cambiarBusqueda}
            placeholder="Buscar grupo (ej. 5A)..."
            className="w-full h-[38px] border border-border-ccv rounded-[8px] pl-[35px] pr-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]"
          />
        </div>
        <select
          value={filtroGrado}
          onChange={cambiarFiltroGrado}
          className="h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none cursor-pointer focus:border-primary-ccv"
        >
          <option value="">Todos los grados</option>
          {GRADOS.map((numero) => (
            <option key={numero} value={numero}>
              {numero}° Grado
            </option>
          ))}
        </select>
        <select
          value={filtroTurno}
          onChange={cambiarFiltroTurno}
          className="h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none cursor-pointer focus:border-primary-ccv"
        >
          <option value="">Todos los turnos</option>
          <option value="matutino">Matutino</option>
          <option value="vespertino">Vespertino</option>
        </select>
        <select
          value={filtroEstado}
          onChange={cambiarFiltroEstado}
          className="h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none cursor-pointer focus:border-primary-ccv"
        >
          <option value="">Todos los estados</option>
          <option value="activo">Activo</option>
          <option value="inactivo">Inactivo</option>
        </select>

        <MenuExportar registros={gruposParaExportar} hayFiltros={hayFiltros} configuracion={EXPORTAR_GRUPOS} />
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-[12px] border border-border-ccv overflow-hidden">
        <table className="w-full border-collapse text-[13.5px]">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="bg-[#f8f9fc] border-b border-border-ccv">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="text-left px-4 py-3 text-[11px] font-semibold text-muted-ccv uppercase tracking-wider cursor-pointer select-none whitespace-nowrap hover:text-primary-ccv"
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    <IconoOrden orden={header.column.getIsSorted()} />
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => setGrupoSeleccionado(row.original)}
                className="border-b border-[#f0f2f7] last:border-b-0 cursor-pointer transition hover:bg-hover-ccv"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-[13px] text-text-ccv align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}

            {/* Mensaje cuando no hay resultados */}
            {totalFiltrados === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-[13px] text-muted-ccv">
                  No se encontraron grupos
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Paginación */}
        <div className="flex items-center justify-between px-4 py-3.5 border-t border-border-ccv">
          <p className="text-[12px] text-muted-ccv">
            Mostrando {primerGrupo}–{ultimoGrupo} de {totalFiltrados} grupos
          </p>
          <div className="flex gap-1">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="w-8 h-8 border border-border-ccv rounded-[7px] bg-white text-[13px] text-muted-ccv flex items-center justify-center cursor-pointer transition hover:border-primary-ccv hover:text-primary-ccv disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ‹
            </button>
            {numerosDePagina.map((numero) => {
              let clasesBoton = "bg-white text-muted-ccv border-border-ccv hover:border-primary-ccv hover:text-primary-ccv";
              if (numero === paginaActual) {
                clasesBoton = "bg-primary-ccv text-white border-primary-ccv";
              }
              return (
                <button
                  key={numero}
                  onClick={() => table.setPageIndex(numero)}
                  className={`w-8 h-8 border rounded-[7px] text-[13px] flex items-center justify-center cursor-pointer transition ${clasesBoton}`}
                >
                  {numero + 1}
                </button>
              );
            })}
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="w-8 h-8 border border-border-ccv rounded-[7px] bg-white text-[13px] text-muted-ccv flex items-center justify-center cursor-pointer transition hover:border-primary-ccv hover:text-primary-ccv disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {showModal && (
        <ModalCrearGrupo
          onClose={() => setShowModal(false)}
          onGrupoCreado={agregarGrupo}
        />
      )}

      {grupoSeleccionado && (
        <ModalEditarGrupo
          grupo={grupoSeleccionado}
          onClose={() => setGrupoSeleccionado(null)}
          onGrupoActualizado={actualizarGrupo}
          onGrupoEliminado={quitarGrupo}
        />
      )}
    </div>
  );
}
