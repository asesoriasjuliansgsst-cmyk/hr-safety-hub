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
//  - "seccion"        -> dónde aparece en el menú: "principal", "modulos"
//                        (por defecto) o "administracion".
//  - "diasDe" / "diasHabiles" / "horasDe" -> el número se calcula solo
//                        a partir de dos fechas u horas del formulario.
//  - "calculo: 'horasAusencia'" -> horas ausentes según la jornada del
//                        trabajador ("jornada: true" se llena desde su hoja de vida).
//  - "auto: true"     -> el número se muestra como "Automático" y no se escribe a mano.
//  - "noAntesDe"      -> la fecha no puede quedar antes de otra (se iguala sola).
//  - "resumen: 'ausencia'" -> recuadro con días calendario, festivos y horas.
//  - "encabezado"     -> título de sección que aparece antes del campo.
// =====================================================================

// Tipos de ausentismo (Control de Ausentismo de Recursos Humanos)
export const TIPOS_AUSENTISMO = [
  "Permiso Personal", "Permiso Escolar", "Grave Calamidad Doméstica", "Incapacidad Médica", "Accidente de Trabajo",
  "Cita Médica", "Cita Médica Hijos", "Cita Terapias", "Terapias", "Vacaciones", "No Trabajo", "No Trabajo con Justificación",
  "Licencia de Maternidad", "Licencia de Paternidad", "Hora de Lactancia", "Licencia por Luto", "Licencia Remunerada",
  "Retiro por Enfermedad Común", "Suspensión", "Llegada Tarde",
];

// Color de cada tipo de ausentismo (tomados de las paletas elegidas por el usuario)
export const COLORES_AUSENTISMO = {
  "Permiso Personal": "#227E9D",            // Pool Bottom
  "Permiso Escolar": "#FFC64F",             // Saffron
  "Grave Calamidad Doméstica": "#E23260",   // Cerise
  "Incapacidad Médica": "#BF0034",
  "Accidente de Trabajo": "#E64301",        // Persimmon
  "Cita Médica": "#51ACC5",                 // Dragonfly
  "Cita Médica Hijos": "#F2678E",           // Deep Blush
  "Cita Terapias": "#68AF9B",
  "Terapias": "#199181",
  "Vacaciones": "#40E0D0",                  // Turquoise
  "No Trabajo": "#AE3708",                  // Rust
  "No Trabajo con Justificación": "#F5A201",
  "Licencia de Maternidad": "#FD50A4",      // Barbie Pink
  "Licencia de Paternidad": "#1D3A68",
  "Hora de Lactancia": "#D35290",
  "Licencia por Luto": "#256351",
  "Licencia Remunerada": "#3D9E71",         // Malachite
  "Retiro por Enfermedad Común": "#9A479D",
  "Suspensión": "#173D3C",                  // Tiber
  "Llegada Tarde": "#FB8007",               // Tangerine
};
export const colorAusentismo = (tipo) => COLORES_AUSENTISMO[tipo] || "#8E8E93";

