// =====================================================================
//  ANÁLISIS AUTOMÁTICO PARA EL INFORME GENERAL
//  Calcula los datos del periodo y redacta una lectura y recomendaciones
//  a partir de reglas. El texto es una guía: debe validarlo el responsable.
// =====================================================================
import { sumar, trabajadoresEnMes } from "./registros";
import { MESES, enPeriodo, fmtNum, nombreTrabajador, esPermisoPorHoras, fmtHorasMin } from "./util";

const DIAS_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const pct = (a, b) => (b ? (a / b) * 100 : 0);
const f1 = (n) => fmtNum(Math.round(n * 10) / 10);
const plural = (n, s, p) => `${fmtNum(n)} ${n === 1 ? s : p}`;
export const textoPeriodo = (anio, mes) => (mes ? `${MESES[mes - 1].toLowerCase()} de ${anio}` : `el año ${anio}`);

// Meses que entran en el periodo (en el año en curso, solo hasta el mes actual)
function mesesDe(anio, mes) {
  if (mes) return [mes];
  const hoy = new Date();
  const hasta = anio === hoy.getFullYear() ? hoy.getMonth() + 1 : anio > hoy.getFullYear() ? 0 : 12;
  return Array.from({ length: hasta }, (_, i) => i + 1);
}
const anterior = (anio, mes) => (mes ? (mes === 1 ? { anio: anio - 1, mes: 12 } : { anio, mes: mes - 1 }) : { anio: anio - 1, mes: 0 });

const tipoDe = (r) => r.datos?.tipoAusencia || r.datos?.causa || "Sin tipo";
const esAusencia = (r) => r.tipo === "ausencias" || r.tipo === "ausentismo";
const esAccidente = (r) => (r.tipo === "accidentes" || r.tipo === "accidentesTrabajo") && !["Incidente", "Enfermedad laboral"].includes(r.datos?.tipoEvento);

function agrupar(regs, clave, valor) {
  const m = new Map();
  for (const r of regs) { const k = clave(r) || "Sin dato"; const x = m.get(k) || { nombre: k, eventos: 0, dias: 0, horas: 0 }; x.eventos++; x.dias += valor(r).dias; x.horas += valor(r).horas; m.set(k, x); }
  return [...m.values()].sort((a, b) => b.dias - a.dias || b.eventos - a.eventos);
}
const val = (r) => ({ dias: Number(r.datos?.dias) || 0, horas: Number(r.datos?.horas) || 0 });

