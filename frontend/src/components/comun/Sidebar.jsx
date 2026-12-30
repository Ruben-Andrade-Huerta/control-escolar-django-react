import {
  UsersIcon,
  UserGroupIcon,
  BookOpenIcon,
  AcademicCapIcon,
  CalendarDaysIcon,
  DocumentChartBarIcon,
  HomeIcon,
  ClockIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../auth/authProvider";
import { BotonCerrarSesion } from "./BotonCerrarSesion";
import { ROLES, obtenerIniciales } from "../admin/usuariosHelpers";

// ---------- Menú de cada rol (según los diseños) ----------
// disponible: false → la página todavía no existe. Se muestra con la etiqueta "Pronto"
// y no se puede abrir (antes, al darle clic, regresaba al inicio sin explicar por qué).

const MENU_ADMIN = [
  {
    section: "Principal",
    items: [{ label: "Dashboard", path: "/dashboard-admin", icon: HomeIcon, disponible: true }],
  },
  {
    section: "Gestión",
    items: [
      { label: "Usuarios", path: "/usuarios-admin", icon: UsersIcon, disponible: true },
      { label: "Grupos", path: "/admin/grupos", icon: UserGroupIcon, disponible: true },
      { label: "Materias", path: "/admin/materias", icon: BookOpenIcon, disponible: true },
    ],
  },
  {
    section: "Académico",
    items: [
      { label: "Evaluaciones", path: "/admin/evaluaciones", icon: AcademicCapIcon, disponible: false },
      { label: "Asistencias", path: "/admin/asistencias", icon: ClockIcon, disponible: false },
      { label: "Reportes", path: "/admin/reportes", icon: DocumentChartBarIcon, disponible: false },
      { label: "Ciclos y periodos", path: "/admin/periodos", icon: CalendarDaysIcon, disponible: true },
    ],
  },
  {
    section: "Cuenta",
    items: [{ label: "Mi perfil", path: "/perfil", icon: UserCircleIcon, disponible: true }],
  },
];

const MENU_DOCENTE = [
  {
    section: "Principal",
    items: [{ label: "Inicio", path: "/docente", icon: HomeIcon, disponible: true }],
  },
  {
    section: "Mi trabajo",
    items: [
      { label: "Mis grupos", path: "/docente/grupos", icon: UserGroupIcon, disponible: false },
      { label: "Mis materias", path: "/docente/materias", icon: BookOpenIcon, disponible: false },
      { label: "Calificaciones", path: "/docente/calificaciones", icon: AcademicCapIcon, disponible: false },
      { label: "Asistencias", path: "/docente/asistencias", icon: ClockIcon, disponible: false },
    ],
  },
  {
    section: "Cuenta",
    items: [{ label: "Mi perfil", path: "/perfil", icon: UserCircleIcon, disponible: true }],
  },
];

const MENU_ALUMNO = [
  {
    section: "Principal",
    items: [{ label: "Inicio", path: "/alumno", icon: HomeIcon, disponible: true }],
  },
  {
    section: "Mi información",
    items: [
      { label: "Mis materias", path: "/alumno/materias", icon: BookOpenIcon, disponible: false },
      { label: "Mis calificaciones", path: "/alumno/calificaciones", icon: AcademicCapIcon, disponible: false },
      { label: "Mis asistencias", path: "/alumno/asistencias", icon: ClockIcon, disponible: false },
    ],
  },
  {
    section: "Cuenta",
    items: [{ label: "Mi perfil", path: "/perfil", icon: UserCircleIcon, disponible: true }],
  },
];

const MENU_POR_ROL = {
  admin: MENU_ADMIN,
  docente: MENU_DOCENTE,
  alumno: MENU_ALUMNO,
};

// ---------- Subcomponentes ----------

function NavSection({ label }) {
  return (
    <div className="text-[9px] uppercase tracking-[0.1em] text-white/[0.28] px-6 pt-3.5 pb-1.5">
      {label}
    </div>
  );
}

function NavItem({ label, icon, active, disponible, onClick }) {
  // En JSX un componente debe empezar con mayúscula, por eso el ícono se guarda como "Icon"
  const Icon = icon;

  // Opción que todavía no tiene página: gris, sin clic y con la etiqueta "Pronto"
  if (!disponible) {
    return (
      <li
        title="Disponible próximamente"
        className="flex items-center gap-2.5 px-6 py-2.5 text-[13.5px] border-l-2 border-transparent text-white/[0.3] cursor-default select-none"
      >
        <Icon className="w-4 h-4 flex-shrink-0" />
        <span className="flex-1">{label}</span>
        <span className="text-[9px] uppercase tracking-wider text-white/40 bg-white/[0.08] px-1.5 py-[1px] rounded-[4px]">
          Pronto
        </span>
      </li>
    );
  }

  return (
    <li
      onClick={onClick}
      className={`flex items-center gap-2.5 px-6 py-2.5 text-[13.5px] cursor-pointer border-l-2 transition-all select-none
        ${
          active
            ? "text-white bg-white/[0.11] border-accent-ccv"
            : "text-white/[0.58] border-transparent hover:text-white hover:bg-white/[0.07]"
        }`}
    >
      <Icon className="w-4 h-4 flex-shrink-0" />
      {label}
    </li>
  );
}

// ---------- Componente principal ----------
// Lo usan las páginas de los tres roles; el menú cambia según el rol del usuario.

export function Sidebar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Usuario que inició sesión (llega de /me a través del AuthProvider)
  const { user } = useAuth();

  let nombreCompleto = "";
  let iniciales = "";
  let textoRol = "";
  let menu = [];
  if (user) {
    nombreCompleto = `${user.first_name} ${user.last_name}`;
    iniciales = obtenerIniciales(user);
    textoRol = user.rol;
    if (ROLES[user.rol]) {
      textoRol = ROLES[user.rol].texto;
    }
    if (MENU_POR_ROL[user.rol]) {
      menu = MENU_POR_ROL[user.rol];
    }
  }

  return (
    <aside className="w-[230px] min-w-[230px] h-screen bg-primary-ccv flex flex-col">
      {/* logo */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-white/[0.08]">
        <div className="w-[45px] h-[45px] rounded-[9px] bg-white flex items-center justify-center flex-shrink-0">
          <img src="/logos/ccv_logo.jpg" alt="CCV Logo" className="w-10 h-10" />
        </div>
        <div>
          <div className="text-[12px] font-semibold text-white leading-tight">
            Control Escolar
          </div>
          <div className="text-[10px] text-white/40 mt-0.5">
            Colegio Central Veracruzano
          </div>
        </div>
      </div>

      {/* Secciones del menú */}
      {/* flex-1: la navegación ocupa el espacio libre y empuja el pie hasta abajo */}
      <nav className="flex-1 overflow-y-auto">
        {menu.map((grupo) => (
          <div key={grupo.section}>
            <NavSection label={grupo.section} />
            <ul>
              {grupo.items.map((item) => (
                <NavItem
                  key={item.path}
                  label={item.label}
                  icon={item.icon}
                  disponible={item.disponible}
                  active={pathname === item.path}
                  onClick={() => navigate(item.path)}
                />
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Pie: usuario que inició sesión y botón para salir */}
      <div className="px-4 py-4 border-t border-white/[0.08] flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-[11px] font-semibold text-white flex-shrink-0">
          {iniciales}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-medium text-white truncate">{nombreCompleto}</p>
          <p className="text-[10px] text-white/45">{textoRol}</p>
        </div>
        <BotonCerrarSesion variante="oscuro" />
      </div>
    </aside>
  );
}