// Fechas, días y horas de una ausencia: los días y las horas se calculan solos
const CAMPOS_TIEMPO_AUSENCIA = [
  { clave: "fecha", etiqueta: "Fecha de inicio", tipo: "fecha", requerido: true },
  { clave: "fechaFin", etiqueta: "Fecha de fin", tipo: "fecha", requerido: true, noAntesDe: "fecha", resumen: "ausencia" },
  { clave: "jornadaEntrada", etiqueta: "Hora de ingreso del trabajador", tipo: "hora", jornada: true, ayuda: "Se toma de la hoja de vida",
    encabezado: { titulo: "Jornada del trabajador", ayuda: "Se toma de la hoja de vida; sirve para calcular las horas ausente." } },
  { clave: "jornadaSalida", etiqueta: "Hora de salida del trabajador", tipo: "hora", jornada: true, ayuda: "Se toma de la hoja de vida" },
  { clave: "almuerzoInicio", etiqueta: "Inicio del almuerzo", tipo: "hora", jornada: true },
  { clave: "almuerzoFin", etiqueta: "Fin del almuerzo", tipo: "hora", jornada: true },
  { clave: "horaInicio", etiqueta: "Hora de salida", tipo: "hora", ayuda: "Hora en que se fue. Vacío = desde el ingreso",
    encabezado: { titulo: "Horario del permiso", ayuda: "Complete estos campos si el permiso fue por horas y no por día completo." } },
  { clave: "horaFin", etiqueta: "Hora de entrada", tipo: "hora", ayuda: "Hora en que regresó. Vacío = hasta la salida" },
  { clave: "dias", etiqueta: "Días de ausencia", tipo: "numero", metrica: true, diasDe: ["fecha", "fechaFin"], auto: true, ayuda: "Días calendario: se calculan solos con las fechas" },
  { clave: "horas", etiqueta: "Tiempo ausente", tipo: "numero", metrica: true, calculo: "horasAusencia", auto: true, formato: "horasMin", detalleHorario: true, ayuda: "Toque para calcularlo en horas y minutos según la jornada (sin almuerzo, domingos ni festivos)" },
];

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
        clave: "ausentismo",
        nombre: "Ausentismo e incapacidades",
        icono: "CalendarX",
        color: "#FF9500",
        porTrabajador: true,
        campos: [
          // La clave "causa" se conserva para no perder los registros ya guardados
          { clave: "causa", etiqueta: "Tipo de ausentismo", tipo: "lista", requerido: true, ancho: true, opciones: TIPOS_AUSENTISMO, colores: "ausentismo" },
          ...CAMPOS_TIEMPO_AUSENCIA,
          { clave: "diagnostico", etiqueta: "Diagnóstico (CIE-10)", tipo: "texto" },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "causa", "dias", "horas"],
      },
      {
        clave: "accidentes",
        nombre: "Accidentes e incidentes",
        icono: "Siren",
        color: "#FF3B30",
        porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha del evento", tipo: "fecha", requerido: true },
          { clave: "hora", etiqueta: "Hora", tipo: "hora" },
          { clave: "tipoEvento", etiqueta: "Tipo de evento", tipo: "lista", requerido: true,
            opciones: ["Accidente de trabajo", "Incidente", "Accidente grave", "Enfermedad laboral", "Accidente mortal"] },
          { clave: "gravedad", etiqueta: "Gravedad", tipo: "lista", opciones: ["Leve", "Grave", "Mortal"] },
          { clave: "lugar", etiqueta: "Lugar", tipo: "texto" },
          { clave: "parteCuerpo", etiqueta: "Parte del cuerpo afectada", tipo: "texto" },
          { clave: "tipoLesion", etiqueta: "Tipo de lesión", tipo: "texto" },
          { clave: "diasIncapacidad", etiqueta: "Días de incapacidad", tipo: "numero", metrica: true },
          { clave: "diasCargados", etiqueta: "Días cargados", tipo: "numero", metrica: true },
          { clave: "reportadoArl", etiqueta: "¿Reportado a la ARL (FURAT)?", tipo: "si_no" },
          { clave: "numeroFurat", etiqueta: "N.º de FURAT", tipo: "texto" },
          { clave: "investigado", etiqueta: "¿Investigado?", tipo: "si_no" },
          { clave: "fechaInvestigacion", etiqueta: "Plazo de investigación (15 días)", tipo: "fecha", alerta: true },
          { clave: "descripcion", etiqueta: "Descripción", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "tipoEvento", "gravedad", "diasIncapacidad"],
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
      // ---------- PRINCIPAL ----------
      {
        clave: "vacaciones", seccion: "principal", nombre: "Vacaciones", icono: "Plane", color: "#34C759", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de inicio", tipo: "fecha", requerido: true },
          { clave: "dias", etiqueta: "Días hábiles de vacaciones", tipo: "numero", requerido: true, metrica: true, ayuda: "Escriba cuántos días hábiles toma: la fecha de finalización y de regreso se calculan solas." },
          { clave: "noLaboraSabado", etiqueta: "No labora los sábados", tipo: "si_no", ayuda: "Actívelo si para este trabajador el sábado no es día hábil." },
          { clave: "diasDescanso", etiqueta: "Días de descanso que no se cuentan", tipo: "fechas", ancho: true, ayuda: "Ej.: 24 o 31 de diciembre si la empresa da ese día libre. Domingos y festivos ya se descuentan solos." },
          { clave: "fechaFin", etiqueta: "Fecha de finalización", tipo: "fecha", requerido: true, calculo: "vacaciones" },
          { clave: "fechaRegreso", etiqueta: "Fecha de regreso", tipo: "fecha", calculo: "vacaciones" },
          { clave: "periodo", etiqueta: "Periodo causado (ej. 2025-2026)", tipo: "texto" },
          { clave: "tipoVacaciones", etiqueta: "Tipo", tipo: "lista", opciones: ["Disfrutadas", "Compensadas en dinero", "Anticipadas", "Colectivas"] },
          { clave: "aprobadoPor", etiqueta: "Aprobado por", tipo: "texto" },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "fechaFin", "dias", "tipoVacaciones"],
      },
      // ---------- MÓDULOS ----------
      {
        clave: "ausencias", nombre: "Control de Ausentismo", icono: "CalendarX", color: "#FF9500", porTrabajador: true,
        campos: [
          { clave: "tipoAusencia", etiqueta: "Tipo de ausentismo", tipo: "lista", requerido: true, ancho: true, opciones: TIPOS_AUSENTISMO, colores: "ausentismo" },
          ...CAMPOS_TIEMPO_AUSENCIA,
          { clave: "diagnostico", etiqueta: "Diagnóstico (CIE-10)", tipo: "texto", ayuda: "Para incapacidades o citas médicas" },
          { clave: "soporte", etiqueta: "¿Presentó soporte?", tipo: "si_no" },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
          // Revisión del permiso (se muestran en el recuadro "Revisión")
          { clave: "revisado", etiqueta: "Revisión", tipo: "si_no", revision: true, formato: "revision" },
          { clave: "revisionSinObs", etiqueta: "Sin observaciones", tipo: "si_no", revision: true },
          { clave: "revisionObs", etiqueta: "Observaciones de la revisión", tipo: "texto", largo: true, revision: true },
          { clave: "revisadoPor", etiqueta: "Revisado por", tipo: "texto", revision: true },
          { clave: "fechaRevision", etiqueta: "Fecha de revisión", tipo: "fecha", revision: true },
        ],
        columnas: ["fecha", "trabajador", "tipoAusencia", "dias", "horas", "revisado"],
      },
      {
        clave: "incapacidades", nombre: "Incapacidades", icono: "ClipboardPlus", color: "#FF3B30", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de inicio", tipo: "fecha", requerido: true },
          { clave: "fechaFin", etiqueta: "Fecha de finalización", tipo: "fecha", requerido: true },
          { clave: "dias", etiqueta: "Días de incapacidad", tipo: "numero", metrica: true, diasDe: ["fecha", "fechaFin"] },
          { clave: "tipoIncapacidad", etiqueta: "Tipo", tipo: "lista", requerido: true,
            opciones: ["Enfermedad general", "Accidente de trabajo", "Enfermedad laboral", "Licencia de maternidad", "Licencia de paternidad", "Accidente de tránsito (SOAT)"] },
          { clave: "prorroga", etiqueta: "¿Es prórroga?", tipo: "si_no" },
          { clave: "diagnostico", etiqueta: "Código diagnóstico (CIE-10)", tipo: "texto" },
          { clave: "descripcionDx", etiqueta: "Descripción del diagnóstico", tipo: "texto" },
          { clave: "numeroIncapacidad", etiqueta: "N.º de incapacidad", tipo: "texto" },
          { clave: "entidad", etiqueta: "Entidad que expide", tipo: "texto" },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "tipoIncapacidad", "diagnostico", "dias"],
      },
      {
        clave: "seguimientoIncapacidades", nombre: "Control de Incapacidades", icono: "ShieldPlus", color: "#AF52DE", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de radicación", tipo: "fecha", requerido: true },
          { clave: "numeroIncapacidad", etiqueta: "N.º de incapacidad", tipo: "texto" },
          { clave: "entidad", etiqueta: "Entidad responsable del pago", tipo: "lista", opciones: ["EPS", "ARL", "Fondo de pensiones", "Empleador"] },
          { clave: "estadoTramite", etiqueta: "Estado del trámite", tipo: "lista", requerido: true, opciones: ["Radicada", "Transcrita", "En revisión", "Aprobada", "Pagada", "Rechazada"] },
          { clave: "diasAcumulados", etiqueta: "Días acumulados (control 180 días)", tipo: "numero" },
          { clave: "valorReconocido", etiqueta: "Valor reconocido", tipo: "numero", metrica: true },
          { clave: "valorPagado", etiqueta: "Valor pagado", tipo: "numero", metrica: true },
          { clave: "fechaPago", etiqueta: "Fecha de pago", tipo: "fecha" },
          { clave: "proximoSeguimiento", etiqueta: "Próximo seguimiento", tipo: "fecha", alerta: true },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "entidad", "estadoTramite", "valorReconocido"],
      },
      {
        clave: "accidentesTrabajo", nombre: "Accidentes de Trabajo", icono: "TriangleAlert", color: "#FF2D55", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha del accidente", tipo: "fecha", requerido: true },
          { clave: "hora", etiqueta: "Hora", tipo: "hora" },
          { clave: "tipoEvento", etiqueta: "Tipo de evento", tipo: "lista", requerido: true, opciones: ["Accidente de trabajo", "Incidente", "Accidente grave", "Accidente mortal"] },
          { clave: "lugar", etiqueta: "Lugar", tipo: "texto" },
          { clave: "parteCuerpo", etiqueta: "Parte del cuerpo afectada", tipo: "texto" },
          { clave: "tipoLesion", etiqueta: "Tipo de lesión", tipo: "texto" },
          { clave: "diasIncapacidad", etiqueta: "Días de incapacidad", tipo: "numero", metrica: true },
          { clave: "reportadoArl", etiqueta: "¿Reportado a la ARL (FURAT)?", tipo: "si_no" },
          { clave: "numeroFurat", etiqueta: "N.º de FURAT", tipo: "texto" },
          { clave: "investigado", etiqueta: "¿Investigado?", tipo: "si_no" },
          { clave: "fechaInvestigacion", etiqueta: "Plazo de investigación", tipo: "fecha", alerta: true },
          { clave: "descripcion", etiqueta: "Descripción", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "tipoEvento", "parteCuerpo", "diasIncapacidad"],
      },
      {
        clave: "citasMedicas", nombre: "Citas Médicas", icono: "Stethoscope", color: "#5AC8FA", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de la cita", tipo: "fecha", requerido: true },
          { clave: "hora", etiqueta: "Hora", tipo: "hora" },
          { clave: "motivo", etiqueta: "Tipo de cita", tipo: "lista", opciones: ["Medicina general", "Especialista", "Control", "Examen diagnóstico", "Odontología", "Urgencias", "Otra"] },
          { clave: "especialidad", etiqueta: "Especialidad", tipo: "texto" },
          { clave: "entidad", etiqueta: "IPS / Entidad", tipo: "texto" },
          { clave: "horasAusencia", etiqueta: "Horas de ausencia", tipo: "numero", metrica: true },
          { clave: "soporte", etiqueta: "¿Presentó soporte?", tipo: "si_no" },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "motivo", "especialidad", "horasAusencia"],
      },
      {
        clave: "terapias", nombre: "Terapias", icono: "HandHeart", color: "#30B0C7", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de inicio", tipo: "fecha", requerido: true },
          { clave: "tipoTerapia", etiqueta: "Tipo de terapia", tipo: "lista", requerido: true, opciones: ["Física", "Ocupacional", "Psicológica", "Respiratoria", "Del lenguaje", "Otra"] },
          { clave: "sesionesOrdenadas", etiqueta: "Sesiones ordenadas", tipo: "numero" },
          { clave: "sesionesRealizadas", etiqueta: "Sesiones realizadas", tipo: "numero", metrica: true },
          { clave: "horario", etiqueta: "Horario", tipo: "texto" },
          { clave: "entidad", etiqueta: "IPS / Entidad", tipo: "texto" },
          { clave: "fechaFin", etiqueta: "Fecha estimada de finalización", tipo: "fecha", alerta: true },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "tipoTerapia", "sesionesRealizadas", "sesionesOrdenadas"],
      },
      {
        clave: "reubicaciones", nombre: "Reubicaciones Laborales", icono: "MoveDiagonal", color: "#5856D6", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de reubicación", tipo: "fecha", requerido: true },
          { clave: "tipoReubicacion", etiqueta: "Tipo", tipo: "lista", requerido: true, opciones: ["Temporal", "Definitiva", "Reintegro con restricciones", "Readaptación del puesto"] },
          { clave: "cargoAnterior", etiqueta: "Cargo anterior", tipo: "texto" },
          { clave: "cargoNuevo", etiqueta: "Nuevo cargo / labor", tipo: "texto" },
          { clave: "motivo", etiqueta: "Motivo", tipo: "texto", largo: true },
          { clave: "recomendaciones", etiqueta: "Recomendaciones médicas", tipo: "texto", largo: true },
          { clave: "fechaRevision", etiqueta: "Fecha de revisión", tipo: "fecha", alerta: true },
          { clave: "estado", etiqueta: "Estado", tipo: "lista", opciones: ["Vigente", "Finalizada"] },
        ],
        columnas: ["fecha", "trabajador", "tipoReubicacion", "cargoNuevo", "estado"],
      },
      {
        clave: "condicionesSalud", nombre: "Condiciones de Salud", icono: "Heart", color: "#FF375F", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de registro", tipo: "fecha", requerido: true },
          { clave: "tipoCondicion", etiqueta: "Tipo", tipo: "lista", requerido: true, opciones: ["Enfermedad crónica", "Enfermedad laboral calificada", "Discapacidad", "Embarazo", "Restricción médica", "Recomendación médica", "Otra"] },
          { clave: "condicion", etiqueta: "Condición / diagnóstico", tipo: "texto" },
          { clave: "restricciones", etiqueta: "Restricciones y recomendaciones", tipo: "texto", largo: true },
          { clave: "requiereSeguimiento", etiqueta: "¿Requiere seguimiento?", tipo: "si_no" },
          { clave: "proximoSeguimiento", etiqueta: "Próximo seguimiento", tipo: "fecha", alerta: true },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "tipoCondicion", "condicion", "proximoSeguimiento"],
      },
      {
        clave: "examenesOcupacionales", nombre: "Exámenes Ocupacionales", icono: "FileHeart", color: "#007AFF", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha del examen", tipo: "fecha", requerido: true },
          { clave: "tipoExamen", etiqueta: "Tipo", tipo: "lista", requerido: true, opciones: ["Ingreso", "Periódico", "Post-incapacidad", "Cambio de cargo", "Retiro"] },
          { clave: "enfasis", etiqueta: "Énfasis / pruebas", tipo: "texto" },
          { clave: "concepto", etiqueta: "Concepto", tipo: "lista", opciones: ["Apto", "Apto con restricciones", "Aplazado", "No apto"] },
          { clave: "restricciones", etiqueta: "Restricciones / recomendaciones", tipo: "texto", largo: true },
          { clave: "ips", etiqueta: "IPS / Médico", tipo: "texto" },
          { clave: "proximoExamen", etiqueta: "Próximo examen", tipo: "fecha", alerta: true },
        ],
        columnas: ["fecha", "trabajador", "tipoExamen", "concepto", "proximoExamen"],
      },
      {
        clave: "dotacion", nombre: "Dotación y EPP", icono: "Package", color: "#FFCC00", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de entrega", tipo: "fecha", requerido: true },
          { clave: "tipoEntrega", etiqueta: "Tipo", tipo: "lista", requerido: true, opciones: ["Dotación (calzado y vestido)", "EPP"] },
          { clave: "elemento", etiqueta: "Elemento", tipo: "texto", requerido: true },
          { clave: "talla", etiqueta: "Talla", tipo: "texto" },
          { clave: "cantidad", etiqueta: "Cantidad", tipo: "numero", metrica: true },
          { clave: "motivo", etiqueta: "Motivo", tipo: "lista", opciones: ["Entrega inicial", "Entrega periódica (ley)", "Reposición", "Deterioro", "Pérdida"] },
          { clave: "proximaEntrega", etiqueta: "Próxima entrega", tipo: "fecha", alerta: true },
        ],
        columnas: ["fecha", "trabajador", "tipoEntrega", "elemento", "cantidad"],
      },
      {
        clave: "induccion", nombre: "Inducción y Reinducción", icono: "ClipboardCheck", color: "#34C759", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "tipo", etiqueta: "Tipo", tipo: "lista", requerido: true, opciones: ["Inducción", "Reinducción"] },
          { clave: "temas", etiqueta: "Temas tratados", tipo: "texto", largo: true },
          { clave: "horas", etiqueta: "Horas", tipo: "numero", metrica: true },
          { clave: "responsable", etiqueta: "Responsable", tipo: "texto" },
          { clave: "evaluacion", etiqueta: "Evaluación (0-100)", tipo: "numero" },
          { clave: "proximaReinduccion", etiqueta: "Próxima reinducción", tipo: "fecha", alerta: true },
        ],
        columnas: ["fecha", "trabajador", "tipo", "horas", "evaluacion"],
      },
      {
        clave: "formacion", nombre: "Capacitaciones", icono: "Presentation", color: "#0A84FF", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "tema", etiqueta: "Tema", tipo: "texto", requerido: true },
          { clave: "tipo", etiqueta: "Tipo", tipo: "lista", opciones: ["Capacitación", "Entrenamiento", "Taller", "Charla", "Curso externo"] },
          { clave: "modalidad", etiqueta: "Modalidad", tipo: "lista", opciones: ["Presencial", "Virtual"] },
          { clave: "horas", etiqueta: "Horas", tipo: "numero", metrica: true },
          { clave: "capacitador", etiqueta: "Capacitador", tipo: "texto" },
          { clave: "asistio", etiqueta: "¿Asistió?", tipo: "si_no" },
          { clave: "calificacion", etiqueta: "Calificación (0-100)", tipo: "numero" },
        ],
        columnas: ["fecha", "trabajador", "tema", "horas", "calificacion"],
      },
      {
        clave: "copasst", nombre: "COPASST y Convivencia", icono: "ShieldCheck", color: "#64D2FF", porTrabajador: false,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "comite", etiqueta: "Comité", tipo: "lista", requerido: true, opciones: ["COPASST", "Comité de Convivencia Laboral", "Brigada de emergencias", "Vigía SST"] },
          { clave: "tipoActividad", etiqueta: "Actividad", tipo: "lista", opciones: ["Reunión ordinaria", "Reunión extraordinaria", "Elección / conformación", "Inspección", "Queja recibida", "Capacitación"] },
          { clave: "tema", etiqueta: "Tema", tipo: "texto" },
          { clave: "asistentes", etiqueta: "N.º de asistentes", tipo: "numero", metrica: true },
          { clave: "compromisos", etiqueta: "Compromisos", tipo: "texto", largo: true },
          { clave: "estado", etiqueta: "Estado", tipo: "lista", opciones: ["Abierto", "En proceso", "Cerrado"] },
          { clave: "fechaCompromiso", etiqueta: "Fecha de compromiso", tipo: "fecha", alerta: true },
        ],
        columnas: ["fecha", "comite", "tipoActividad", "tema", "estado"],
      },
      {
        clave: "observaciones", nombre: "Observaciones", icono: "NotebookPen", color: "#8E8E93", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "tipo", etiqueta: "Tipo", tipo: "lista", requerido: true, opciones: ["Felicitación", "Observación general", "Llamado de atención verbal", "Seguimiento", "Novedad"] },
          { clave: "descripcion", etiqueta: "Descripción", tipo: "texto", largo: true, requerido: true },
          { clave: "registradoPor", etiqueta: "Registrado por", tipo: "texto" },
        ],
        columnas: ["fecha", "trabajador", "tipo", "descripcion"],
      },
      // ---------- ADMINISTRACIÓN ----------
      {
        clave: "disciplinarios", seccion: "administracion", nombre: "Procesos Disciplinarios", icono: "Scale", color: "#FF3B30", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de la falta", tipo: "fecha", requerido: true },
          { clave: "falta", etiqueta: "Descripción de la falta", tipo: "texto", largo: true, requerido: true },
          { clave: "tipoFalta", etiqueta: "Calificación", tipo: "lista", opciones: ["Leve", "Grave", "Gravísima"] },
          { clave: "etapa", etiqueta: "Etapa", tipo: "lista", opciones: ["Citación a descargos", "Diligencia de descargos", "Decisión", "Apelación", "Cerrado"] },
          { clave: "fechaDescargos", etiqueta: "Fecha de descargos", tipo: "fecha", alerta: true },
          { clave: "sancion", etiqueta: "Sanción", tipo: "lista", opciones: ["Ninguna", "Llamado de atención escrito", "Suspensión", "Terminación con justa causa"] },
          { clave: "diasSuspension", etiqueta: "Días de suspensión", tipo: "numero", metrica: true },
          { clave: "estado", etiqueta: "Estado", tipo: "lista", opciones: ["Abierto", "Cerrado"] },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "tipoFalta", "etapa", "sancion"],
      },
      {
        clave: "prestaciones", seccion: "administracion", nombre: "Prestaciones Sociales", icono: "Wallet", color: "#34C759", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "concepto", etiqueta: "Concepto", tipo: "lista", requerido: true, opciones: ["Prima de servicios", "Cesantías", "Intereses a las cesantías", "Vacaciones", "Liquidación final", "Otro"] },
          { clave: "periodo", etiqueta: "Periodo", tipo: "texto" },
          { clave: "valor", etiqueta: "Valor", tipo: "numero", metrica: true },
          { clave: "fondo", etiqueta: "Fondo / medio de pago", tipo: "texto" },
          { clave: "estado", etiqueta: "Estado", tipo: "lista", opciones: ["Pendiente", "Pagado"] },
          { clave: "fechaLimite", etiqueta: "Fecha límite de pago", tipo: "fecha", alerta: true },
        ],
        columnas: ["fecha", "trabajador", "concepto", "valor", "estado"],
      },
      {
        clave: "horasExtras", seccion: "administracion", nombre: "Horas Extras", icono: "Timer", color: "#FF9500", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "tipoHora", etiqueta: "Tipo", tipo: "lista", requerido: true,
            opciones: ["Extra diurna (25 %)", "Extra nocturna (75 %)", "Recargo nocturno (35 %)", "Dominical o festivo (75 %)", "Extra dominical diurna (100 %)", "Extra dominical nocturna (150 %)"] },
          { clave: "horaInicio", etiqueta: "Hora de inicio", tipo: "hora" },
          { clave: "horaFin", etiqueta: "Hora de fin", tipo: "hora" },
          { clave: "cantidad", etiqueta: "Cantidad de horas", tipo: "numero", metrica: true, horasDe: ["horaInicio", "horaFin"] },
          { clave: "autorizadoPor", etiqueta: "Autorizado por", tipo: "texto" },
          { clave: "motivo", etiqueta: "Motivo", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "tipoHora", "cantidad", "autorizadoPor"],
      },
      {
        clave: "seguridadSocial", seccion: "administracion", nombre: "Seguridad Social", icono: "ShieldHalf", color: "#5E5CE6", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
          { clave: "novedad", etiqueta: "Novedad", tipo: "lista", requerido: true, opciones: ["Afiliación", "Retiro", "Traslado de EPS", "Traslado de pensión", "Cambio de nivel de riesgo ARL", "Afiliación de beneficiarios", "Pago PILA"] },
          { clave: "entidad", etiqueta: "Entidad", tipo: "texto" },
          { clave: "numeroRadicado", etiqueta: "N.º de radicado", tipo: "texto" },
          { clave: "valor", etiqueta: "Valor", tipo: "numero", metrica: true },
          { clave: "estado", etiqueta: "Estado", tipo: "lista", opciones: ["En trámite", "Aprobada", "Rechazada"] },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "novedad", "entidad", "estado"],
      },
      {
        clave: "contratos", seccion: "administracion", nombre: "Contratos", icono: "FilePen", color: "#0A5CC2", porTrabajador: true,
        campos: [
          { clave: "fecha", etiqueta: "Fecha de inicio", tipo: "fecha", requerido: true },
          { clave: "tipoContrato", etiqueta: "Tipo de contrato", tipo: "lista", requerido: true, opciones: ["Término indefinido", "Término fijo", "Obra o labor", "Aprendizaje", "Prestación de servicios"] },
          { clave: "cargo", etiqueta: "Cargo", tipo: "texto" },
          { clave: "salario", etiqueta: "Salario", tipo: "numero" },
          { clave: "fechaFin", etiqueta: "Fecha de terminación", tipo: "fecha", alerta: true },
          { clave: "prorroga", etiqueta: "Prórroga", tipo: "lista", opciones: ["Ninguna", "Primera", "Segunda", "Tercera", "Automática anual"] },
          { clave: "preaviso", etiqueta: "¿Se envió preaviso (30 días)?", tipo: "si_no" },
          { clave: "estado", etiqueta: "Estado", tipo: "lista", opciones: ["Vigente", "Renovado", "Terminado"] },
          { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto", largo: true },
        ],
        columnas: ["fecha", "trabajador", "tipoContrato", "fechaFin", "estado"],
      },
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
  { grupo: "Jornada laboral", campos: [
    { clave: "jornadaEntrada", etiqueta: "Hora de ingreso", tipo: "hora" },
    { clave: "jornadaSalida", etiqueta: "Hora de salida", tipo: "hora" },
    { clave: "almuerzoInicio", etiqueta: "Inicio del almuerzo", tipo: "hora" },
    { clave: "almuerzoFin", etiqueta: "Fin del almuerzo", tipo: "hora" },
  ]},
  { grupo: "Perfil sociodemográfico", campos: [
    { clave: "estadoCivil", etiqueta: "Estado civil", tipo: "lista", opciones: ["Soltero(a)", "Casado(a)", "Unión libre", "Separado(a)", "Viudo(a)"] },
    { clave: "escolaridad", etiqueta: "Nivel de escolaridad", tipo: "lista", opciones: ["Primaria", "Bachiller", "Técnico", "Tecnólogo", "Profesional", "Especialización", "Maestría o más"] },
    { clave: "estrato", etiqueta: "Estrato", tipo: "lista", opciones: ["1", "2", "3", "4", "5", "6"] },
    { clave: "tipoVivienda", etiqueta: "Vivienda", tipo: "lista", opciones: ["Propia", "Arrendada", "Familiar"] },
    { clave: "personasACargo", etiqueta: "Personas a cargo", tipo: "numero" },
    { clave: "municipio", etiqueta: "Municipio de residencia", tipo: "texto" },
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

// Sección del menú de cada submódulo
export const seccionDe = (s) => s.seccion || "modulos";

// =====================================================================
//  SISTEMA INTEGRADO: SST + TALENTO HUMANO
//  SG-SST y Recursos Humanos se presentan como un solo sistema. Los datos
//  se siguen guardando con su módulo de origen ("sgsst" o "rrhh"), así no
//  cambian los permisos de las empresas ni las reglas de la nube.
//  Los módulos que estaban repetidos en los dos se unen en uno solo:
//  sus registros se ven juntos y se usan los campos más completos.
// =====================================================================
const FUSIONES = [
  // principal (origen, clave) ← repetido (origen, clave, campos equivalentes: principal ← repetido)
  { p: ["rrhh", "ausencias"], s: ["sgsst", "ausentismo"], campos: { tipoAusencia: "causa" } },
  { p: ["sgsst", "accidentes"], s: ["rrhh", "accidentesTrabajo"], nombre: "Accidentes e incidentes de trabajo" },
  { p: ["rrhh", "formacion"], s: ["sgsst", "capacitaciones"], campos: { tipo: "tipoCapacitacion" }, nombre: "Capacitaciones y formación" },
  { p: ["rrhh", "examenesOcupacionales"], s: ["sgsst", "examenes"], nombre: "Exámenes médicos ocupacionales" },
  { p: ["rrhh", "dotacion"], s: ["sgsst", "epp"], campos: { proximaEntrega: "proximaReposicion" }, nombre: "Dotación y EPP" },
];
const GRUPOS_INTEGRADO = [
  { titulo: "Ausentismo y salud", subs: ["ausencias", "incapacidades", "seguimientoIncapacidades", "citasMedicas", "terapias", "reubicaciones", "condicionesSalud", "examenesOcupacionales"] },
  { titulo: "Seguridad y salud en el trabajo", subs: ["accidentes", "peligros", "inspecciones", "planTrabajo", "acciones", "dotacion", "copasst"] },
  { titulo: "Formación y desarrollo", subs: ["formacion", "induccion", "observaciones"] },
];

function crearIntegrado() {
  const base = (o, c) => MODULOS.find((m) => m.clave === o).submodulos.find((x) => x.clave === c);
  const repetidos = new Set(FUSIONES.map((f) => f.s[1]));
  const subs = [];
  const agregar = (origen, x) => {
    if (repetidos.has(x.clave) || subs.some((y) => y.clave === x.clave)) return;
    const f = FUSIONES.find((z) => z.p[1] === x.clave);
    const grupo = GRUPOS_INTEGRADO.find((g) => g.subs.includes(x.clave))?.titulo;
    subs.push({ ...x, origen, grupo, ...(f ? { nombre: f.nombre || x.nombre, fusion: { origen: f.s[0], clave: f.s[1], campos: f.campos || {} } } : {}) });
  };
  // Orden: principal, luego los grupos y por último administración
  for (const m of ["rrhh", "sgsst"]) for (const x of MODULOS.find((y) => y.clave === m).submodulos) if (seccionDe(x) === "principal") agregar(m, x);
  for (const g of GRUPOS_INTEGRADO) for (const c of g.subs) { const o = MODULOS.find((m) => m.submodulos.some((x) => x.clave === c))?.clave; if (o) agregar(o, base(o, c)); }
  for (const m of ["rrhh", "sgsst"]) for (const x of MODULOS.find((y) => y.clave === m).submodulos) agregar(m, x);
  return {
    clave: "sst",
    nombre: "SST y Talento Humano",
    nombreLargo: "Sistema integrado de Seguridad y Salud en el Trabajo y Gestión del Talento Humano",
    norma: "Decreto 1072 de 2015 · Resolución 0312 de 2019 · Código Sustantivo del Trabajo",
    color: "#0A5CC2",
    icono: "ShieldCheck",
    incluye: ["sgsst", "rrhh"],
    submodulos: subs,
  };
}

// Sistemas que se muestran al usuario (el integrado y el PESV)
export const SISTEMA_INTEGRADO = crearIntegrado();
export const SISTEMAS = [
  SISTEMA_INTEGRADO,
  ...MODULOS.filter((m) => !SISTEMA_INTEGRADO.incluye.includes(m.clave)).map((m) => ({ ...m, incluye: [m.clave], submodulos: m.submodulos.map((x) => ({ ...x, origen: m.clave })) })),
];
// Sistema que muestra un módulo de datos (ej. "rrhh" → integrado)
export const sistemaDe = (clave) => SISTEMAS.find((s) => s.clave === clave || s.incluye.includes(clave));
// Clave del submódulo con que aparece en el sistema (los repetidos llevan al principal)
export const subVisible = (sub) => FUSIONES.find((f) => f.s[1] === sub)?.p[1] || sub;
// ¿El registro pertenece a este sistema?
export const enSistema = (r, mod) => (sistemaDe(mod)?.incluye || [mod]).includes(r.modulo);
// Tipos de registro que muestra un submódulo (el suyo y el del módulo repetido)
export const tiposDe = (s) => (s?.fusion ? [s.clave, s.fusion.clave] : [s?.clave]);
// Registro del módulo repetido visto con los campos del principal (solo para mostrar)
export function vistaRegistro(s, r) {
  if (!s?.fusion || r.tipo !== s.fusion.clave) return r;
  const datos = { ...r.datos };
  for (const [p, o] of Object.entries(s.fusion.campos)) if (datos[p] === undefined) datos[p] = datos[o];
  return { ...r, datos };
}

// Con qué formulario y en qué módulo se abre un registro:
// - uno guardado se abre con el formulario de su propio módulo (SG-SST o RRHH);
// - uno nuevo se guarda en el módulo de origen del submódulo, o en el repetido si la empresa solo tiene ese.
export function destinoRegistro(mod, s, registro, puedeVer) {
  if (registro) return { modulo: registro.modulo || s.origen || mod, sub: getSubmodulo(registro.modulo, registro.tipo) || s };
  if (s.origen && s.fusion && !puedeVer(s.origen, s.clave) && puedeVer(s.fusion.origen, s.fusion.clave)) return { modulo: s.fusion.origen, sub: getSubmodulo(s.fusion.origen, s.fusion.clave) };
  return { modulo: s.origen || mod, sub: s };
}

export const getModulo = (clave) => MODULOS.find((m) => m.clave === clave) || SISTEMAS.find((m) => m.clave === clave);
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