// Datos de un periodo
export function calcularPeriodo({ registros, trabajadores, anio, mes, trabajadorId, area }) {
  const filtro = (r) => enPeriodo(r.fecha, anio, mes) && (!trabajadorId || r.trabajadorId === trabajadorId) && (!area || r.area === area);
  const regs = registros.filter(filtro);
  // Los permisos por horas no suman días (solo horas), aunque se hayan guardado con 1 día
  const aus = regs.filter(esAusencia).map((r) => (esPermisoPorHoras(r.datos) && r.datos.dias ? { ...r, datos: { ...r.datos, dias: 0 } } : r));
  const pobl = trabajadorId ? trabajadores.filter((t) => t.id === trabajadorId) : area ? trabajadores.filter((t) => t.area === area) : trabajadores;
  const meses = mesesDe(anio, mes);
  const trabMes = meses.map((m) => (trabajadorId ? 1 : trabajadoresEnMes(pobl, anio, m)));
  const diasProgramados = trabMes.reduce((s, n) => s + n * 30, 0);
  const promTrab = trabMes.length ? trabMes.reduce((a, b) => a + b, 0) / trabMes.length : 0;
  const dias = sumar(aus, "dias"), horas = sumar(aus, "horas");
  const mapaT = new Map(trabajadores.map((t) => [t.id, t]));
  const porTrab = agrupar(aus, (r) => r.trabajadorId, val).map((x) => ({ ...x, t: mapaT.get(x.nombre), nombre: nombreTrabajador(mapaT.get(x.nombre)) }));
  const porDia = Array(7).fill(0);
  for (const r of aus) { if (!r.fecha) continue; const [y, m, d] = r.fecha.split("-").map(Number); porDia[new Date(y, m - 1, d).getDay()]++; }
  // Trabajadores activos en el periodo que no tuvieron ninguna ausencia
  const conAus = new Set(aus.map((r) => r.trabajadorId));
  const activos = pobl.filter((t) => meses.some((m) => trabajadoresEnMes([t], anio, m) > 0));
  const sinAusentismo = activos.filter((t) => !conAus.has(t.id)).sort((a, b) => nombreTrabajador(a).localeCompare(nombreTrabajador(b)));
  return {
    regs, aus, meses, activos, sinAusentismo, promTrab, diasProgramados, dias, horas, eventos: aus.length,
    indice: pct(dias, diasProgramados),
    porTipo: agrupar(aus, tipoDe, val),
    porArea: agrupar(aus, (r) => r.area, val),
    porTrab, porDia,
    porMes: Array.from({ length: 12 }, (_, i) => { const a = aus.filter((r) => enPeriodo(r.fecha, anio, i + 1)); return { mes: MESES[i].slice(0, 3), Días: sumar(a, "dias"), Horas: sumar(a, "horas"), Eventos: a.length }; }),
    incapacidades: regs.filter((r) => r.tipo === "incapacidades"),
    diasIncapacidad: sumar(regs.filter((r) => r.tipo === "incapacidades"), "dias"),
    accidentes: regs.filter(esAccidente),
    diasAccidente: sumar(regs.filter(esAccidente), "diasIncapacidad"),
    horasExtras: sumar(regs.filter((r) => r.tipo === "horasExtras"), "cantidad"),
    horasExtrasPorTrab: agrupar(regs.filter((r) => r.tipo === "horasExtras"), (r) => r.trabajadorId, (r) => ({ dias: 0, horas: Number(r.datos?.cantidad) || 0 })).map((x) => ({ ...x, nombre: nombreTrabajador(mapaT.get(x.nombre)) })),
    horasFormacion: sumar(regs.filter((r) => ["formacion", "induccion", "capacitaciones"].includes(r.tipo)), "horas"),
    sinRevisar: aus.filter((r) => r.tipo === "ausencias" && !r.datos?.revisado).length,
    conObservaciones: aus.filter((r) => r.datos?.revisado && !r.datos?.revisionSinObs).length,
    sinSoporte: aus.filter((r) => r.tipo === "ausencias" && !r.datos?.soporte).length,
    disciplinarios: regs.filter((r) => r.tipo === "disciplinarios").length,
  };
}

// Grupos de tipos para las recomendaciones
const GRUPOS = [
  { tipos: ["Incapacidad Médica", "Retiro por Enfermedad Común", "Cita Médica", "Enfermedad general", "Enfermedad laboral"], clave: "salud" },
  { tipos: ["Accidente de Trabajo"], clave: "accidente" },
  { tipos: ["Llegada Tarde", "No Trabajo", "Suspensión", "Falta injustificada"], clave: "disciplina" },
  { tipos: ["Permiso Personal", "Grave Calamidad Doméstica", "No Trabajo con Justificación", "Licencia Remunerada", "Calamidad doméstica", "Otra"], clave: "bienestar" },
  { tipos: ["Cita Médica Hijos", "Permiso Escolar"], clave: "familia" },
  { tipos: ["Cita Terapias", "Terapias"], clave: "terapias" },
  { tipos: ["Licencia de Maternidad", "Licencia de Paternidad", "Hora de Lactancia", "Licencia de maternidad/paternidad"], clave: "maternidad" },
  { tipos: ["Licencia por Luto"], clave: "luto" },
];
const grupoDe = (tipo) => GRUPOS.find((g) => g.tipos.some((t) => t.toLowerCase() === String(tipo).toLowerCase()))?.clave;

