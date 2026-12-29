import { useEffect, useState } from "react";
import { fetchGrupos } from "../../services/grupos";

// Mismas clases que los inputs de ModalCrearUsuario / ModalEditarUsuario
const CLASES_INPUT =
  "h-[38px] border border-border-ccv rounded-[8px] px-3 text-[13px] text-text-ccv bg-white outline-none transition focus:border-primary-ccv placeholder:text-[#bbb]";

const CLASES_LABEL =
  "text-[11px] font-semibold text-muted-ccv uppercase tracking-wider";

// Ordena los grupos por grado y luego por letra: 1°A, 1°B, 2°A...
function ordenarGrupos(grupos) {
  const copia = [...grupos];
  copia.sort((a, b) => {
    if (a.grado !== b.grado) {
      return a.grado - b.grado;
    }
    return a.letra.localeCompare(b.letra);
  });
  return copia;
}

// Campos del perfil de alumno: matrícula y grupo.
// Se muestran dentro de los modales de Crear y Editar usuario solo cuando el rol es "alumno".
//
// Props:
// - register / errors: los de useForm del modal que lo usa
// - grupoActual: id del grupo que ya tiene el alumno (al editar), o null
export function CamposAlumno({ register, errors, grupoActual }) {
  const [grupos, setGrupos] = useState([]);
  const [cargandoGrupos, setCargandoGrupos] = useState(true);

  useEffect(() => {
    async function cargarGrupos() {
      try {
        const lista = await fetchGrupos();

        // Solo grupos activos... más el grupo actual del alumno aunque esté inactivo,
        // para que el select pueda mostrarlo
        const disponibles = lista.filter((grupo) => {
          return grupo.is_active || grupo.id === grupoActual;
        });

        setGrupos(ordenarGrupos(disponibles));
      } catch (error) {
        console.error(error);
      } finally {
        setCargandoGrupos(false);
      }
    }
    cargarGrupos();
  }, [grupoActual]);

  return (
    <div className="grid grid-cols-2 gap-3 px-3.5 py-3 bg-[#fdf8f0] rounded-[8px] border border-[#f5ddb8]">
      <p className="col-span-2 text-[11px] font-semibold text-warning-ccv uppercase tracking-wider">
        Datos del alumno
      </p>

      {/* Matrícula */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="matricula" className={CLASES_LABEL}>
          Matrícula
        </label>
        <input
          id="matricula"
          type="text"
          placeholder="Ej. 2026001"
          className={CLASES_INPUT}
          {...register("matricula", {
            required: "La matrícula es obligatoria",
            // shouldUnregister: si se cambia el rol a docente/admin, este campo desaparece
            // y su valor y su validación ya no cuentan al enviar el formulario
            shouldUnregister: true,
          })}
        />
        {errors.matricula && (
          <span className="text-[11px] text-danger-ccv">{errors.matricula.message}</span>
        )}
      </div>

      {/* Grupo */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="grupo" className={CLASES_LABEL}>
          Grupo
        </label>
        {/* El select se dibuja hasta que llegan los grupos: así, al editar,
            puede mostrar desde el inicio el grupo que ya tiene el alumno */}
        {cargandoGrupos ? (
          <div className={`${CLASES_INPUT} flex items-center text-muted-ccv`}>Cargando grupos...</div>
        ) : (
          <select
            id="grupo"
            className={`${CLASES_INPUT} cursor-pointer`}
            {...register("grupo", { shouldUnregister: true })}
          >
            <option value="">Sin grupo</option>
            {grupos.map((grupo) => {
              let texto = `${grupo.nombre} · ${grupo.turno}`;
              if (!grupo.is_active) {
                texto = texto + " (inactivo)";
              }
              return (
                <option key={grupo.id} value={grupo.id}>
                  {texto}
                </option>
              );
            })}
          </select>
        )}
      </div>
    </div>
  );
}
