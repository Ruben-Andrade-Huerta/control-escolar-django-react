import { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  getSortedRowModel,
  getPaginationRowModel,
} from "@tanstack/react-table";
import dayjs from "dayjs";
import { fetchUsuarios } from "../../services/usuarios";
import { ModalCrearUsuario } from "./ModalCrearUsuario";
import { ModalEditarUsuario } from "./ModalEditarUsuario";
import { MenuExportar } from "./MenuExportar";
import { EXPORTAR_USUARIOS } from "./configuracionesExportar";
import { ROLES, obtenerIniciales, obtenerColorAvatar, obtenerIdentificador } from "./usuariosHelpers";

const USUARIOS_POR_PAGINA = 8;

// Regresa solo los usuarios que cumplen con la búsqueda y los filtros
function filtrarUsuarios(usuarios, busqueda, filtroRol, filtroEstado) {
  const textoBuscado = busqueda.toLowerCase();

  return usuarios.filter((usuario) => {
    const nombreCompleto = `${usuario.first_name} ${usuario.last_name}`.toLowerCase();
    const correo = usuario.email.toLowerCase();
    const identificador = obtenerIdentificador(usuario).toLowerCase();

    // Búsqueda por nombre, correo, matrícula o número de empleado
    const coincideBusqueda =
      nombreCompleto.includes(textoBuscado) ||
      correo.includes(textoBuscado) ||
      identificador.includes(textoBuscado);

    // Filtro por rol ("" = todos los roles)
    let coincideRol = true;
    if (filtroRol !== "") {
      coincideRol = usuario.rol === filtroRol;
    }

    // Filtro por estado ("" = todos los estados)
    let coincideEstado = true;
    if (filtroEstado === "activo") {
      coincideEstado = usuario.is_active === true;
    }
    if (filtroEstado === "inactivo") {
      coincideEstado = usuario.is_active === false;
    }

    return coincideBusqueda && coincideRol && coincideEstado;
  });
}