const RECOMENDACION_GRUPO = {
  salud: "Fortalecer el programa de promoción y prevención en salud: coordinar con la EPS campañas de salud, revisar los resultados de los exámenes médicos periódicos y hacer seguimiento a los diagnósticos que más se repiten.",
  accidente: "Investigar cada accidente de trabajo dentro de los 15 días siguientes (Resolución 1401 de 2007), reforzar las inspecciones de seguridad, el uso de EPP y la capacitación en los riesgos de las tareas involucradas.",
  disciplina: "Reforzar el reglamento interno de trabajo: socializar horarios y deberes, hacer seguimiento con los jefes inmediatos, conversar con los trabajadores reincidentes para conocer las causas (transporte, situación familiar) y, si se requiere, aplicar el debido proceso disciplinario.",
  bienestar: "Revisar el programa de bienestar laboral y el riesgo psicosocial: los permisos personales y por calamidad pueden reflejar situaciones familiares o económicas; considerar apoyo psicosocial y flexibilidad horaria cuando sea viable.",
  familia: "Evaluar horarios flexibles o compensatorios para citas de los hijos y permisos escolares, y fomentar que se programen en horas de menor impacto para la operación.",
  terapias: "Hacer seguimiento a los casos en terapia: verificar recomendaciones médicas, ajustes del puesto o reubicaciones, y coordinar horarios de terapia que afecten menos la jornada.",
  maternidad: "Planear los reemplazos durante las licencias y garantizar la hora de lactancia y un espacio adecuado para la extracción de leche (Ley 1823 de 2017).",
  luto: "Brindar acompañamiento psicosocial a los trabajadores en duelo y verificar que la licencia se otorgue conforme a la Ley 1280 de 2009.",
};

