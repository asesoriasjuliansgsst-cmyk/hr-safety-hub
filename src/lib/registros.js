// Lógica de registros, alertas e indicadores para los informes.
import { db } from "./db";
import { SISTEMAS, getSubmodulo } from "./modules";
import { uid, fmtFecha, fmtNum, fmtHora, fmtDuracion, fmtHorasMin, esPermisoPorHoras, diasHasta, enPeriodo, nombreTrabajador } from "./util";

export async function guardarRegistro({ id, empresaId, modulo, tipo, trabajadorId, datos, usuarioId }) {
  const trabajador = trabajadorId ? await db.trabajadores.get(trabajadorId) : null;
  const ahora = new Date().toISOString();
  const previo = id ? await db.registros.get(id) : null;
  const reg = {
    id: id || uid(),
    empresaId, modulo, tipo,
    trabajadorId: trabajadorId || null,
    fecha: datos.fecha || ahora.slice(0, 10),
    // El área se guarda en el registro para que los informes por área sean históricos
    area: (datos.area || trabajador?.area || previo?.area || "").trim(),
    datos,
    creado: previo?.creado || ahora,
    creadoPor: previo?.creadoPor || usuarioId,
    actualizado: ahora,
  };
  await db.registros.put(reg);
  return reg;
}

// Valor legible de un campo de un registro
export function valorCampo(def, reg, mapas) {
  if (def === "trabajador" || def?.clave === "trabajador") return nombreTrabajador(mapas.trabajadores.get(reg.trabajadorId));
  if (def.formato === "revision") {
    const d = reg.datos || {};
    if (!d.revisado) return "Pendiente";
    return d.revisionSinObs ? "Revisado · sin observaciones" : "Revisado · con observaciones";
  }
  if (def.auto && def.diasDe && esPermisoPorHoras(reg.datos)) return "—"; // permiso por horas: solo tiempo ausente
  const v = reg.datos?.[def.clave];
  if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return "—";
  if (Array.isArray(v)) return v.map(fmtFecha).join(", ");
  switch (def.tipo) {
    case "fecha": return fmtFecha(v);
    case "hora": return fmtHora(v);
    case "numero": return def.formato === "duracion" ? fmtDuracion(v) : def.formato === "horasMin" ? fmtHorasMin(v) : fmtNum(v);
    case "si_no": return v ? "Sí" : "No";
    case "trabajador": return nombreTrabajador(mapas.trabajadores.get(v));
    case "vehiculo": return mapas.vehiculos.get(v)?.datos?.placa || "—";
    default: return String(v);
  }
}

export function columnasDe(sub) {
  return sub.columnas.map((c) => (c === "trabajador" ? { clave: "trabajador", etiqueta: "Trabajador" } : sub.campos.find((f) => f.clave === c))).filter(Boolean);
}

// Convierte registros en filas para Excel
export function filasExcel(sub, regs, mapas) {
  return regs.map((r) => {
    const f = {};
    if (sub.porTrabajador) {
      const t = mapas.trabajadores.get(r.trabajadorId);
      f["Trabajador"] = nombreTrabajador(t);
      f["Documento"] = t?.documento || "";
    }
    f["Área"] = r.area || "";
    for (const c of sub.campos) f[c.etiqueta] = valorCampo(c, r, mapas);
    return f;
  });
}

const CERRADOS = ["Ejecutada", "Cancelada", "Cerrada", "Terminado"];

