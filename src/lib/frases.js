// =====================================================================
//  FRASES MOTIVACIONALES
//  Se muestra una al azar al iniciar sesión (bienvenida) y otra al
//  cerrarla (despedida). Puede agregar o cambiar frases en estas listas.
// =====================================================================

export const FRASES_BIENVENIDA = [
  "La seguridad no es un trámite: es la forma en que cuidamos a cada persona que llega a trabajar.",
  "Cada registro que hoy diligencia es una decisión que protege una vida.",
  "Un equipo que se cuida es un equipo que crece. ¡Hagamos de hoy un gran día!",
  "La prevención empieza con una buena actitud y se demuestra con acciones.",
  "Las grandes empresas se construyen con personas sanas, seguras y motivadas.",
  "Hoy es una nueva oportunidad para mejorar un proceso y cuidar a alguien.",
  "La gestión que usted hace hoy es la tranquilidad de muchas familias mañana.",
  "La excelencia no es un acto aislado: es el hábito de hacer bien las cosas todos los días.",
  "Trabajar seguro no es opcional: es la mejor manera de volver a casa.",
  "Pequeñas mejoras diarias logran grandes resultados. ¡Manos a la obra!",
  "El talento humano es el corazón de la empresa. Gracias por cuidarlo.",
  "En la vía y en el trabajo, la prevención es el camino más corto para llegar bien.",
];

export const FRASES_DESPEDIDA = [
  "Gracias por su compromiso. Lo que hizo hoy marca la diferencia.",
  "Descanse: el cuidado de los demás también empieza por cuidarse a uno mismo.",
  "Un día más de trabajo bien hecho. ¡Llegue seguro a casa!",
  "La constancia de hoy es el éxito de mañana. ¡Hasta pronto!",
  "Gracias por construir lugares de trabajo más seguros y humanos.",
  "Desconéctese, disfrute a los suyos y vuelva con nuevas energías.",
  "Cada tarea cumplida suma a una cultura de prevención. ¡Bien hecho!",
  "Su esfuerzo de hoy protege a muchas personas. ¡Que tenga un excelente descanso!",
  "Maneje con prudencia: alguien lo espera en casa.",
  "Cerrar el día con orden es empezar el siguiente con ventaja. ¡Hasta luego!",
];

export const fraseAlAzar = (lista) => lista[Math.floor(Math.random() * lista.length)];

export function saludoDelDia(fecha = new Date()) {
  const h = fecha.getHours();
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}
