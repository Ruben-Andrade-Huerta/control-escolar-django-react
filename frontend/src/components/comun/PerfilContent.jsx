import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { useAuth } from "../../auth/authProvider";
import { fetchResumenDocente, fetchResumenAlumno } from "../../services/dashboard";
import { ROLES, obtenerIniciales } from "../admin/usuariosHelpers";
import { TURNOS } from "../admin/gruposHelpers";
import { NumeroBienvenida } from "./TarjetasDashboard";
import { FormCambiarPassword } from "./FormCambiarPassword";

// Una fila "etiqueta: valor" de las tarjetas de información
function FilaInfo({ etiqueta, valor, monoespaciado }) {
  let clasesValor = "text-[13px] text-text-ccv text-right";
  if (monoespaciado) {
    clasesValor = clasesValor + " font-mono";
  }

  // Un dato vacío se muestra como "—" para que se note que falta
  let textoValor = valor;
  if (valor === null || valor === undefined || valor === "") {
    textoValor = "—";
  }

  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-[#f3f4f8] last:border-b-0">
      <span className="text-[12px] text-muted-ccv">{etiqueta}</span>
      <span className={clasesValor}>{textoValor}</span>
    </div>
  );
}

// Página "Mi perfil": la misma para los tres roles; lo que cambia según el rol son los datos y los números.
// Los datos personales los gestiona el admin (aquí solo se ven); la contraseña sí la cambia cada quien.
export function PerfilContent() {
  const { user } = useAuth();

  // Resumen del docente o del alumno (para los números de arriba). El admin no tiene resumen
  const [resumen, setResumen] = useState(null);
  const [passwordCambiada, setPasswordCambiada] = useState(false);

  useEffect(() => {
    async function cargarResumen() {
      try {
        if (user.rol === "docente") {
          const datos = await fetchResumenDocente();
          setResumen(datos);
        }
        if (user.rol === "alumno") {
          const datos = await fetchResumenAlumno();
          setResumen(datos);
        }
      } catch (error) {
        // Sin el resumen, la página se sigue viendo; solo faltan los números
        console.error(error);
      }
    }
    cargarResumen();
  }, [user.rol]);

  const nombreCompleto = `${user.first_name} ${user.last_name}`;

  let textoRol = user.rol;
  if (ROLES[user.rol]) {
    textoRol = ROLES[user.rol].texto;
  }

  let textoEstado = "Inactivo";
  if (user.is_active) {
    textoEstado = "Activo";
  }

  // ----- Datos según el rol -----
  // Debajo del nombre: "Matrícula: X · Grupo 5°B" (alumno), "No. de empleado: X" (docente) o el correo (admin)
  let lineaDatos = user.email;
  const filasRol = [];

  if (user.rol === "alumno") {
    const perfil = user.perfil_alumno;
    let matricula = null;
    if (perfil) {
      matricula = perfil.matricula;
    }

    let grupo = null;
    let turno = null;
    let nivel = null;
    if (resumen && resumen.grupo) {
      grupo = resumen.grupo.nombre;
      turno = resumen.grupo.turno;
      if (TURNOS[turno]) {
        turno = TURNOS[turno].texto;
      }
      nivel = resumen.grupo.nivel;
    }

    const partes = [];
    if (matricula) {
      partes.push(`Matrícula: ${matricula}`);
    }
    if (grupo) {
      partes.push(`Grupo ${grupo}`);
    }
    if (partes.length > 0) {
      lineaDatos = partes.join(" · ");
    }

    filasRol.push({ etiqueta: "Matrícula", valor: matricula, monoespaciado: true });
    filasRol.push({ etiqueta: "Grupo", valor: grupo });
    filasRol.push({ etiqueta: "Turno", valor: turno });
    filasRol.push({ etiqueta: "Nivel", valor: nivel });
  }

  if (user.rol === "docente") {
    const perfil = user.perfil_docente;
    let numeroEmpleado = null;
    let cedula = null;
    if (perfil) {
      numeroEmpleado = perfil.numero_empleado;
      cedula = perfil.cedula;
    }

    if (numeroEmpleado) {
      lineaDatos = `No. de empleado: ${numeroEmpleado} · ${user.email}`;
    }

    filasRol.push({ etiqueta: "No. de empleado", valor: numeroEmpleado, monoespaciado: true });
    filasRol.push({ etiqueta: "Cédula profesional", valor: cedula, monoespaciado: true });
  }

  // Números de la barra azul (solo docente y alumno)
  let numeros = [];
  if (resumen && user.rol === "docente") {
    numeros = [
      { numero: resumen.total_grupos, texto: "Grupos" },
      { numero: resumen.total_materias, texto: "Materias" },
      { numero: resumen.total_alumnos, texto: "Alumnos" },
    ];
  }
  if (resumen && user.rol === "alumno") {
    let grupo = "—";
    if (resumen.grupo) {
      grupo = resumen.grupo.nombre;
    }
    numeros = [
      { numero: grupo, texto: "Grupo" },
      { numero: resumen.materias.length, texto: "Materias" },
    ];
  }

  // Aviso sobre quién puede cambiar los datos personales
  let notaDatos = "Tus datos los gestiona el administrador del sistema. Si hay un error, contáctalo.";
  if (user.rol === "admin") {
    notaDatos = "Puedes corregir tus datos desde Usuarios.";
  }

  return (
    <div className="flex-1 overflow-y-auto bg-bg-ccv px-8 py-7 flex flex-col gap-5">
      {/* Barra con el avatar, el nombre y los números */}
      <div className="bg-primary-ccv rounded-[14px] px-8 py-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-white/15 border-2 border-white/25 flex items-center justify-center text-[22px] font-semibold text-white flex-shrink-0">
            {obtenerIniciales(user)}
          </div>
          <div>
            <h2 className="text-[19px] font-semibold text-white">{nombreCompleto}</h2>
            <p className="text-[13px] text-white/55 mt-0.5">{lineaDatos}</p>
            <span className="inline-flex items-center gap-1.5 mt-2 text-[11px] font-medium text-white bg-white/15 px-2.5 py-[3px] rounded-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7FD8B6]"></span>
              {textoRol} · {textoEstado}
            </span>
          </div>
        </div>
        {numeros.length > 0 && (
          <div className="flex gap-3">
            {numeros.map((dato) => (
              <NumeroBienvenida key={dato.texto} numero={dato.numero} texto={dato.texto} />
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 items-start">
        {/* Información (solo lectura) */}
        <div className="bg-white rounded-[12px] border border-border-ccv p-6">
          <h3 className="text-[14px] font-semibold text-text-ccv mb-3">Mi información</h3>
          <div>
            <FilaInfo etiqueta="Nombre completo" valor={nombreCompleto} />
            <FilaInfo etiqueta="Correo electrónico" valor={user.email} />
            <FilaInfo etiqueta="Rol" valor={textoRol} />
            {filasRol.map((fila) => (
              <FilaInfo key={fila.etiqueta} etiqueta={fila.etiqueta} valor={fila.valor} monoespaciado={fila.monoespaciado} />
            ))}
            <FilaInfo etiqueta="Registrado el" valor={dayjs(user.date_joined).format("DD/MM/YYYY")} />
          </div>
          <p className="mt-4 px-3 py-2.5 bg-[#f8f9fc] rounded-[8px] border border-border-ccv text-[12px] text-muted-ccv">
            {notaDatos}
          </p>
        </div>

        {/* Cambiar mi contraseña */}
        <div className="bg-white rounded-[12px] border border-border-ccv p-6">
          <h3 className="text-[14px] font-semibold text-text-ccv">Cambiar mi contraseña</h3>
          <p className="text-[12px] text-muted-ccv mt-1 mb-4">
            Si olvidas tu contraseña, el administrador puede darte una temporal.
          </p>

          {passwordCambiada && (
            <div className="mb-4 px-4 py-3 bg-success-bg-ccv border border-[#9FE1CB] rounded-[8px] text-[12px] text-success-ccv font-medium">
              Tu contraseña se actualizó correctamente.
            </div>
          )}

          <FormCambiarPassword
            etiquetaActual="Contraseña actual"
            textoBoton="Cambiar contraseña"
            onPasswordCambiada={() => setPasswordCambiada(true)}
          />
        </div>
      </div>
    </div>
  );
}
