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


// ---------- Horas y duraciones ----------
export function fmtHora(hhmm) {
  if (!hhmm) return "—";
  const [h, m] = String(hhmm).split(":").map(Number);
  if (Number.isNaN(h)) return hhmm;
  const ampm = h >= 12 ? "p.m." : "a.m.";
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")} ${ampm}`;
}
export function minutosEntre(salida, entrada) {
  if (!salida || !entrada) return 0;
  const a = salida.split(":").map(Number), b = entrada.split(":").map(Number);
  const m = b[0] * 60 + b[1] - (a[0] * 60 + a[1]);
  return m > 0 ? m : 0;
}
// Horas en decimal (ej. 2.72) → "2 horas con 43 minutos"
export function fmtHorasMin(horas) {
  if (horas === "" || horas == null || !Number.isFinite(Number(horas))) return "";
  const t = Math.round(Number(horas) * 60);
  const h = Math.floor(t / 60), m = t % 60;
  const txtH = `${h} ${h === 1 ? "hora" : "horas"}`, txtM = `${m} ${m === 1 ? "minuto" : "minutos"}`;
  if (!h) return txtM;
  return m ? `${txtH} con ${txtM}` : txtH;
}
export function fmtDuracion(min) {
  const n = Math.round(Number(min) || 0);
  if (!n) return "0m";
  const h = Math.floor(n / 60), m = n % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

// ---------- Días ----------
const aFecha = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const aISO = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
export const DIAS_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const nombreDia = (iso) => (iso ? DIAS_SEMANA[aFecha(iso).getDay()] : "");
export function diasEntre(inicio, fin) {
  if (!inicio) return 0;
  const d = Math.round((aFecha(fin || inicio) - aFecha(inicio)) / 86400000) + 1;
  return d > 0 ? d : 0;
}
export function sumarDias(iso, n) {
  if (!iso) return "";
  const f = aFecha(iso); f.setDate(f.getDate() + (Number(n) || 0));
  return aISO(f);
}
export function fechasEntre(inicio, fin) {
  const r = [];
  if (!inicio) return r;
  const f = aFecha(inicio), h = aFecha(fin && fin >= inicio ? fin : inicio);
  for (let i = 0; f <= h && i < 400; i++) { r.push(aISO(f)); f.setDate(f.getDate() + 1); }
  return r;
}

// ---------- Festivos de Colombia (Ley 51 de 1983 "Ley Emiliani") ----------
function pascua(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mes - 1, dia);
}
const cache = {};
export function festivosColombia(y) {
  if (cache[y]) return cache[y];
  const r = {};
  const fijo = (m, d, n) => { r[aISO(new Date(y, m - 1, d))] = n; };
  const lunes = (f, n) => { const x = new Date(f); const dw = x.getDay(); if (dw !== 1) x.setDate(x.getDate() + ((8 - dw) % 7)); r[aISO(x)] = n; };
  const desdePascua = (dias) => { const p = pascua(y); p.setDate(p.getDate() + dias); return p; };
  fijo(1, 1, "Año Nuevo"); fijo(5, 1, "Día del Trabajo"); fijo(7, 20, "Independencia"); fijo(8, 7, "Batalla de Boyacá");
  fijo(12, 8, "Inmaculada Concepción"); fijo(12, 25, "Navidad");
  lunes(new Date(y, 0, 6), "Reyes Magos"); lunes(new Date(y, 2, 19), "San José"); lunes(new Date(y, 5, 29), "San Pedro y San Pablo");
  lunes(new Date(y, 7, 15), "Asunción de la Virgen"); lunes(new Date(y, 9, 12), "Día de la Raza"); lunes(new Date(y, 10, 1), "Todos los Santos");
  lunes(new Date(y, 10, 11), "Independencia de Cartagena");
  r[aISO(desdePascua(-3))] = "Jueves Santo"; r[aISO(desdePascua(-2))] = "Viernes Santo";
  lunes(desdePascua(39), "Ascensión del Señor"); lunes(desdePascua(60), "Corpus Christi"); lunes(desdePascua(68), "Sagrado Corazón");
  cache[y] = r;
  return r;
}
export const esFestivo = (iso) => (iso ? festivosColombia(Number(iso.slice(0, 4)))[iso] || null : null);

