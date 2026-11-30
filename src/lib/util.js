// Utilidades generales: fechas, archivos, imágenes, exportación a Excel.

export const uid = () =>
  (crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
export const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function fmtFecha(iso) {
  if (!iso) return "—";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export const fmtNum = (n) => (n === null || n === undefined || n === "" ? "—" : Number(n).toLocaleString("es-CO", { maximumFractionDigits: 2 }));
export const fmtDinero = (n) => (n ? "$ " + Number(n).toLocaleString("es-CO") : "—");

// Días entre hoy y una fecha (negativo = vencida)
export function diasHasta(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const f = new Date(y, m - 1, d);
  const h = new Date();
  h.setHours(0, 0, 0, 0);
  return Math.round((f - h) / 86400000);
}

export function sumarMeses(iso, n) {
  const [y, m, d] = (iso || hoyISO()).split("-").map(Number);
  const f = new Date(y, m - 1 + n, Math.min(d, 28));
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
}

// Filtra por año y mes (mes = 0 significa "todos los meses")
export function enPeriodo(iso, anio, mes) {
  if (!iso) return false;
  const [y, m] = iso.split("-").map(Number);
  if (anio && y !== Number(anio)) return false;
  if (mes && m !== Number(mes)) return false;
  return true;
}

export const normalizar = (s) =>
  String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Redimensiona una imagen y la devuelve como texto (dataURL) para guardarla offline
export function leerImagen(file, max = 400, tipo = "image/png") {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const escala = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL(tipo, 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function descargar(nombre, contenido, tipo = "application/json") {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Exporta una o varias tablas a un archivo Excel (.xlsx)
// hojas: [{ nombre, filas: [{ Columna: valor }] }]
export async function exportarExcel(nombreArchivo, hojas) {
  const XLSX = await import("xlsx");
  const libro = XLSX.utils.book_new();
  for (const h of hojas) {
    const hoja = XLSX.utils.json_to_sheet(h.filas.length ? h.filas : [{ "Sin datos": "" }]);
    XLSX.utils.book_append_sheet(libro, hoja, h.nombre.slice(0, 31).replace(/[\\/?*[\]:]/g, ""));
  }
  XLSX.writeFile(libro, nombreArchivo.endsWith(".xlsx") ? nombreArchivo : nombreArchivo + ".xlsx");
}

export const nombreTrabajador = (t) => (t ? `${t.nombres || ""} ${t.apellidos || ""}`.trim() : "—");
export const iniciales = (t) =>
  ((t?.nombres || "?")[0] + ((t?.apellidos || "")[0] || "")).toUpperCase();
