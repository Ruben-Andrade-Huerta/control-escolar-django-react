import dayjs from "dayjs";
import { ROLES } from "./usuariosHelpers";

// ---------- Funciones de apoyo ----------

function obtenerTextoRol(usuario) {
  if (ROLES[usuario.rol]) {
    return ROLES[usuario.rol].texto;
  }
  return usuario.rol;
}

function obtenerTextoEstado(usuario) {
  if (usuario.is_active) {
    return "Activo";
  }
  return "Inactivo";
}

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

export function exportarUsuariosCSV(usuarios) {
  const encabezados = ["ID", "Nombre", "Apellido", "Correo electrónico", "Rol", "Estado", "Fecha de registro"];

  const filas = usuarios.map((usuario) => {
    return [
      usuario.id,
      usuario.first_name,
      usuario.last_name,
      usuario.email,
      obtenerTextoRol(usuario),
      obtenerTextoEstado(usuario),
      dayjs(usuario.date_joined).format("DD/MM/YYYY"),
    ];
  });

  // Se juntan encabezados y filas, y cada fila se convierte en una línea de texto separada por comas
  const todasLasFilas = [encabezados, ...filas];
  const lineas = todasLasFilas.map((fila) => {
    const valoresLimpios = fila.map((valor) => limpiarValorCSV(valor));
    return valoresLimpios.join(",");
  });
  const contenidoCSV = lineas.join("\n");

  // "\uFEFF" (BOM) le avisa a Excel que el archivo es UTF-8; sin él, los acentos salen mal
  const archivo = new Blob(["\uFEFF" + contenidoCSV], { type: "text/csv;charset=utf-8;" });

  // Para descargar: se crea un enlace temporal, se le da clic y se elimina
  const urlArchivo = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");
  enlace.href = urlArchivo;
  enlace.download = `usuarios_ccv_${dayjs().format("YYYY-MM-DD")}.csv`;
  enlace.click();
  URL.revokeObjectURL(urlArchivo);
}

// ---------- Exportar PDF ----------
// Abre una ventana con la lista en HTML y llama a imprimir.
// En el cuadro de impresión se elige "Guardar como PDF".

export function exportarUsuariosPDF(usuarios) {
  const fechaHoy = new Date().toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  let filasHTML = "";
  usuarios.forEach((usuario) => {
    const nombreCompleto = `${usuario.first_name} ${usuario.last_name}`;
    filasHTML += `
      <tr>
        <td>${escaparHTML(nombreCompleto)}</td>
        <td>${escaparHTML(usuario.email)}</td>
        <td>${escaparHTML(obtenerTextoRol(usuario))}</td>
        <td>${obtenerTextoEstado(usuario)}</td>
        <td>${dayjs(usuario.date_joined).format("DD/MM/YYYY")}</td>
      </tr>`;
  });

  let textoRegistros = `${usuarios.length} registros`;
  if (usuarios.length === 1) {
    textoRegistros = "1 registro";
  }

  const paginaHTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Usuarios CCV</title>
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
  <h1>Listado de Usuarios — Control Escolar CCV</h1>
  <div class="sub">Generado el ${fechaHoy} · ${textoRegistros}</div>
  <table>
    <thead>
      <tr><th>Nombre completo</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Fecha de registro</th></tr>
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