const columns = [
  {
    id: "nombre",
    header: "Nombre",
    // Se ordena por el nombre completo
    accessorFn: (usuario) => `${usuario.first_name} ${usuario.last_name}`,
    cell: (info) => {
      const usuario = info.row.original;
      return (
        <div className="flex items-center gap-2.5">
          <div
            style={{ backgroundColor: obtenerColorAvatar(usuario) }}
            className="w-[34px] h-[34px] rounded-full flex items-center justify-center text-[12px] font-semibold text-white flex-shrink-0"
          >
            {obtenerIniciales(usuario)}
          </div>
          <span className="font-medium">{info.getValue()}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "email",
    header: "Correo electrónico",
    cell: (info) => <span className="text-[#555]">{info.getValue()}</span>,
  },
  {
    // Matrícula del alumno o número de empleado del docente (no es un campo directo del usuario)
    id: "identificador",
    header: "Matrícula / No. emp.",
    accessorFn: (usuario) => obtenerIdentificador(usuario),
    cell: (info) => {
      const identificador = info.getValue();
      if (identificador === "") {
        return <span className="text-[#ccc]">—</span>;
      }
      return <span className="font-mono text-[12px] text-[#555]">{identificador}</span>;
    },
  },
  {
    accessorKey: "rol",
    header: "Rol",
    cell: (info) => {
      const rol = ROLES[info.getValue()];
      if (!rol) {
        return info.getValue();
      }
      return (
        <span className={`inline-block px-2.5 py-[3px] rounded-[10px] text-[11px] font-medium ${rol.clases}`}>
          {rol.texto}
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
  {
    accessorKey: "date_joined",
    header: "Fecha de registro",
    cell: (info) => (
      <span className="text-muted-ccv">{dayjs(info.getValue()).format("DD/MM/YYYY")}</span>
    ),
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

export function UsuariosContent() {
  const [data, setData] = useState([]);
  const [showModal, setShowModal] = useState(false);
  // Usuario al que se le hizo clic en la tabla (null = modal de editar cerrado)
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  const [sorting, setSorting] = useState([]);

  // Búsqueda y filtros
  const [busqueda, setBusqueda] = useState("");
  const [filtroRol, setFiltroRol] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");

  useEffect(() => {
    async function cargarUsuarios() {
      try {
        const usuarios = await fetchUsuarios();
        setData(usuarios);
      } catch (error) {
        console.error(error);
      }
    }
    cargarUsuarios();
  }, []);

  // useMemo: la lista filtrada solo se vuelve a calcular cuando cambian los datos o los filtros.
  // Si se calculara en cada render, la tabla creería que los datos cambiaron y regresaría a la página 1.
  const usuariosFiltrados = useMemo(() => {
    return filtrarUsuarios(data, busqueda, filtroRol, filtroEstado);
  }, [data, busqueda, filtroRol, filtroEstado]);

  const table = useReactTable({
    data: usuariosFiltrados,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Por defecto la tabla regresa a la página 1 cada vez que cambian los datos.
    // Se apaga para que al editar un usuario de la página 3 sigas en la página 3.
    // Cuando cambian la búsqueda o los filtros sí se regresa a la página 1 (ver cambiarBusqueda, etc.)
    autoResetPageIndex: false,
    initialState: {
      pagination: {
        pageSize: USUARIOS_POR_PAGINA,
      },
    },
    state: {
      sorting,
    },
    onSortingChange: setSorting,
  });

  // Cuando el modal crea un usuario, se agrega a la lista sin volver a pedirla al backend
  const agregarUsuario = (usuarioCreado) => {
    setData([...data, usuarioCreado]);
  };

  // Cuando el modal de editar guarda, se reemplaza ese usuario en la lista
  const actualizarUsuario = (usuarioActualizado) => {
    const nuevaLista = data.map((usuario) => {
      if (usuario.id === usuarioActualizado.id) {
        return usuarioActualizado;
      }
      return usuario;
    });
    setData(nuevaLista);
  };

  // Al cambiar la búsqueda o un filtro, se regresa a la página 1
  const cambiarBusqueda = (event) => {
    setBusqueda(event.target.value);
    table.setPageIndex(0);
  };

  const cambiarFiltroRol = (event) => {
    setFiltroRol(event.target.value);
    table.setPageIndex(0);
  };

  const cambiarFiltroEstado = (event) => {
    setFiltroEstado(event.target.value);
    table.setPageIndex(0);
  };

  // Contadores (de todos los usuarios, sin filtros)
  const totalAlumnos = data.filter((usuario) => usuario.rol === "alumno").length;
  const totalDocentes = data.filter((usuario) => usuario.rol === "docente").length;
  const totalAdmins = data.filter((usuario) => usuario.rol === "admin").length;

  // Texto "Mostrando 1–8 de 20 usuarios"
  const totalFiltrados = usuariosFiltrados.length;
  const paginaActual = table.getState().pagination.pageIndex;
  let primerUsuario = 0;
  if (totalFiltrados > 0) {
    primerUsuario = paginaActual * USUARIOS_POR_PAGINA + 1;
  }
  const ultimoUsuario = Math.min((paginaActual + 1) * USUARIOS_POR_PAGINA, totalFiltrados);

  // Usuarios para exportar: todos los que pasan los filtros, en el orden de la tabla y de todas las páginas
  // (getPrePaginationRowModel = las filas antes de partirlas en páginas)
  const filasSinPaginar = table.getPrePaginationRowModel().rows;
  const usuariosParaExportar = filasSinPaginar.map((fila) => fila.original);

  let hayFiltros = false;
  if (busqueda !== "" || filtroRol !== "" || filtroEstado !== "") {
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
          <h2 className="text-[20px] font-semibold text-text-ccv">Gestión de usuarios</h2>
          <p className="text-[13px] text-muted-ccv mt-0.5">
            Administra alumnos, docentes y administradores del sistema
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-primary-ccv text-white px-[18px] py-[9px] rounded-[8px] text-[13px] font-medium cursor-pointer flex items-center gap-[7px] transition hover:bg-[#0f2548]"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Nuevo usuario
        </button>
      </div>

      {/* Contadores */}
      <div className="flex gap-3">
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#185FA5]"></span>
          Total: <strong className="text-text-ccv text-[15px] font-semibold">{data.length}</strong>
        </div>
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#0F6E56]"></span>
          Alumnos: <strong className="text-text-ccv text-[15px] font-semibold">{totalAlumnos}</strong>
        </div>
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-[#854F0B]"></span>
          Docentes: <strong className="text-text-ccv text-[15px] font-semibold">{totalDocentes}</strong>
        </div>
        <div className="bg-white border border-border-ccv rounded-[8px] px-4 py-2 flex items-center gap-2 text-[13px] text-muted-ccv">
          <span className="w-2 h-2 rounded-full bg-accent-ccv"></span>
          Admins: <strong className="text-text-ccv text-[15px] font-semibold">{totalAdmins}</strong>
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
            placeholder="Buscar por nombre, correo o matrícula..."
            className="w-full h-[38px] border border-border-ccv rounded-[8px] pl-[35px] pr-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]"
          />
        </div>
        <select
          value={filtroRol}
          onChange={cambiarFiltroRol}
          className="h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none cursor-pointer focus:border-primary-ccv"
        >
          <option value="">Todos los roles</option>
          <option value="admin">Administrador</option>
          <option value="docente">Docente</option>
          <option value="alumno">Alumno</option>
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
        <MenuExportar registros={usuariosParaExportar} hayFiltros={hayFiltros} configuracion={EXPORTAR_USUARIOS} />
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
                onClick={() => setUsuarioSeleccionado(row.original)}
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
                  No se encontraron usuarios
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Paginación */}
        <div className="flex items-center justify-between px-4 py-3.5 border-t border-border-ccv">
          <p className="text-[12px] text-muted-ccv">
            Mostrando {primerUsuario}–{ultimoUsuario} de {totalFiltrados} usuarios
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
        <ModalCrearUsuario
          onClose={() => setShowModal(false)}
          onUsuarioCreado={agregarUsuario}
        />
      )}

      {usuarioSeleccionado && (
        <ModalEditarUsuario
          usuario={usuarioSeleccionado}
          onClose={() => setUsuarioSeleccionado(null)}
          onUsuarioActualizado={actualizarUsuario}
        />
      )}
    </div>
  );
}
