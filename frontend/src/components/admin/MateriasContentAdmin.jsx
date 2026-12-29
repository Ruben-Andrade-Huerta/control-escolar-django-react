import { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  getSortedRowModel,
  getPaginationRowModel,
} from "@tanstack/react-table";
import { fetchMaterias } from "../../services/materias";
import { ModalCrearMateria } from "./ModalCrearMateria";
import { ModalEditarMateria } from "./ModalEditarMateria";
import { MenuExportar } from "./MenuExportar";
import { EXPORTAR_MATERIAS } from "./configuracionesExportar";
import { obtenerColorMateria, obtenerInicialesMateria, textoParaBuscar } from "./materiasHelpers";

const MATERIAS_POR_PAGINA = 8;

// En la columna "Grupos asignados" se muestran como máximo 3 grupos; el resto como "+N"
const MAXIMO_GRUPOS_VISIBLES = 3;

// Regresa solo las materias que cumplen con la búsqueda y los filtros
function filtrarMaterias(materias, busqueda, filtroEstado, filtroGrupos) {
  const textoBuscado = textoParaBuscar(busqueda);

  return materias.filter((materia) => {
    // Búsqueda por nombre o por clave (sin importar acentos ni mayúsculas)
    const coincideNombre = textoParaBuscar(materia.nombre).includes(textoBuscado);
    const coincideClave = textoParaBuscar(materia.clave).includes(textoBuscado);
    const coincideBusqueda = coincideNombre || coincideClave;

    // Filtro por estado ("" = todos los estados)
    let coincideEstado = true;
    if (filtroEstado === "activo") {
      coincideEstado = materia.is_active === true;
    }
    if (filtroEstado === "inactivo") {
      coincideEstado = materia.is_active === false;
    }

    // Filtro por grupos ("" = todas)
    let coincideGrupos = true;
    if (filtroGrupos === "con") {
      coincideGrupos = materia.asignaciones.length > 0;
    }
    if (filtroGrupos === "sin") {
      coincideGrupos = materia.asignaciones.length === 0;
    }

    return coincideBusqueda && coincideEstado && coincideGrupos;
  });
}

// Celda de "Grupos asignados": etiquetas 1°A, 2°B... (máximo 3) y "+N" si hay más
function CeldaGrupos({ asignaciones }) {
  if (asignaciones.length === 0) {
    return <span className="text-[12px] text-[#bbb] italic">Sin grupos asignados</span>;
  }

  const visibles = asignaciones.slice(0, MAXIMO_GRUPOS_VISIBLES);
  const restantes = asignaciones.length - visibles.length;

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {visibles.map((asignacion) => (
        <span
          key={asignacion.id}
          // title: al pasar el mouse se ve el turno y el docente
          title={`${asignacion.grupo_nombre} · ${asignacion.turno} · ${asignacion.docente}`}
          className="text-[11px] font-medium px-[7px] py-[2px] rounded-[6px] bg-info-bg-ccv text-[#0C447C]"
        >
          {asignacion.grupo_nombre}
        </span>
      ))}
      {restantes > 0 && <span className="text-[11px] text-[#888]">+{restantes}</span>}
    </div>
  );
}

