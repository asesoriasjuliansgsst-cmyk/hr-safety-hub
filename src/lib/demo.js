// Genera una empresa de ejemplo con trabajadores y registros para explorar la app.
import { db } from "./db";
import { uid, horasAusencia } from "./util";
import { crearEmpresa, crearUsuario } from "./auth";

const NOMBRES = ["Juan", "María", "Carlos", "Ana", "Luis", "Paola", "Andrés", "Diana", "Jorge", "Camila", "Felipe", "Laura", "Óscar", "Natalia"];
const APELLIDOS = ["Pérez Gómez", "García Ruiz", "López Díaz", "Martínez Rojas", "Rodríguez Silva", "Hernández Mora", "Castro Vélez", "Ramírez Ortiz", "Torres Pardo", "Moreno Gil", "Vargas León", "Suárez Peña", "Jiménez Cano", "Navarro Ríos"];
const AREAS = [["Producción", "Operario"], ["Producción", "Operaria"], ["Logística", "Conductor"], ["Mantenimiento", "Técnico"], ["Administrativa", "Auxiliar contable"], ["Calidad", "Inspector de calidad"], ["SST", "Coordinadora SST"]];

const azar = (a) => a[Math.floor(Math.random() * a.length)];
const fechaEn = (anio, mes, dia) => `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

export async function cargarDemo() {
  const anio = new Date().getFullYear();
  const mesActual = new Date().getMonth() + 1;
  const empresa = await crearEmpresa({ nombre: "Empresa Demo S.A.S.", nit: "900.123.456-7" });
  empresa.pago = { valorMensual: 250000, proximoPago: fechaEn(anio, mesActual, 28), diasGracia: 5, autoSuspender: false };
  await db.empresas.put(empresa);
  const E = empresa.id;

  const trabajadores = NOMBRES.map((n, i) => {
    const [area, cargo] = AREAS[i % AREAS.length];
    return {
      id: uid(), empresaId: E, tipoDocumento: "CC", documento: String(1000000000 + i * 7919 + 1234), nombres: n, apellidos: APELLIDOS[i],
      cargo, area, sede: "Principal", estado: i === 13 ? "Retirado" : "Activo", fechaIngreso: fechaEn(anio - 1 - (i % 4), (i % 12) + 1, 10),
      fechaRetiro: i === 13 ? fechaEn(anio, 3, 15) : "", tipoContrato: i % 3 ? "Término indefinido" : "Término fijo", salario: 1423500 + i * 150000,
      eps: azar(["Sura", "Sanitas", "Nueva EPS", "Compensar"]), afp: azar(["Porvenir", "Protección", "Colpensiones"]), arl: "Positiva", nivelRiesgo: area === "Producción" ? "III" : "I",
      caja: "Comfama", genero: i % 2 ? "Femenino" : "Masculino", grupoSanguineo: azar(["O+", "A+", "B+"]), telefono: "300" + (1000000 + i * 31337),
      esConductor: area === "Logística", licencia: area === "Logística" ? "LC" + (5000 + i) : "", categoriaLicencia: area === "Logística" ? "C2" : "",
      licenciaVence: area === "Logística" ? fechaEn(anio, Math.min(12, mesActual + 1), 5) : "", creado: new Date().toISOString(),
      // Cumpleaños repartidos en el año (algunos en el mes actual)
      fechaNacimiento: fechaEn(anio - 22 - i * 3, i < 3 ? mesActual : ((i * 5) % 12) + 1, i < 3 ? Math.min(28, new Date().getDate() + i * 2) : 3 + i),
      estadoCivil: azar(["Soltero(a)", "Casado(a)", "Unión libre"]), escolaridad: azar(["Bachiller", "Técnico", "Tecnólogo", "Profesional"]),
      estrato: azar(["1", "2", "3", "4"]), tipoVivienda: azar(["Propia", "Arrendada", "Familiar"]), personasACargo: Math.floor(Math.random() * 4),
    };
  });
  await db.trabajadores.bulkAdd(trabajadores);
  const activos = trabajadores.filter((t) => t.estado === "Activo");

  const regs = [];
  const add = (modulo, tipo, t, datos) =>
    regs.push({ id: uid(), empresaId: E, modulo, tipo, trabajadorId: t?.id || null, fecha: datos.fecha, area: datos.area || t?.area || "", datos, creado: new Date().toISOString(), actualizado: new Date().toISOString() });

  for (let m = 1; m <= mesActual; m++) {
    if (Math.random() < 0.55) {
      const t = azar(activos.filter((x) => x.area !== "Administrativa"));
      add("sgsst", "accidentes", t, { fecha: fechaEn(anio, m, 8 + (m % 15)), tipoEvento: Math.random() < 0.7 ? "Accidente de trabajo" : "Incidente", gravedad: "Leve", lugar: "Planta", parteCuerpo: azar(["Mano", "Pie", "Espalda", "Ojo"]), diasIncapacidad: Math.floor(Math.random() * 6), reportadoArl: true, investigado: true, descripcion: "Evento de ejemplo" });
    }
    for (let k = 0; k < 2; k++) {
      const t = azar(activos);
      add("sgsst", "ausentismo", t, { fecha: fechaEn(anio, m, 3 + k * 9), causa: azar(["Incapacidad Médica", "Incapacidad Médica", "Grave Calamidad Doméstica", "Cita Médica"]), dias: 1 + Math.floor(Math.random() * 3) });
    }
    const tema = azar(["Uso de EPP", "Manejo de cargas", "Riesgo eléctrico", "Plan de emergencias", "Pausas activas", "Orden y aseo"]);
    for (const t of activos.filter(() => Math.random() < 0.6)) add("sgsst", "capacitaciones", t, { fecha: fechaEn(anio, m, 20), tema, tipoCapacitacion: "Capacitación", horas: 2, capacitador: "Coordinación SST", calificacion: 70 + Math.floor(Math.random() * 30) });
    add("sgsst", "inspecciones", null, { fecha: fechaEn(anio, m, 12), area: azar(["Producción", "Logística", "Mantenimiento"]), tipoInspeccion: azar(["Locativa", "Extintores", "Botiquines", "Orden y aseo"]), hallazgos: Math.floor(Math.random() * 4), resultado: Math.random() < 0.7 ? "Conforme" : "No conforme" });
    add("sgsst", "planTrabajo", null, { fecha: fechaEn(anio, m, 5), actividad: azar(["Reunión COPASST", "Simulacro", "Inspección gerencial", "Semana de la salud", "Revisión matriz de peligros"]), ciclo: azar(["Planear", "Hacer", "Verificar", "Actuar"]), estado: m < mesActual ? "Ejecutada" : "Pendiente", fechaLimite: fechaEn(anio, m, 28) });
  }
  for (const t of activos) {
    add("sgsst", "examenes", t, { fecha: fechaEn(anio, 1 + (t.documento.length % 3), 15), tipoExamen: "Periódico", concepto: Math.random() < 0.85 ? "Apto" : "Apto con restricciones", ips: "IPS Salud Ocupacional", proximoExamen: fechaEn(anio + (Math.random() < 0.8 ? 1 : 0), Math.min(12, mesActual), 15) });
    add("sgsst", "epp", t, { fecha: fechaEn(anio, 2, 1), elemento: azar(["Casco", "Botas de seguridad", "Guantes", "Gafas"]), cantidad: 1, motivo: "Dotación inicial" });
  }
  add("sgsst", "peligros", null, { fecha: fechaEn(anio, 1, 20), area: "Producción", actividad: "Operación de máquinas", clasificacion: "Condiciones de seguridad", peligro: "Atrapamiento", nivelRiesgo: "II - No aceptable o aceptable con control", expuestos: 6, controles: "Guardas de seguridad, capacitación" });
  add("sgsst", "peligros", null, { fecha: fechaEn(anio, 1, 20), area: "Administrativa", actividad: "Trabajo en computador", clasificacion: "Biomecánico", peligro: "Postura prolongada", nivelRiesgo: "III - Mejorable", expuestos: 2, controles: "Pausas activas" });

  // Recursos Humanos
  const tiposAus = ["Permiso Personal", "Cita Médica", "Incapacidad Médica", "Llegada Tarde", "Cita Médica Hijos", "Licencia Remunerada"];
  for (let m = 1; m <= mesActual; m++) {
    for (let k = 0; k < 3; k++) {
      const t = azar(activos), d = 2 + k * 8, dias = 1 + Math.floor(Math.random() * 2);
      const tipo = azar(tiposAus);
      const porHoras = tipo === "Llegada Tarde" || tipo.startsWith("Cita") || tipo === "Permiso Personal";
      const datos = { fecha: fechaEn(anio, m, d), fechaFin: fechaEn(anio, m, d + (porHoras ? 0 : dias - 1)), tipoAusencia: tipo, dias: porHoras ? 1 : dias, soporte: true };
      if (porHoras) Object.assign(datos, tipo === "Llegada Tarde" ? { horaFin: azar(["08:20", "08:35", "09:10"]) } : azar([{ horaInicio: "09:00", horaFin: "11:15" }, { horaInicio: "13:30", horaFin: "16:00" }, { horaInicio: "14:45", horaFin: "17:00" }]));
      datos.horas = horasAusencia(datos) ?? 0;
      add("rrhh", "ausencias", t, datos);
    }
    if (Math.random() < 0.7) {
      const t = azar(activos), d = 10, dias = 2 + Math.floor(Math.random() * 4);
      add("rrhh", "incapacidades", t, { fecha: fechaEn(anio, m, d), fechaFin: fechaEn(anio, m, d + dias - 1), dias, tipoIncapacidad: azar(["Enfermedad general", "Enfermedad general", "Accidente de trabajo"]), diagnostico: azar(["J069", "M545", "A09X"]) });
    }
    const t = azar(activos);
    add("rrhh", "horasExtras", t, { fecha: fechaEn(anio, m, 15), tipoHora: "Extra diurna (25 %)", horaInicio: "17:00", horaFin: "19:00", cantidad: 2, autorizadoPor: "Jefe de producción" });
    add("rrhh", "formacion", azar(activos), { fecha: fechaEn(anio, m, 22), tema: azar(["Servicio al cliente", "Trabajo en equipo", "Liderazgo"]), tipo: "Taller", horas: 3, asistio: true });
  }
  const hoyD = new Date().getDate();
  add("rrhh", "vacaciones", activos[1], { fecha: fechaEn(anio, mesActual, Math.max(1, hoyD - 2)), fechaFin: fechaEn(anio, mesActual, Math.min(28, hoyD + 10)), dias: 10, tipoVacaciones: "Disfrutadas", periodo: `${anio - 1}-${anio}` });
  add("rrhh", "contratos", activos[2], { fecha: fechaEn(anio - 1, mesActual, 1), tipoContrato: "Término fijo", cargo: activos[2].cargo, fechaFin: fechaEn(anio, mesActual, Math.min(28, hoyD + 12)), estado: "Vigente" });
  add("rrhh", "examenesOcupacionales", activos[4], { fecha: fechaEn(anio - 1, mesActual, 1), tipoExamen: "Periódico", concepto: "Apto", proximoExamen: fechaEn(anio, mesActual, Math.max(1, hoyD - 3)) });

  await db.registros.bulkAdd(regs);
  try { await crearUsuario({ nombre: "Usuario Empresa Demo", usuario: "demo", clave: "demo1234", rol: "editor", empresaId: E }); } catch { /* ya existe */ }
  return empresa;
}
