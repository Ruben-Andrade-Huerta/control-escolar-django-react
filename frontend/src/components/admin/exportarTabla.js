import dayjs from "dayjs";

// Funciones para exportar CUALQUIER tabla a CSV o PDF.
// No saben nada de usuarios, grupos ni materias: lo que cambia entre tablas
// (columnas, título, nombre del archivo) llega en "configuracion".
// Las configuraciones de cada tabla están en configuracionesExportar.js
//
// Forma de una configuración:
// {
//   nombreArchivo: "usuarios_ccv",                    → usuarios_ccv_2026-12-29.csv
//   tituloPDF: "Listado de Usuarios — ...",          → título de la hoja del PDF
//   columnasCSV: [{ titulo: "ID", valor: (registro) => registro.id }, ...],
//   columnasPDF: [{ titulo: "Nombre", valor: (registro) => ... }, ...],
// }
// "valor" es una función que recibe un registro (un usuario, un grupo...) y regresa el texto de esa celda.

// ---------- Funciones de apoyo ----------

// Prepara un valor para que no rompa el CSV
function limpiarValorCSV(valor) {
  let texto = String(valor);

  // Si un valor empieza con = + - @, Excel lo trata como fórmula y podría ejecutarla.
  // Se le agrega un apóstrofo al inicio para que Excel lo muestre como texto normal.
  const primerCaracter = texto.charAt(0);
  if (primerCaracter === "=" || primerCaracter === "+" || primerCaracter === "-" || primerCaracter === "@") {
    texto = "'" + texto;
  }

  // En CSV, una comilla dentro de un valor se escribe doble ("")
  texto = texto.replaceAll('"', '""');

  // Cada valor va entre comillas para que las comas dentro del texto no separen columnas
  return `"${texto}"`;
}

// Cambia los caracteres especiales de HTML para que un nombre como "<b>Juan</b>"
// se muestre como texto y no se interprete como código
function escaparHTML(valor) {
  let texto = String(valor);
  texto = texto.replaceAll("&", "&amp;");
  texto = texto.replaceAll("<", "&lt;");
  texto = texto.replaceAll(">", "&gt;");
  texto = texto.replaceAll('"', "&quot;");
  texto = texto.replaceAll("'", "&#39;");
  return texto;
}

// ---------- Exportar CSV ----------

export function exportarCSV(registros, configuracion) {
  const columnas = configuracion.columnasCSV;

  // Primera línea: los títulos de las columnas
  const encabezados = columnas.map((columna) => columna.titulo);

  // Una fila por registro: se llama a valor() de cada columna
  const filas = registros.map((registro) => {
    return columnas.map((columna) => columna.valor(registro));
  });

  // Se juntan encabezados y filas, y cada fila se convierte en una línea de texto separada por comas
  const todasLasFilas = [encabezados, ...filas];
  const lineas = todasLasFilas.map((fila) => {
    const valoresLimpios = fila.map((valor) => limpiarValorCSV(valor));
    return valoresLimpios.join(",");
  });
  const contenidoCSV = lineas.join("\n");

  // BOM: un carácter invisible al inicio que le avisa a Excel que el archivo es UTF-8;
  // sin él, los acentos salen mal. 0xFEFF es su código.
  const BOM = String.fromCharCode(0xfeff);
  const archivo = new Blob([BOM + contenidoCSV], { type: "text/csv;charset=utf-8;" });

  // Para descargar: se crea un enlace temporal, se le da clic y se elimina
  const urlArchivo = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");
  enlace.href = urlArchivo;
  enlace.download = `${configuracion.nombreArchivo}_${dayjs().format("YYYY-MM-DD")}.csv`;
  enlace.click();
  URL.revokeObjectURL(urlArchivo);
}

// ---------- Exportar PDF ----------
// Abre una ventana con la lista en HTML y llama a imprimir.
// En el cuadro de impresión se elige "Guardar como PDF".

export function exportarPDF(registros, configuracion) {
  const columnas = configuracion.columnasPDF;

  const fechaHoy = new Date().toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  // Encabezados de la tabla: <th>Nombre</th><th>Correo</th>...
  let encabezadosHTML = "";
  columnas.forEach((columna) => {
    encabezadosHTML += `<th>${escaparHTML(columna.titulo)}</th>`;
  });

  // Una fila <tr> por registro, con una celda <td> por columna
  let filasHTML = "";
  registros.forEach((registro) => {
    let celdasHTML = "";
    columnas.forEach((columna) => {
      celdasHTML += `<td>${escaparHTML(columna.valor(registro))}</td>`;
    });
    filasHTML += `<tr>${celdasHTML}</tr>`;
  });

  let textoRegistros = `${registros.length} registros`;
  if (registros.length === 1) {
    textoRegistros = "1 registro";
  }

  const paginaHTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escaparHTML(configuracion.tituloPDF)}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 2rem; color: #1a1a2e; }
    h1 { font-size: 18px; margin-bottom: 4px; color: #1a3a6b; }
    .sub { font-size: 12px; color: #888; margin-bottom: 1.5rem; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #1a3a6b; color: #fff; padding: 8px 10px; text-align: left; font-weight: 500; }
    td { padding: 8px 10px; border-bottom: 0.5px solid #e0e4ed; }
    tr:nth-child(even) td { background: #f7f9fc; }
    .footer { margin-top: 1.5rem; font-size: 11px; color: #aaa; }
    /* Para que el fondo azul del encabezado también salga al imprimir */
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  </style>
</head>
<body>
  <h1>${escaparHTML(configuracion.tituloPDF)}</h1>
  <div class="sub">Generado el ${fechaHoy} · ${textoRegistros}</div>
  <table>
    <thead>
      <tr>${encabezadosHTML}</tr>
    </thead>
    <tbody>${filasHTML}</tbody>
  </table>
  <div class="footer">© Colegio Central Veracruzano · Sistema de Control Escolar</div>
</body>
</html>`;

  const ventana = window.open("", "_blank");

  // Si el navegador bloquea ventanas emergentes, window.open regresa null
  if (!ventana) {
    alert("El navegador bloqueó la ventana. Permite ventanas emergentes para exportar a PDF.");
    return;
  }

  ventana.document.write(paginaHTML);
  ventana.document.close();
  ventana.focus();
  ventana.print();
}
