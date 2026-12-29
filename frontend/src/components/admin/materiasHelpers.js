// Colores para el cuadrito de cada materia (los mismos del diseño)
export const COLORES_MATERIA = [
  "#185FA5",
  "#0F6E56",
  "#854F0B",
  "#534AB7",
  "#C0392B",
  "#1a3a6b",
  "#A32D2D",
];

// El color depende del id: así una materia siempre tiene el mismo color
export function obtenerColorMateria(id) {
  const posicion = id % COLORES_MATERIA.length;
  return COLORES_MATERIA[posicion];
}

// Iniciales de las dos primeras palabras: "Matemáticas I" → "MI", "Español" → "E"
export function obtenerInicialesMateria(nombre) {
  const palabras = nombre.trim().split(" ");
  let iniciales = "";

  for (const palabra of palabras) {
    if (palabra === "") {
      continue;
    }
    iniciales = iniciales + palabra[0];
    if (iniciales.length === 2) {
      break;
    }
  }

  return iniciales.toUpperCase();
}

// Quita acentos y pasa a minúsculas, para que buscar "matematicas" encuentre "Matemáticas".
// normalize("NFD") separa la letra de su acento (á → a + ´) y \p{Diacritic} borra los acentos
export function textoParaBuscar(texto) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