// Alertas de vencimientos (exámenes, licencias, SOAT, contratos, etc.)
export function calcularAlertas({ registros, trabajadores, puedeVer, dias = 30 }) {
  const mapaT = new Map(trabajadores.map((t) => [t.id, t]));
  const alertas = [];
  const ultimo = new Map(); // último registro por trabajador y tipo
  for (const r of registros) {
    const sub = getSubmodulo(r.modulo, r.tipo);
    if (!sub || !puedeVer(r.modulo, r.tipo)) continue;
    if (sub.porTrabajador) {
      const k = r.tipo + "|" + r.trabajadorId;
      const prev = ultimo.get(k);
      if (!prev || (r.fecha || "") > (prev.fecha || "")) ultimo.set(k, r);
    } else ultimo.set(r.id, r);
  }
  for (const r of ultimo.values()) {
    const sub = getSubmodulo(r.modulo, r.tipo);
    if (CERRADOS.includes(r.datos?.estado)) continue;
    const t = mapaT.get(r.trabajadorId);
    if (t?.estado === "Retirado") continue;
    for (const c of sub.campos.filter((x) => x.alerta)) {
      const v = r.datos?.[c.clave];
      const d = diasHasta(v);
      if (d !== null && d <= dias) {
        alertas.push({
          id: r.id + c.clave, dias: d, fecha: v, modulo: r.modulo, tipo: r.tipo,
          titulo: `${c.etiqueta}`,
          detalle: sub.porTrabajador ? nombreTrabajador(t) : (r.datos.placa || r.datos.actividad || r.datos.descripcion || r.area || sub.nombre),
          sub: sub.nombre, trabajadorId: r.trabajadorId, registroId: r.id,
        });
      }
    }
  }
  if (puedeVer("pesv")) {
    for (const t of trabajadores) {
      if (!t.esConductor || t.estado === "Retirado") continue;
      const d = diasHasta(t.licenciaVence);
      if (d !== null && d <= dias) alertas.push({ id: "lic" + t.id, dias: d, fecha: t.licenciaVence, modulo: "pesv", titulo: "Licencia de conducción vence", detalle: nombreTrabajador(t), sub: "Conductores", trabajadorId: t.id });
    }
  }
  return alertas.sort((a, b) => a.dias - b.dias);
}

export const sumar = (regs, campo) => regs.reduce((s, r) => s + (Number(r.datos?.[campo]) || 0), 0);

// Trabajadores vinculados en una fecha (para indicadores)
export function trabajadoresEnMes(trabajadores, anio, mes) {
  const finMes = `${anio}-${String(mes).padStart(2, "0")}-31`;
  const iniMes = `${anio}-${String(mes).padStart(2, "0")}-01`;
  return trabajadores.filter((t) => (!t.fechaIngreso || t.fechaIngreso <= finMes) && (!t.fechaRetiro || t.fechaRetiro >= iniMes) && !(t.estado === "Retirado" && !t.fechaRetiro)).length;
}

// Indicadores mínimos de SST (Resolución 0312 de 2019, art. 30)
export function indicadoresSST(registros, trabajadores, anio, mes) {
  const meses = mes ? [mes] : Array.from({ length: 12 }, (_, i) => i + 1);
  return meses.map((m) => {
    const n = trabajadoresEnMes(trabajadores, anio, m) || 0;
    // Accidentes de SG-SST y de Recursos Humanos (ahora son un solo módulo)
    const acc = registros.filter((r) => (r.tipo === "accidentes" || r.tipo === "accidentesTrabajo") && enPeriodo(r.fecha, anio, m));
    const at = acc.filter((r) => ["Accidente de trabajo", "Accidente grave", "Accidente mortal"].includes(r.datos?.tipoEvento));
    const mortales = acc.filter((r) => r.datos?.tipoEvento === "Accidente mortal" || r.datos?.gravedad === "Mortal");
    const el = acc.filter((r) => r.datos?.tipoEvento === "Enfermedad laboral");
    const diasAT = sumar(at, "diasIncapacidad") + sumar(at, "diasCargados");
    // Ausentismo: ausencias (SG-SST y RRHH) e incapacidades; los permisos por horas no suman días
    const aus = registros.filter((r) => ["ausentismo", "ausencias", "incapacidades"].includes(r.tipo) && enPeriodo(r.fecha, anio, m));
    const diasAus = sumar(aus, "dias");
    const programados = n * 30;
    return {
      mes: m, trabajadores: n, accidentes: at.length, mortales: mortales.length, enfermedades: el.length, diasAT, diasAusencia: diasAus,
      frecuencia: n ? (at.length / n) * 100 : 0,
      severidad: n ? (diasAT / n) * 100 : 0,
      mortalidad: at.length ? (mortales.length / at.length) * 100 : 0,
      ausentismo: programados ? (diasAus / programados) * 100 : 0,
    };
  });
}

export function mapasDe(trabajadores, vehiculos) {
  return { trabajadores: new Map(trabajadores.map((t) => [t.id, t])), vehiculos: new Map(vehiculos.map((v) => [v.id, v])) };
}

// Sistemas tal como los ve el usuario (SST y Talento Humano integrado + PESV)
export const subsVisibles = (puedeVer) =>
  SISTEMAS.filter((m) => puedeVer(m.clave)).map((m) => ({ ...m, submodulos: m.submodulos.filter((s) => puedeVer(m.clave, s.clave)) }));