const columns = [
  {
    accessorKey: "nombre",
    header: "Materia",
    cell: (info) => {
      const materia = info.row.original;
      return (
        <div className="flex items-center gap-2.5">
          <div
            style={{ backgroundColor: obtenerColorMateria(materia.id) }}
            className="w-9 h-9 rounded-[9px] flex items-center justify-center text-[13px] font-bold text-white flex-shrink-0"
          >
            {obtenerInicialesMateria(materia.nombre)}
          </div>
          <span className="font-medium">{materia.nombre}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "clave",
    header: "Clave",
    cell: (info) => (
      <span className="inline-block px-2.5 py-[3px] rounded-[6px] text-[11px] font-semibold bg-[#f0f2f7] text-[#555] font-mono tracking-wider">
        {info.getValue()}
      </span>
    ),
  },
  {
    // Esta columna no es un campo directo: se ordena por la cantidad de grupos
    id: "grupos",
    accessorFn: (materia) => materia.asignaciones.length,
    header: "Grupos asignados",
    cell: (info) => <CeldaGrupos asignaciones={info.row.original.asignaciones} />,
  },
  {
    accessorKey: "is_active",
    header: "Estado",
    cell: (info) => {
      const estaActiva = info.getValue();
      if (estaActiva) {
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-[3px] rounded-[10px] text-[11px] font-medium bg-success-bg-ccv text-success-ccv">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1D9E75]"></span>
            Activa
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-[3px] rounded-[10px] text-[11px] font-medium bg-[#f5f5f5] text-[#999]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#bbb]"></span>
          Inactiva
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

export function MateriasContent() {
  const [data, setData] = useState([]);
  const [showModal, setShowModal] = useState(false);
  // Materia a la que se le hizo clic en la tabla (null = modal de editar cerrado)
  const [materiaSeleccionada, setMateriaSeleccionada] = useState(null);
  const [sorting, setSorting] = useState([]);

  // Búsqueda y filtros
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroGrupos, setFiltroGrupos] = useState("");

  useEffect(() => {
    async function cargarMaterias() {
      try {
        const materias = await fetchMaterias();
        setData(materias);
      } catch (error) {
        console.error(error);
      }
    }
    cargarMaterias();
  }, []);

  // useMemo: la lista filtrada solo se recalcula cuando cambian los datos o los filtros
  const materiasFiltradas = useMemo(() => {
    return filtrarMaterias(data, busqueda, filtroEstado, filtroGrupos);
  }, [data, busqueda, filtroEstado, filtroGrupos]);

  const table = useReactTable({
    data: materiasFiltradas,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Igual que en Usuarios y Grupos: la página solo regresa a 1 cuando cambian la búsqueda o los filtros
    autoResetPageIndex: false,
    initialState: {
      pagination: {
        pageSize: MATERIAS_POR_PAGINA,
      },
    },
    state: {
      sorting,
    },
    onSortingChange: setSorting,
  });

  // Cuando el modal crea una materia, se agrega a la lista sin volver a pedirla al backend
  const agregarMateria = (materiaCreada) => {
    setData([...data, materiaCreada]);
  };

  // Cuando el modal de editar guarda, se reemplaza esa materia en la lista
  const actualizarMateria = (materiaActualizada) => {
    const nuevaLista = data.map((materia) => {
      if (materia.id === materiaActualizada.id) {
        return materiaActualizada;
      }
      return materia;
    });
    setData(nuevaLista);
  };

  // Cuando el modal elimina una materia, se quita de la lista (filter deja todas menos esa)
  const quitarMateria = (idEliminado) => {
    const nuevaLista = data.filter((materia) => materia.id !== idEliminado);
    setData(nuevaLista);
  };

  // Al cambiar la búsqueda o un filtro, se regresa a la página 1
  const cambiarBusqueda = (event) => {
    setBusqueda(event.target.value);
    table.setPageIndex(0);
  };

  const cambiarFiltroEstado = (event) => {
    setFiltroEstado(event.target.value);
    table.setPageIndex(0);
  };

  const cambiarFiltroGrupos = (event) => {
    setFiltroGrupos(event.target.value);
    table.setPageIndex(0);
  };

  // Contadores (de todas las materias, sin filtros)
  const totalActivas = data.filter((materia) => materia.is_active === true).length;
  const totalInactivas = data.filter((materia) => materia.is_active === false).length;
  const totalSinGrupos = data.filter((materia) => materia.asignaciones.length === 0).length;

  // Texto "Mostrando 1–8 de 12 materias"
  const totalFiltradas = materiasFiltradas.length;
  const paginaActual = table.getState().pagination.pageIndex;
  let primeraMateria = 0;
  if (totalFiltradas > 0) {
    primeraMateria = paginaActual * MATERIAS_POR_PAGINA + 1;
  }
  const ultimaMateria = Math.min((paginaActual + 1) * MATERIAS_POR_PAGINA, totalFiltradas);

  // Materias para exportar: todos los que pasan los filtros, en el orden de la tabla y de todas las páginas
  // (getPrePaginationRowModel = las filas antes de partirlas en páginas)
  const filasSinPaginar = table.getPrePaginationRowModel().rows;
  const materiasParaExportar = filasSinPaginar.map((fila) => fila.original);

  let hayFiltros = false;
  if (busqueda !== "" || filtroEstado !== "" || filtroGrupos !== "") {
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
          <h2 className="text-[20px] font-semibold text-text-ccv">Gestión de materias</h2>
          <p className="text-[13px] text-muted-ccv mt-0.5">
            Catálogo de materias que se imparten en el colegio
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-primary-ccv text-white px-[18px] py-[9px] rounded-[8px] text-[13px] font-medium cursor-pointer flex items-center gap-[7px] transition hover:bg-[#0f2548]"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Nueva materia
        </button>
      </div>

      {/* Contadores */}
      <div className="flex gap-3">
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#185FA5]"></span>
          Total: <strong className="text-text-ccv text-[15px] font-semibold">{data.length}</strong>
        </div>
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#1D9E75]"></span>
          Activas: <strong className="text-text-ccv text-[15px] font-semibold">{totalActivas}</strong>
        </div>
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#bbb]"></span>
          Inactivas: <strong className="text-text-ccv text-[15px] font-semibold">{totalInactivas}</strong>
        </div>
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#C0392B]"></span>
          Sin grupos asignados: <strong className="text-text-ccv text-[15px] font-semibold">{totalSinGrupos}</strong>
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
            placeholder="Buscar por nombre o clave..."
            className="w-full h-[38px] border border-border-ccv rounded-[8px] pl-[35px] pr-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]"
          />
        </div>
        <select
          value={filtroEstado}
          onChange={cambiarFiltroEstado}
          className="h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none cursor-pointer focus:border-primary-ccv"
        >
          <option value="">Todos los estados</option>
          <option value="activo">Activa</option>
          <option value="inactivo">Inactiva</option>
        </select>
        <select
          value={filtroGrupos}
          onChange={cambiarFiltroGrupos}
          className="h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none cursor-pointer focus:border-primary-ccv"
        >
          <option value="">Con y sin grupos</option>
          <option value="con">Con grupos asignados</option>
          <option value="sin">Sin grupos asignados</option>
        </select>

        <MenuExportar registros={materiasParaExportar} hayFiltros={hayFiltros} configuracion={EXPORTAR_MATERIAS} />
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
                onClick={() => setMateriaSeleccionada(row.original)}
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
            {totalFiltradas === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-[13px] text-muted-ccv">
                  No se encontraron materias
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Paginación */}
        <div className="flex items-center justify-between px-4 py-3.5 border-t border-border-ccv">
          <p className="text-[12px] text-muted-ccv">
            Mostrando {primeraMateria}–{ultimaMateria} de {totalFiltradas} materias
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
        <ModalCrearMateria
          onClose={() => setShowModal(false)}
          onMateriaCreada={agregarMateria}
        />
      )}

      {materiaSeleccionada && (
        <ModalEditarMateria
          materia={materiaSeleccionada}
          onClose={() => setMateriaSeleccionada(null)}
          onMateriaActualizada={actualizarMateria}
          onMateriaEliminada={quitarMateria}
        />
      )}
    </div>
  );
}
