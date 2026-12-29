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

// Texto corto del cuadrito del grupo. Ej. "Grupo 1A" → "1A", "3°B" → "3B"
export function obtenerTextoIcono(nombre) {
  let texto = nombre;
  texto = texto.replace("Grupo", "");
  texto = texto.replaceAll("°", "");
  texto = texto.replaceAll(" ", "");
  return texto.substring(0, 2).toUpperCase();
}
