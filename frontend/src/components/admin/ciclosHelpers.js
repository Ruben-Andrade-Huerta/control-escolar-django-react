// Funciones y constantes que comparten la pantalla de Ciclos y periodos y sus modales

// Texto y colores de cada estado (iguales al diseño)
export const ESTADOS = {
  proximo: { texto: "Próximo", clases: "bg-info-bg-ccv text-[#0C447C]", colorPunto: "#185FA5" },
  activo: { texto: "Activo", clases: "bg-success-bg-ccv text-success-ccv", colorPunto: "#1D9E75" },
  cerrado: { texto: "Cerrado", clases: "bg-[#f5f5f5] text-[#888]", colorPunto: "#bbb" },
};

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// "2026-08-01" → "1 ago 2026"
// Se separa el texto a mano en lugar de usar new Date("2026-08-01"): esa forma lo toma como
// medianoche en UTC y, en México (UTC-6), lo mostraría como el 31 de julio.
export function formatearFecha(textoFecha) {
  if (!textoFecha) {
    return "";
  }
  const partes = textoFecha.split("-");
  const anio = partes[0];
  const mes = Number(partes[1]);
  const dia = Number(partes[2]);
  return `${dia} ${MESES[mes - 1]} ${anio}`;
}

// Saca el mensaje que manda el backend, venga como venga:
// { detail: "..." }, { non_field_errors: ["..."] } o { campo: ["..."] }
export function obtenerMensajeError(error, mensajePorDefecto) {
  if (!error.response || !error.response.data) {
    return mensajePorDefecto;
  }
  const datos = error.response.data;

  if (datos.detail) {
    return datos.detail;
  }
  if (datos.non_field_errors) {
    return datos.non_field_errors[0];
  }
  // El primer campo con error
  const campos = Object.keys(datos);
  if (campos.length > 0 && Array.isArray(datos[campos[0]])) {
    return datos[campos[0]][0];
  }
  return mensajePorDefecto;
}

// Reparte los errores del backend en el formulario (react-hook-form):
// - los de un campo conocido ({ nombre: ["..."] }) van debajo de ese campo con setError
// - los generales (non_field_errors, detail) se regresan para mostrarlos arriba del formulario
export function repartirErroresDelBackend(error, setError, campos, mensajePorDefecto) {
  if (!error.response || !error.response.data) {
    return mensajePorDefecto;
  }
  const datos = error.response.data;

  let huboErrorDeCampo = false;
  for (const campo of campos) {
    if (datos[campo]) {
      setError(campo, { type: "servidor", message: datos[campo][0] });
      huboErrorDeCampo = true;
    }
  }

  if (datos.non_field_errors) {
    return datos.non_field_errors[0];
  }
  if (datos.detail) {
    return datos.detail;
  }
  if (huboErrorDeCampo) {
    return "";
  }
  return mensajePorDefecto;
}