// Días hábiles entre dos fechas (lunes a sábado, sin domingos ni festivos)
// Día hábil: no es domingo ni festivo. Opcional: sin sábados y con días de descanso propios.
export function esDiaHabil(iso, { sinSabado = false, descansos = [] } = {}) {
  const d = aFecha(iso).getDay();
  return d !== 0 && !(sinSabado && d === 6) && !esFestivo(iso) && !descansos.includes(iso);
}
export function diasHabilesEntre(inicio, fin, opciones) {
  return fechasEntre(inicio, fin).filter((f) => esDiaHabil(f, opciones)).length;
}

// Vacaciones: desde la fecha de inicio cuenta N días hábiles y devuelve
// los días disfrutados, la fecha de finalización y la fecha de regreso.
export function calcularVacaciones(inicio, dias, opciones) {
  const n = Math.floor(Number(dias) || 0);
  if (!inicio || n <= 0 || n > 120) return null;
  const f = aFecha(inicio), habiles = [];
  for (let i = 0; habiles.length < n && i < 400; i++) { const iso = aISO(f); if (esDiaHabil(iso, opciones)) habiles.push(iso); f.setDate(f.getDate() + 1); }
  let regreso = new Date(aFecha(habiles[habiles.length - 1])); regreso.setDate(regreso.getDate() + 1);
  for (let i = 0; !esDiaHabil(aISO(regreso), opciones) && i < 30; i++) regreso.setDate(regreso.getDate() + 1);
  return { habiles, fin: habiles[habiles.length - 1], regreso: aISO(regreso) };
}

// Edad en años cumplidos
export function edad(iso, hoy = new Date()) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  let e = hoy.getFullYear() - y;
  if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) e--;
  return e >= 0 && e < 120 ? e : null;
}

// Días que faltan para el próximo cumpleaños (0 = hoy)
export function diasParaCumple(iso, hoy = new Date()) {
  if (!iso) return null;
  const [, m, d] = iso.split("-").map(Number);
  const h = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  let c = new Date(h.getFullYear(), m - 1, d);
  if (c < h) c = new Date(h.getFullYear() + 1, m - 1, d);
  return Math.round((c - h) / 86400000);
}

// Permiso por horas: un solo día y con hora de salida o de entrada.
// En ese caso no se cuentan días, solo el tiempo ausente.
export const esPermisoPorHoras = (d) => !!d?.fecha && (!d.fechaFin || d.fechaFin === d.fecha) && !!(d.horaInicio || d.horaFin);

// ---------- Horas de ausencia según la jornada del trabajador ----------
// Jornada por defecto si el trabajador no la tiene en su hoja de vida
export const JORNADA_DEFECTO = { jornadaEntrada: "08:00", jornadaSalida: "17:00", almuerzoInicio: "12:00", almuerzoFin: "13:00" };
const aMin = (h) => { if (!h) return null; const [a, b] = h.split(":").map(Number); return a * 60 + (b || 0); };
const solape = (a1, a2, b1, b2) => Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));

// Calcula las horas que el trabajador estuvo ausente dentro de su jornada:
// - Sin horas de ausencia: cuenta la jornada completa de cada día.
// - Primer día: desde la hora en que se ausentó. Último día: hasta la hora en que regresó.
// - Se descuenta el almuerzo y no se cuentan domingos ni festivos.
export function horasAusencia(d) {
  if (!d?.fecha) return null;
  const ent = aMin(d.jornadaEntrada || JORNADA_DEFECTO.jornadaEntrada);
  const sal = aMin(d.jornadaSalida || JORNADA_DEFECTO.jornadaSalida);
  if (ent === null || sal === null || sal <= ent) return null;
  const aIni = aMin(d.almuerzoInicio), aFin = aMin(d.almuerzoFin);
  const fin = d.fechaFin && d.fechaFin >= d.fecha ? d.fechaFin : d.fecha;
  const todas = fechasEntre(d.fecha, fin);
  let laborables = todas.filter((f) => aFecha(f).getDay() !== 0 && !esFestivo(f));
  if (!laborables.length && todas.length === 1) laborables = todas; // ausencia en un día no laboral
  let total = 0;
  for (const f of laborables) {
    let ini = ent, ter = sal;
    if (f === d.fecha && d.horaInicio) ini = Math.max(ent, aMin(d.horaInicio));
    if (f === fin && d.horaFin) ter = Math.min(sal, aMin(d.horaFin));
    if (ter <= ini) continue;
    let m = ter - ini;
    if (aIni !== null && aFin !== null && aFin > aIni) m -= solape(ini, ter, aIni, aFin);
    total += Math.max(0, m);
  }
  return Math.round((total / 60) * 100) / 100;
}
