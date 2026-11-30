/**
 * Qué interruptor tapa cada lugar de la app (spec 002, «Catálogo inicial de funcionalidades»). Las claves son las del
 * catálogo del backend; acá solo se dice cuál le toca a cada sección o conversación, para que las pantallas no
 * repitan el texto de la clave. La fase 1 tapa en la interfaz lo crítico; el resto lo protege el servidor con su 503.
 */
export const CLAVES = {
  ia: 'ia',
  iaChat: 'ia.chat',
  iaVoz: 'ia.voz',
  iaPropuestas: 'ia.propuestas',
  /* El análisis 80/20 con IA de «Tu 80/20» (spec 031): se apaga aparte de SER y las cifras se siguen viendo. */
  iaAnalisis: 'ia.analisis',
  chat: 'chat',
  chatAudio: 'chat.audio',
  chatFotos: 'chat.fotos',
  muro: 'muro',
  muroPublicar: 'muro.publicar',
  muroComentarios: 'muro.comentarios',
  muroReacciones: 'muro.reacciones',
  /* Denunciar y bloquear (spec 061): se esconden si el servidor no los ofrece; el servidor tiene su 503 aparte. */
  /* Un solo interruptor del servidor tapa denunciar, bloquear y la bandeja (`muro.denuncias`); las normas se piden según `exigidas` y `borrador` de `GET /community/rules` (el interruptor `muro.normas` lo lee el servidor). */
  comunidadDenuncias: 'muro.denuncias',
  comunidadBloqueos: 'muro.denuncias',
  habitos: 'habitos',
  /* «Correr con GPS» en «Kilómetros diarios» (spec 042, hija de `habitos.km`): se esconde o avisa mantenimiento; una carrera en la cola espera. */
  habitosKmCarreras: 'habitos.km.carreras',
  /* Rocas y objetivos (las acciones del día). También tapa «Cierra tu día», que desde la spec 033 vive en Plan. */
  plan: 'plan',
  /* Plan como ruta de niveles (spec 058): hija de `plan`, nace apagada. Prendida y disponible, Plan se dibuja como ruta; si no, como siempre. */
  planRuta: 'plan.ruta',
  eventos: 'eventos',
  eventosGestion: 'eventos.gestion',
  cursos: 'cursos',
  ranking: 'ranking',
  semaforo: 'semaforo',
  evidencias: 'evidencias',
  caja: 'caja',
  /* «Mi ingreso» de la persona y los pagos de su ficha en Administración (spec 032). Soporte TI la apaga; la fila de Yo se esconde y la pantalla avisa mantenimiento. */
  pagos: 'pagos',
  emergencia: 'emergencia',
  cuentaEliminar: 'cuenta.eliminar',
  /* Yo → «WhatsApp» confirmado con un código (spec 051): se esconde si el servidor no lo ofrece. */
  cuentaWhatsapp: 'cuenta.whatsapp',
  notificaciones: 'notificaciones',
  perfil: 'perfil',
  /* El Código Renaser en las fichas del mentor, la guía y el líder (spec 034): nace apagado para ellos y se esconde. */
  radarFichas: 'radar.fichas',
  mentorMiGrupo: 'mentor.mi_grupo',
  lider: 'lider',
  tickets: 'tickets',
  admin: 'admin',
  adminSolicitudes: 'admin.solicitudes',
  adminEquipo: 'admin.equipo',
  adminGrupos: 'admin.grupos',
  adminPersonas: 'admin.personas',
  adminHabitos: 'admin.habitos',
  adminBienvenida: 'admin.bienvenida',
  adminFases: 'admin.fases',
} as const;

/**
 * La clave de cada sección de Comunidad. Tribu es el chat (la lista de conversaciones); Testimonios no tiene
 * interruptor (todavía no hay datos detrás).
 */
const CLAVE_DE_LA_SECCION: Readonly<Record<string, string>> = {
  muro: CLAVES.muro,
  eventos: CLAVES.eventos,
  classroom: CLAVES.cursos,
  tribu: CLAVES.chat,
  ranking: CLAVES.ranking,
};

export function claveDeLaSeccionDeComunidad(seccion: string): string | null {
  return CLAVE_DE_LA_SECCION[seccion] ?? null;
}

/**
 * La clave de una conversación según su tipo (los cajones de `ChatConversation['type']`): el grupo con el mentor es
 * `chat.grupos`, la comunidad `chat.global`, el soporte `chat.soporte` y un 1 a 1 `chat.directos`. Un tipo que la app
 * no conoce cae en `chat` (si el chat entero está apagado, igual se ve el aviso).
 */
const CLAVE_DE_LA_CONVERSACION: Readonly<Record<string, string>> = {
  celula: 'chat.grupos',
  global: 'chat.global',
  soporte: 'chat.soporte',
  direct: 'chat.directos',
};

export function claveDeLaConversacion(tipo: string | null | undefined): string {
  return (tipo && CLAVE_DE_LA_CONVERSACION[tipo]) || CLAVES.chat;
}
