// =====================================================================
//  DEFINICIÓN DE MÓDULOS
//  Aquí se configuran los 3 sistemas (SG-SST, RRHH y PESV), sus
//  submódulos y los campos de cada formulario.
//  Para agregar un campo nuevo basta con añadirlo a la lista "campos".
//
//  Tipos de campo: texto, area, numero, fecha, lista, si_no, trabajador,
//                  vehiculo
//  - "metrica: true"  -> el campo numérico se suma en los informes.
//  - "alerta: true"   -> la fecha genera alertas de vencimiento.
// =====================================================================

export const MODULOS = [
  {
    clave: "sgsst",
    nombre: "SG-SST",
    nombreLargo: "Sistema de Gestión de la Seguridad y Salud en el Trabajo",
    norma: "Decreto 1072 de 2015 · Resolución 0312 de 2019",
    color: "#34C759",
    icono: "ShieldCheck",
    submodulos: [
      {
        clave: "accidentes",
        nombre: "Accidentes e incidentes",
        icono: "Siren",
        color: "#FF3B30",
        porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha del evento", tipo: "fecha", requerido: true },
          { clave: "tipoEvento", etiqueta: "Tipo de evento", tipo: "lista", requerido: true,
            opciones: ["Accidente de trabajo", "Incidente", "Enfermedad laboral", "Accidente mortal"] },
          { clave: "gravedad", etiqueta: "Gravedad", tipo: "lista", opciones: ["Leve", "Grave", "Mortal"] },
          { clave: "lugar", etiqueta: "Lugar", tipo: "texto" },
          { clave: "parteCuerpo", etiqueta: "Parte del cuerpo afectada", tipo: "texto" },
          { clave: "diasIncapacidad", etiqueta: "Días de incapacidad", tipo: "numero", metrica: true },
          { clave: "diasCargados", etiqueta: "Días cargados", tipo: "numero", metrica: true },
          { clave: "reportadoArl", etiqueta: "¿Reportado a la ARL (FURAT)?", tipo: "si_no" },
          { clave: "investigado", etiqueta: "¿Investigado?", tipo: "si_no" },
          { clave: "descripcion", etiqueta: "Descripción", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "tipoEvento", "gravedad", "diasIncapacidad"],
      },
      {
        clave: "ausentismo",
        nombre: "Ausentismo e incapacidades",
        icono: "CalendarX",
        color: "#FF9500",
        porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha inicio", tipo: "fecha", requerido: true },
          { clave: "fechaFin", etiqueta: "Fecha fin", tipo: "fecha" },
          { clave: "causa", etiqueta: "Causa", tipo: "lista", requerido: true,
            opciones: ["Enfermedad general", "Accidente de trabajo", "Enfermedad laboral", "Licencia de maternidad/paternidad", "Calamidad doméstica", "Otra"] },
          { clave: "diagnostico", etiqueta: "Diagnóstico (CIE-10)", tipo: "texto" },
          { clave: "dias", etiqueta: "Días de ausencia", tipo: "numero", metrica: true, requerido: true },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "causa", "dias"],
      },
      {
        clave: "capacitaciones",
        nombre: "Capacitaciones e inducciones",
        icono: "GraduationCap",
        color: "#007AFF",
        porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "tema", etiqueta: "Tema", tipo: "texto", requerido: true },
          { clave: "tipoCapacitacion", etiqueta: "Tipo", tipo: "lista",
            opciones: ["Inducción", "Reinducción", "Capacitación", "Entrenamiento", "Simulacro"] },
          { clave: "horas", etiqueta: "Horas", tipo: "numero", metrica: true },
          { clave: "capacitador", etiqueta: "Capacitador", tipo: "texto" },
          { clave: "calificacion", etiqueta: "Calificación (0-100)", tipo: "numero" },
        ],
        columnas: ["fecha", "trabajador", "tema", "horas"],
      },
      {
        clave: "examenes",
        nombre: "Exámenes médicos ocupacionales",
        icono: "Stethoscope",
        color: "#5AC8FA",
        porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha del examen", tipo: "fecha", requerido: true },
          { clave: "tipoExamen", etiqueta: "Tipo", tipo: "lista", requerido: true,
            opciones: ["Ingreso", "Periódico", "Post-incapacidad", "Cambio de cargo", "Retiro"] },
          { clave: "concepto", etiqueta: "Concepto", tipo: "lista",
            opciones: ["Apto", "Apto con restricciones", "Aplazado", "No apto"] },
          { clave: "restricciones", etiqueta: "Restricciones / recomendaciones", tipo: "texto", largo: true },
          { clave: "ips", etiqueta: "IPS / Médico", tipo: "texto" },
          { clave: "proximoExamen", etiqueta: "Próximo examen", tipo: "fecha", alerta: true },
        ],
        columnas: ["fecha", "trabajador", "tipoExamen", "concepto", "proximoExamen"],
      },
      {
        clave: "epp",
        nombre: "Entrega de EPP",
        icono: "HardHat",
        color: "#FFCC00",
        porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de entrega", tipo: "fecha", requerido: true },
          { clave: "elemento", etiqueta: "Elemento", tipo: "texto", requerido: true },
          { clave: "cantidad", etiqueta: "Cantidad", tipo: "numero", metrica: true },
          { clave: "motivo", etiqueta: "Motivo", tipo: "lista", opciones: ["Dotación inicial", "Reposición", "Deterioro", "Pérdida"] },
          { clave: "proximaReposicion", etiqueta: "Próxima reposición", tipo: "fecha", alerta: true },
        ],
        columnas: ["fecha", "trabajador", "elemento", "cantidad"],
      },
      {
        clave: "inspecciones",
        nombre: "Inspecciones de seguridad",
        icono: "ClipboardCheck",
        color: "#AF52DE",
        porTrabajador: false,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "area", etiqueta: "Área", tipo: "area", requerido: true },
          { clave: "tipoInspeccion", etiqueta: "Tipo", tipo: "lista",
            opciones: ["Locativa", "Extintores", "Botiquines", "Herramientas", "EPP", "Orden y aseo", "Eléctrica", "Otra"] },
          { clave: "hallazgos", etiqueta: "N.º de hallazgos", tipo: "numero", metrica: true },
          { clave: "resultado", etiqueta: "Resultado", tipo: "lista", opciones: ["Conforme", "No conforme"] },
          { clave: "responsable", etiqueta: "Responsable", tipo: "trabajador" },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "area", "tipoInspeccion", "hallazgos", "resultado"],
      },
      {
        clave: "peligros",
        nombre: "Matriz de peligros y riesgos",
        icono: "TriangleAlert",
        color: "#FF2D55",
        porTrabajador: false,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de identificación", tipo: "fecha", requerido: true },
          { clave: "area", etiqueta: "Área / proceso", tipo: "area", requerido: true },
          { clave: "actividad", etiqueta: "Actividad", tipo: "texto" },
          { clave: "clasificacion", etiqueta: "Clasificación del peligro", tipo: "lista", requerido: true,
            opciones: ["Biológico", "Físico", "Químico", "Psicosocial", "Biomecánico", "Condiciones de seguridad", "Fenómenos naturales"] },
          { clave: "peligro", etiqueta: "Descripción del peligro", tipo: "texto" },
          { clave: "nivelRiesgo", etiqueta: "Aceptabilidad del riesgo", tipo: "lista",
            opciones: ["I - No aceptable", "II - No aceptable o aceptable con control", "III - Mejorable", "IV - Aceptable"] },
          { clave: "expuestos", etiqueta: "N.º de expuestos", tipo: "numero", metrica: true },
          { clave: "controles", etiqueta: "Controles propuestos", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "area", "clasificacion", "nivelRiesgo", "expuestos"],
      },
      {
        clave: "planTrabajo",
        nombre: "Plan anual de trabajo",
        icono: "ListChecks",
        color: "#30B0C7",
        porTrabajador: false,
        campos: [
          { clave: "fecha", etiqueta: "Fecha programada", tipo: "fecha", requerido: true },
          { clave: "actividad", etiqueta: "Actividad", tipo: "texto", requerido: true },
          { clave: "ciclo", etiqueta: "Ciclo PHVA", tipo: "lista", opciones: ["Planear", "Hacer", "Verificar", "Actuar"] },
          { clave: "responsable", etiqueta: "Responsable", tipo: "trabajador" },
          { clave: "estado", etiqueta: "Estado", tipo: "lista", requerido: true, opciones: ["Pendiente", "En ejecución", "Ejecutada", "Cancelada"] },
          { clave: "fechaLimite", etiqueta: "Fecha límite", tipo: "fecha", alerta: true },
        ],
        columnas: ["fecha", "actividad", "ciclo", "estado"],
      },
      {
        clave: "acciones",
        nombre: "Acciones correctivas y preventivas",
        icono: "Wrench",
        color: "#8E8E93",
        porTrabajador: false,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "origen", etiqueta: "Origen", tipo: "lista",
            opciones: ["Inspección", "Accidente/incidente", "Auditoría", "Revisión por la dirección", "Sugerencia de trabajador", "Otro"] },
          { clave: "tipoAccion", etiqueta: "Tipo", tipo: "lista", opciones: ["Correctiva", "Preventiva", "De mejora"] },
          { clave: "area", etiqueta: "Área", tipo: "area" },
          { clave: "descripcion", etiqueta: "Descripción", tipo: "texto", largo: true, requerido: true },
          { clave: "responsable", etiqueta: "Responsable", tipo: "trabajador" },
          { clave: "estado", etiqueta: "Estado", tipo: "lista", opciones: ["Abierta", "En proceso", "Cerrada"] },
          { clave: "fechaCierre", etiqueta: "Fecha compromiso", tipo: "fecha", alerta: true },
        ],
        columnas: ["fecha", "tipoAccion", "area", "estado"],
      },
    ],
  },
  {
    clave: "rrhh",
    nombre: "Recursos Humanos",
    nombreLargo: "Gestión del Talento Humano",
    norma: "Código Sustantivo del Trabajo",
    color: "#007AFF",
    icono: "Users",
    submodulos: [
      // Los módulos de este sistema se irán agregando aquí.
    ],
  },
  {
    clave: "pesv",
    nombre: "PESV",
    nombreLargo: "Plan Estratégico de Seguridad Vial",
    norma: "Ley 1503 de 2011 · Resolución 40595 de 2022",
    color: "#FF9500",
    icono: "CarFront",
    submodulos: [
      // Los módulos de este sistema se irán agregando aquí.
    ],
  },
];

