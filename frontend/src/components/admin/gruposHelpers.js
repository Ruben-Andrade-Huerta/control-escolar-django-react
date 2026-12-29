// Funciones y constantes que comparten la tabla de grupos y sus modales

// Texto y colores de la etiqueta de cada turno (iguales al mockup)
export const TURNOS = {
  matutino: { texto: "Matutino", clases: "bg-[#FAEEDA] text-[#854F0B]" },
  vespertino: { texto: "Vespertino", clases: "bg-[#EEEDFE] text-[#534AB7]" },
};

export const GRADOS = [1, 2, 3, 4, 5, 6];


// Igual que el método nivel() del modelo Grupo en Django
export function obtenerNivel(grado) {
  if (grado >= 1 && grado <= 3) {
    return "Secundaria";
  }
  if (grado >= 4 && grado <= 6) {
    return "Preparatoria";
  }
  return "Desconocido";
}

// Letras de grupo que usa el CCV
export const LETRAS = ["A", "B", "C"];

// Texto corto del cuadrito del grupo. Ej. "5°A" → "5A"
export function obtenerTextoIcono(nombre) {
  return nombre.replaceAll("°", "");
}

// El select de grupo regresa texto: "" (sin grupo) o "9". El backend espera null o el número.
export function convertirGrupo(valor) {
  if (valor === "" || valor === undefined || valor === null) {
    return null;
  }
  return Number(valor);
}
