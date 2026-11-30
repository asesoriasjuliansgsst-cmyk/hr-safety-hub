// Genera una empresa de ejemplo con trabajadores y registros para explorar la app.
import { db } from "./db";
import { uid } from "./util";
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
      add("sgsst", "ausentismo", t, { fecha: fechaEn(anio, m, 3 + k * 9), causa: azar(["Enfermedad general", "Enfermedad general", "Calamidad doméstica"]), dias: 1 + Math.floor(Math.random() * 3) });
    }
    const tema = azar(["Uso de EPP", "Manejo de cargas", "Riesgo eléctrico", "Plan de emergencias", "Pausas activas", "Orden y aseo"]);
    for (const t of activos.filter(() => Math.random() < 0.6)) add("sgsst", "capacitaciones", t, { fecha: fechaEn(anio, m, 20), tema, tipoCapacitacion: "Capacitación", horas: 2, capacitador: "Coordinación SST", calificacion: 70 + Math.floor(Math.random() * 30) });
    add("sgsst", "inspecciones", null, { fecha: fechaEn(anio, m, 12), area: azar(["Producción", "Logística", "Mantenimiento"]), tipoInspeccion: azar(["Locativa", "Extintores", "Botiquines", "Orden y aseo"]), hallazgos: Math.floor(Math.random() * 4), resultado: Math.random() < 0.7 ? "Conforme" : "No conforme" });
    add("sgsst", "planTrabajo", null, { fecha: fechaEn(anio, m, 5), actividad: azar(["Reunión COPASST", "Simulacro", "Inspección gerencial", "Semana de la salud", "Revisión matriz de peligros"]), ciclo: azar(["Planear", "Hacer", "Verificar", "Actuar"]), estado: m < mesActual ? "Ejecutada" : "Pendiente", fechaLimite: fechaEn(anio, m, 28) });
  }
  for (const t of activos) {
    add("sgsst", "examenes", t, { fecha: fechaEn(anio, 1 + (t.documento.length % 3), 15), tipoExamen: "Periódico", concepto: Math.random() < 0.85 ? "Apto" : "Apto con restricciones", ips: "IPS Salud Ocupacional", proximoExamen: fechaEn(anio + (Math.random() < 0.8 ? 1 : 0), Math.min(12, mesActual), 15) });
    add("sgsst", "epp", t, { fecha: fechaEn(anio, 2, 1), elemento: azar(["Casco", "Botas de seguridad", "Guantes", "Gafas"]), cantidad: 1, motivo: "Dotación inicial" });
    add("rrhh", "contratos", t, { fecha: t.fechaIngreso, tipoContrato: t.tipoContrato, cargo: t.cargo, salario: t.salario, estado: "Vigente", fechaFin: t.tipoContrato === "Término fijo" ? fechaEn(anio, Math.min(12, mesActual + 1), 1) : "" });
    add("rrhh", "dotacion", t, { fecha: fechaEn(anio, 4, 30), elementos: "Camisa, pantalón y zapatos", cantidad: 3, entrega: "Abril" });
    if (Math.random() < 0.5) add("rrhh", "vacaciones", t, { fecha: fechaEn(anio, 1 + Math.floor(Math.random() * Math.max(1, mesActual)), 2), dias: 15, periodo: `${anio - 1}-${anio}` });
    add("rrhh", "desempeno", t, { fecha: fechaEn(anio, Math.min(6, mesActual), 30), evaluador: "Jefe inmediato", puntaje: 65 + Math.floor(Math.random() * 35) });
    if (Math.random() < 0.4) add("rrhh", "permisos", t, { fecha: fechaEn(anio, Math.max(1, mesActual - 1), 9), tipoPermiso: "Cita médica", horas: 3 });
  }
  add("sgsst", "peligros", null, { fecha: fechaEn(anio, 1, 20), area: "Producción", actividad: "Operación de máquinas", clasificacion: "Condiciones de seguridad", peligro: "Atrapamiento", nivelRiesgo: "II - No aceptable o aceptable con control", expuestos: 6, controles: "Guardas de seguridad, capacitación" });
  add("sgsst", "peligros", null, { fecha: fechaEn(anio, 1, 20), area: "Administrativa", actividad: "Trabajo en computador", clasificacion: "Biomecánico", peligro: "Postura prolongada", nivelRiesgo: "III - Mejorable", expuestos: 2, controles: "Pausas activas" });

  const conductores = activos.filter((t) => t.esConductor);
  const placas = ["ABC123", "XYZ789"];
  const vehs = placas.map((placa, i) => {
    const v = { id: uid(), empresaId: E, modulo: "pesv", tipo: "vehiculos", trabajadorId: null, fecha: fechaEn(anio, 1, 2), area: "Logística", datos: { fecha: fechaEn(anio, 1, 2), placa, tipoVehiculo: i ? "Camión" : "Camioneta", marca: i ? "Chevrolet NPR" : "Toyota Hilux", modelo: 2020 + i, propiedad: "Propio", conductor: conductores[i % conductores.length]?.id, soatVence: fechaEn(anio, Math.min(12, mesActual + i), 20), tecnoVence: fechaEn(anio + 1, 3, 1) }, creado: new Date().toISOString(), actualizado: new Date().toISOString() };
    regs.push(v);
    return v;
  });
  for (let m = 1; m <= mesActual; m++) {
    for (const v of vehs) {
      const t = conductores.find((c) => c.id === v.datos.conductor) || conductores[0];
      if (t) add("pesv", "preoperacionales", t, { fecha: fechaEn(anio, m, 3), vehiculo: v.id, kilometraje: 40000 + m * 1500, resultado: Math.random() < 0.85 ? "Apto para operar" : "Apto con observaciones" });
    }
    if (m % 3 === 0) add("pesv", "mantenimientos", null, { fecha: fechaEn(anio, m, 18), vehiculo: azar(vehs).id, tipoMantenimiento: "Preventivo", costo: 450000, area: "Logística" });
  }
  for (const t of conductores) add("pesv", "capacitacionVial", t, { fecha: fechaEn(anio, 2, 14), tipoActividad: "Capacitación vial", tema: "Manejo defensivo", horas: 4, resultado: "Aprobado" });

  // Control de ausentismo (RRHH)
  const tiposAus = ["Cita Médica", "Permiso Personal", "Incapacidad Médica", "No Trabajo", "Cita Médica Hijos", "Grave Calamidad Doméstica", "Vacaciones"];
  for (let m = Math.max(1, mesActual - 5); m <= mesActual; m++) {
    for (let k = 0; k < 3; k++) {
      const t = azar(activos);
      const tipoA = azar(tiposAus);
      const dia = 3 + k * 8 + (m % 3);
      const porHoras = ["Cita Médica", "Cita Médica Hijos", "Permiso Personal"].includes(tipoA) && Math.random() < 0.7;
      const largo = tipoA === "Vacaciones" ? 5 : tipoA === "Incapacidad Médica" ? 3 : 1;
      const ini = fechaEn(anio, m, dia), fin = fechaEn(anio, m, porHoras ? dia : dia + largo - 1);
      add("rrhh", "ausencias", t, { fecha: ini, fechaFin: fin, tipoAusencia: tipoA, horaSalida: porHoras ? "08:00" : "", horaEntrada: porHoras ? "11:00" : "",
        minutos: porHoras ? 180 : 0, dias: porHoras ? 0 : largo, estado: Math.random() < 0.6 ? "Aprobado" : "Pendiente", registrado: ini, acta: tipoA === "Incapacidad Médica" ? "INC-" + (1000 + m * 10 + k) : "" });
    }
  }

  await db.registros.bulkAdd(regs);
  try { await crearUsuario({ nombre: "Usuario Empresa Demo", usuario: "demo", clave: "demo1234", rol: "editor", empresaId: E }); } catch { /* ya existe */ }
  return empresa;
}