// Lectura y recomendaciones del periodo
export function redactar({ actual: A, previo: P, anio, mes, trabajador, area, empresaPromedio }) {
  const lectura = [], recomendaciones = [], alertas = [];
  const periodo = textoPeriodo(anio, mes);
  const prev = anterior(anio, mes);
  const quien = trabajador ? `${nombreTrabajador(trabajador)}${trabajador.cargo ? ` (${trabajador.cargo}${trabajador.area ? `, ${trabajador.area}` : ""})` : ""}` : area ? `el área de ${area}` : "la empresa";

  if (A.eventos === 0) {
    lectura.push(`En ${periodo} no se registraron ausencias para ${quien}.`);
    if (!trabajador) recomendaciones.push("Verificar que todas las ausencias, permisos y llegadas tarde se estén registrando en el sistema; un periodo sin registros puede indicar subregistro.");
    else recomendaciones.push("Reconocer el buen comportamiento de asistencia del trabajador.");
  } else {
    let t = `En ${periodo}, ${quien} registró ${plural(A.eventos, "evento", "eventos")} de ausentismo que suman ${plural(A.dias, "día", "días")}`;
    t += A.horas ? ` y ${fmtHorasMin(A.horas)} de ausencia` : "";
    if (!trabajador) t += `, con un índice de ausentismo de ${f1(A.indice)} % (días perdidos frente a los días programados de ${fmtNum(Math.round(A.promTrab))} trabajadores en promedio).`;
    else t += ".";
    lectura.push(t);

    // Comparación con el periodo anterior
    if (P.eventos || P.dias) {
      const dif = pct(A.dias - P.dias, P.dias || 1);
      const txtPrev = textoPeriodo(prev.anio, prev.mes);
      if (Math.abs(A.dias - P.dias) < 0.01) lectura.push(`Los días perdidos se mantuvieron iguales frente a ${txtPrev}.`);
      else lectura.push(`Frente a ${txtPrev} (${plural(P.dias, "día", "días")}), los días perdidos ${A.dias > P.dias ? "aumentaron" : "disminuyeron"} ${P.dias ? `un ${f1(Math.abs(dif))} %` : ""}.`.replace(" .", "."));
      if (A.dias > P.dias * 1.2 && A.dias - P.dias >= 2) recomendaciones.push(`Analizar las causas del aumento del ausentismo frente a ${txtPrev} y definir acciones con los jefes de área.`);
    }

    // Causas principales
    const tot = A.dias || A.eventos;
    const top = A.porTipo.slice(0, 3);
    if (top.length) {
      const desc = top.map((x) => `${x.nombre} (${plural(x.eventos, "evento", "eventos")}, ${f1(pct(A.dias ? x.dias : x.eventos, tot))} %)`);
      lectura.push(`La principal causa fue ${desc[0]}${desc.length > 1 ? `, seguida de ${desc.slice(1).join(" y ")}` : ""}.`);
      const vistos = new Set();
      for (const x of A.porTipo.slice(0, 4)) { const g = grupoDe(x.nombre); if (g && !vistos.has(g)) { vistos.add(g); recomendaciones.push(RECOMENDACION_GRUPO[g]); } }
    }

    // Concentración en pocos trabajadores y áreas
    if (!trabajador && A.porTrab.length >= 3) {
      const top3 = A.porTrab.slice(0, 3);
      const p3 = pct(top3.reduce((s, x) => s + x.dias, 0), A.dias);
      lectura.push(`Los trabajadores con más días de ausencia fueron ${top3.map((x) => `${x.nombre} (${plural(x.dias, "día", "días")})`).join(", ")}; entre los tres concentran el ${f1(p3)} % de los días perdidos.`);
      if (p3 >= 40) recomendaciones.push(`Hacer seguimiento individual a los trabajadores con ausentismo reiterado (${top3.map((x) => x.nombre).join(", ")}): entrevista con el jefe inmediato, revisión de condiciones de salud y del puesto de trabajo.`);
    }
    if (!trabajador && !area && A.porArea.length >= 2) {
      const a0 = A.porArea[0];
      lectura.push(`El área con más ausentismo fue ${a0.nombre}, con ${plural(a0.dias, "día", "días")} (${f1(pct(a0.dias, A.dias))} % del total).`);
      if (pct(a0.dias, A.dias) >= 40) recomendaciones.push(`Priorizar el área de ${a0.nombre}: revisar cargas de trabajo, condiciones del puesto y clima laboral.`);
    }

    // Trabajadores sin ausentismo
    if (!trabajador && A.activos.length) {
      const n = A.sinAusentismo.length;
      lectura.push(n ? `${plural(n, "trabajador", "trabajadores")} de ${fmtNum(A.activos.length)} (${f1(pct(n, A.activos.length))} %) no ${n === 1 ? "registró" : "registraron"} ninguna ausencia en el periodo.` : "Todos los trabajadores activos registraron al menos una ausencia en el periodo.");
      if (n) recomendaciones.push(`Reconocer ${n === 1 ? "al trabajador" : `a los ${fmtNum(n)} trabajadores`} sin ausentismo del periodo (felicitación, mención en cartelera o incentivo del plan de bienestar) para promover la cultura de asistencia.`);
    }

    // Días de la semana
    const lv = A.porDia[1] + A.porDia[5];
    if (A.eventos >= 5 && pct(lv, A.eventos) >= 55) {
      lectura.push(`El ${f1(pct(lv, A.eventos))} % de las ausencias empezaron un lunes o un viernes, lo que puede indicar un patrón asociado a fines de semana.`);
      recomendaciones.push("Revisar el patrón de ausencias en lunes y viernes y hablar con los trabajadores involucrados para conocer las causas.");
    } else if (A.eventos >= 5) {
      const d = A.porDia.indexOf(Math.max(...A.porDia));
      lectura.push(`El día con más ausencias fue el ${DIAS_SEMANA[d]} (${plural(A.porDia[d], "evento", "eventos")}).`);
    }

    // Trabajador frente al promedio
    if (trabajador && empresaPromedio !== undefined) {
      const comp = empresaPromedio ? pct(A.dias - empresaPromedio, empresaPromedio) : 0;
      lectura.push(`El promedio de la empresa en el mismo periodo fue de ${f1(empresaPromedio)} días por trabajador; ${A.dias > empresaPromedio ? `su ausentismo está ${f1(comp)} % por encima del promedio.` : A.dias < empresaPromedio ? "su ausentismo está por debajo del promedio." : "su ausentismo está en el promedio."}`);
      if (empresaPromedio && A.dias > empresaPromedio * 1.5) recomendaciones.push("Programar una reunión de seguimiento con el trabajador y su jefe inmediato para identificar las causas del ausentismo y acordar compromisos.");
    }

    // Niveles del índice
    if (!trabajador) {
      if (A.indice >= 3) { alertas.push("Índice de ausentismo alto"); recomendaciones.unshift(`El índice de ausentismo (${f1(A.indice)} %) es alto: se recomienda implementar o reforzar un programa de gestión del ausentismo con metas mensuales, análisis de causas y seguimiento por áreas.`); }
      else if (A.indice >= 1.5) recomendaciones.push(`El índice de ausentismo (${f1(A.indice)} %) es moderado: mantener el seguimiento mensual y actuar sobre las causas principales.`);
      else recomendaciones.push(`El índice de ausentismo (${f1(A.indice)} %) es bajo: mantener las buenas prácticas actuales y el registro oportuno.`);
    }

    // Control documental
    if (A.sinSoporte > 0) { lectura.push(`${plural(A.sinSoporte, "ausencia no tiene", "ausencias no tienen")} soporte registrado.`); recomendaciones.push("Solicitar y archivar los soportes de las ausencias que aún no los tienen (incapacidades, citas, constancias)."); }
    if (A.sinRevisar > 0) { lectura.push(`${plural(A.sinRevisar, "permiso está", "permisos están")} pendientes de revisión${A.conObservaciones ? ` y ${plural(A.conObservaciones, "fue revisado", "fueron revisados")} con observaciones` : ""}.`); recomendaciones.push(`Revisar los ${fmtNum(A.sinRevisar)} permisos pendientes en Control de Ausentismo.`); }
    else if (A.conObservaciones > 0) lectura.push(`${plural(A.conObservaciones, "permiso fue revisado", "permisos fueron revisados")} con observaciones.`);
  }

  // Otros indicadores
  if (A.incapacidades.length) lectura.push(`${A.incapacidades.length === 1 ? "Se registró" : "Se registraron"} ${plural(A.incapacidades.length, "incapacidad", "incapacidades")} con ${plural(A.diasIncapacidad, "día", "días")} en total.`);
  if (A.accidentes.length) {
    lectura.push(`${A.accidentes.length === 1 ? "Ocurrió" : "Ocurrieron"} ${plural(A.accidentes.length, "accidente de trabajo", "accidentes de trabajo")}${A.diasAccidente ? ` con ${plural(A.diasAccidente, "día", "días")} de incapacidad` : ""}.`);
    if (!recomendaciones.includes(RECOMENDACION_GRUPO.accidente)) recomendaciones.push(RECOMENDACION_GRUPO.accidente);
  }
  if (A.horasExtras) {
    lectura.push(`${A.horasExtras === 1 ? "Se trabajó 1 hora extra" : `Se trabajaron ${fmtNum(A.horasExtras)} horas extras`}${trabajador ? "" : ` en ${plural(A.horasExtrasPorTrab.length, "trabajador", "trabajadores")}`}.`);
    const meses = A.meses.length || 1;
    const altos = A.horasExtrasPorTrab.filter((x) => x.horas / meses > 40);
    if (altos.length) recomendaciones.push(`Revisar la carga de trabajo de ${altos.map((x) => x.nombre).join(", ")}: superan en promedio 40 horas extras al mes. Recuerde que el trabajo suplementario no puede exceder 2 horas diarias ni 12 semanales (Código Sustantivo del Trabajo, art. 22 de la Ley 50 de 1990).`);
  }
  if (A.horasFormacion) lectura.push(`Se realizaron ${fmtNum(A.horasFormacion)} horas de capacitación, inducción o reinducción.`);
  else if (!trabajador && A.eventos) recomendaciones.push("No se registraron capacitaciones en el periodo: incluir en el plan de formación temas relacionados con las principales causas de ausentismo.");
  if (A.disciplinarios) lectura.push(`${A.disciplinarios === 1 ? "Se abrió" : "Se abrieron"} ${plural(A.disciplinarios, "proceso disciplinario", "procesos disciplinarios")}.`);

  return { lectura, recomendaciones: [...new Set(recomendaciones)], alertas };
}