// Campos de la ficha del trabajador (hoja de vida)
export const CAMPOS_TRABAJADOR = [
  { grupo: "Identificación", campos: [
    { clave: "tipoDocumento", etiqueta: "Tipo de documento", tipo: "lista", opciones: ["CC", "CE", "TI", "PEP", "PPT", "Pasaporte"] },
    { clave: "documento", etiqueta: "Número de documento", tipo: "texto", requerido: true },
    { clave: "nombres", etiqueta: "Nombres", tipo: "texto", requerido: true },
    { clave: "apellidos", etiqueta: "Apellidos", tipo: "texto", requerido: true },
    { clave: "fechaNacimiento", etiqueta: "Fecha de nacimiento", tipo: "fecha" },
    { clave: "genero", etiqueta: "Género", tipo: "lista", opciones: ["Femenino", "Masculino", "Otro"] },
    { clave: "grupoSanguineo", etiqueta: "Grupo sanguíneo (RH)", tipo: "lista", opciones: ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"] },
  ]},
  { grupo: "Contacto", campos: [
    { clave: "telefono", etiqueta: "Teléfono", tipo: "texto" },
    { clave: "email", etiqueta: "Correo", tipo: "texto" },
    { clave: "direccion", etiqueta: "Dirección", tipo: "texto" },
    { clave: "contactoEmergencia", etiqueta: "Contacto de emergencia", tipo: "texto" },
    { clave: "telefonoEmergencia", etiqueta: "Teléfono de emergencia", tipo: "texto" },
  ]},
  { grupo: "Vinculación", campos: [
    { clave: "cargo", etiqueta: "Cargo", tipo: "texto", requerido: true },
    { clave: "area", etiqueta: "Área", tipo: "area", requerido: true },
    { clave: "sede", etiqueta: "Sede", tipo: "texto" },
    { clave: "fechaIngreso", etiqueta: "Fecha de ingreso", tipo: "fecha" },
    { clave: "fechaRetiro", etiqueta: "Fecha de retiro", tipo: "fecha" },
    { clave: "estado", etiqueta: "Estado", tipo: "lista", requerido: true, opciones: ["Activo", "Incapacitado", "En vacaciones", "Retirado"] },
    { clave: "tipoContrato", etiqueta: "Tipo de contrato", tipo: "lista", opciones: ["Término indefinido", "Término fijo", "Obra o labor", "Aprendizaje", "Prestación de servicios"] },
    { clave: "salario", etiqueta: "Salario", tipo: "numero" },
  ]},
  { grupo: "Seguridad social", campos: [
    { clave: "eps", etiqueta: "EPS", tipo: "texto" },
    { clave: "afp", etiqueta: "Fondo de pensiones", tipo: "texto" },
    { clave: "arl", etiqueta: "ARL", tipo: "texto" },
    { clave: "nivelRiesgo", etiqueta: "Nivel de riesgo ARL", tipo: "lista", opciones: ["I", "II", "III", "IV", "V"] },
    { clave: "caja", etiqueta: "Caja de compensación", tipo: "texto" },
    { clave: "cesantias", etiqueta: "Fondo de cesantías", tipo: "texto" },
  ]},
  { grupo: "Conducción (PESV)", campos: [
    { clave: "esConductor", etiqueta: "¿Conduce vehículos para la empresa?", tipo: "si_no" },
    { clave: "licencia", etiqueta: "N.º de licencia", tipo: "texto" },
    { clave: "categoriaLicencia", etiqueta: "Categoría", tipo: "lista", opciones: ["A1", "A2", "B1", "B2", "B3", "C1", "C2", "C3"] },
    { clave: "licenciaVence", etiqueta: "Licencia vence", tipo: "fecha", alerta: true },
  ]},
];

export const TIPOS_INFORME = [
  { clave: "modulo", nombre: "Informes por módulo" },
  { clave: "trabajador", nombre: "Informe ejecutivo por trabajador" },
  { clave: "areas", nombre: "Informe por áreas" },
  { clave: "general", nombre: "Informe general de trabajadores" },
];

export const getModulo = (clave) => MODULOS.find((m) => m.clave === clave);
export const getSubmodulo = (mod, sub) => getModulo(mod)?.submodulos.find((s) => s.clave === sub);

// Permisos por defecto de una empresa nueva: todo habilitado
export function permisosPorDefecto() {
  const p = { modulos: {}, informes: {} };
  for (const m of MODULOS) {
    p.modulos[m.clave] = { activo: true, subs: Object.fromEntries(m.submodulos.map((s) => [s.clave, true])) };
  }
  for (const t of TIPOS_INFORME) p.informes[t.clave] = true;
  return p;
}
