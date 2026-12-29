// SOLO tipos; el módulo se carga con `require` dentro de `notificaciones()`. Ver `pushNativo.ts`.
import type * as TipoNotificaciones from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { alarmKit } from '../../alarmas/pantalla/iphone/moduloDeAlarmKit';

import { rutaDelMensajeDeChat } from '../../chat/avisos/avisoDeChat';
import { pantallaCompleta } from '../../alarmas/pantalla/pantallaCompleta';
import { dejarPendiente } from '../../alarmas/pendienteDeRegistrar';
import { destinoDeRuta, type DestinoDeAviso } from '../api/avisosApi';
import { aprendizDelAviso, nombreDelTituloDelAviso, queSePidioEnElAviso, registrarLaCategoriaDeRojo } from './avisoDeRojo';
import { HAY_PUSH_NATIVO } from './pushNativo';

/**
 * Qué hacer cuando alguien toca un aviso de acompañamiento (RF-25).
 *
 * El backend manda la ruta en el payload: `data.route` =
 * `/mentor/groups/{grupoId}/learners/{alumnoId}` (`AvisoDeAcompanamientoEvent.rutaApp()`). El push
 * **no lleva datos personales** —ni nombres, ni métricas—: solo los identificadores necesarios
 * para ir a buscar el detalle. Una bandeja de notificaciones es visible en la pantalla bloqueada.
 *
 * ## Por qué una ruta pendiente y no una navegación directa
 *
 * Las vistas del mentor no son rutas del navegador: son estado dentro de `HoyScreen`
 * (`vistaMentor`), igual que el Mapa. Convertirlas en rutas para esto significaría rehacer la
 * navegación de las cinco pestañas, que la regla 1 de .arnes/AGENTS.md prohíbe tocar. Así que el toque deja una
 * ruta *pendiente* y la pantalla la consume cuando está montada y con sesión.
 *
 * El efecto de fondo es el que hace falta igual: el aviso puede llegar con la app cerrada, con la
 * sesión vencida o después de una rotación. En los tres casos la ruta espera, y quien decide si
 * se abre es el servidor cuando la pantalla pide los datos —un exmentor recibe 403 y ve el
 * mensaje, no el expediente—. La ruta del push nunca es una autorización.
 *
 * ## Dos clases de destino (2026-09-25)
 *
 * Desde el semáforo (D-168) hay un segundo aviso: el del sábado, con ruta `/semaforo`, que le
 * llega a TODA persona medida, no solo al mentor. Los dos destinos comparten este único lugar de
 * espera, pero cada pantalla consume **solo el suyo** (`consumirRutaPendiente(tipo)`): si no, la
 * escucha del mentor se tragaría un `/semaforo` y ese aviso no abriría nada.
 *
 * Después se sumaron los otros dos resúmenes del sábado (contrato §1.2 y §4.5):
 * `/mentor/groups/{g}/semaforo` (`semaforoGrupo`, el mentor) y `/semaforo/grupos`
 * (`semaforoGrupos`, líder de mentores y administración). Misma regla: cuatro clases, un solo
 * lugar de espera, y cada escucha se lleva solo la suya.
 */

let pendiente: DestinoDeAviso | null = null;
/** Cuándo se anotó la última ruta de un aviso, del widget o de un enlace (spec 063 FR-004: la Bienvenida de Hoy no sale encima). */
let anotadaEn: number | null = null;

export function momentoDeLaUltimaRutaDeAviso(): number | null {
  return anotadaEn;
}
const oyentes = new Set<(ruta: DestinoDeAviso) => void>();

/**
 * Deja esperando el destino de la ruta de un aviso y avisa a quien esté escuchando. `false` si la
 * ruta no es de las que esta versión sabe abrir: no se anota nada y el toque solo abre la app.
 */
export function anotarRutaDeAviso(ruta: unknown): boolean {
  const destino = destinoDeRuta(ruta);
  if (!destino) return false;
  pendiente = destino;
  anotadaEn = Date.now();
  oyentes.forEach(oyente => oyente(destino));
  return true;
}

/**
 * Vuelve a dejar esperando un destino que ya se había consumido (spec 024): el aviso de un chat de OTRA formación cambia primero la
 * formación activa del personal —lo que arma de nuevo las pestañas— y recién después se puede abrir. Se anota de nuevo con lo que ya
 * se sabe (por ejemplo, la línea «Cambiamos a Diplomado Renaser.») y avisa a quien escucha, igual que un toque nuevo.
 */
export function anotarDestinoDeAviso(destino: DestinoDeAviso): void {
  pendiente = destino;
  oyentes.forEach(oyente => oyente(destino));
}

/**
 * Se suscribe a las aperturas. Entrega de inmediato la que ya estuviera esperando: la pantalla
 * puede montarse *después* del toque —es lo normal en un arranque en frío— y sin esto ese primer
 * aviso se perdería en silencio.
 */
export function alAbrirAviso(oyente: (ruta: DestinoDeAviso) => void): () => void {
  oyentes.add(oyente);
  if (pendiente) oyente(pendiente);
  return () => { oyentes.delete(oyente); };
}

/**
 * La consume quien la atendió. Sin esto, volver atrás reabriría la misma ficha para siempre.
 *
 * Solo si es de la clase que se pide: una ruta de otra clase se deja esperando para su pantalla.
 */
export function consumirRutaPendiente<T extends DestinoDeAviso['tipo']>(
  tipo: T,
): Extract<DestinoDeAviso, { tipo: T }> | null {
  if (!pendiente || pendiente.tipo !== tipo) return null;
  const ruta = pendiente as Extract<DestinoDeAviso, { tipo: T }>;
  pendiente = null;
  return ruta;
}

/** Lo que está esperando, sin consumirlo. */
export function verRutaPendiente(): DestinoDeAviso | null {
  return pendiente;
}

/**
 * Se descarta lo que quedara esperando. Se llama al cerrar sesión: la ruta la generó un aviso
 * para *esa* persona, y aplicarla después de que entre otra en el mismo teléfono abriría la ficha
 * de un alumno ajeno. El servidor respondería 403, pero el intento no debería ni ocurrir.
 */
export function olvidarRutaPendiente(): void {
  pendiente = null;
}

let modulo: typeof TipoNotificaciones | null = null;

function notificaciones(): typeof TipoNotificaciones | null {
  if (!HAY_PUSH_NATIVO) return null;
  if (modulo === null) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    modulo = require('expo-notifications') as typeof TipoNotificaciones;
  }
  return modulo;
}

interface PantallaDelAviso {
  nombre?: unknown;
  claves?: unknown;
  ruta?: unknown;
}

/** Issue #363: apagar la alarma no es cumplir. Queda el aviso callado de lo que falta registrar. */
function dejarElPendiente(pantalla: PantallaDelAviso | undefined): void {
  const { nombre, claves, ruta } = pantalla ?? {};
  if (typeof nombre !== 'string' || typeof ruta !== 'string' || !Array.isArray(claves)) return;
  void dejarPendiente(claves.filter((c): c is string => typeof c === 'string'), nombre, ruta);
}

/** Ya atendidas, para no reabrir la misma. Ver el comentario del arranque en frío. */
const atendidas = new Set<string>();

function atender(respuesta: TipoNotificaciones.NotificationResponse | null): void {
  if (!respuesta) return;
  const id = respuesta.notification.request.identifier;
  // Con la fecha: el aviso diario de un hábito repite identificador, y el de mañana también se atiende.
  const unaEntrega = `${id}|${respuesta.notification.date}`;
  if (atendidas.has(unaEntrega)) return;
  atendidas.add(unaEntrega);

  const datos = respuesta.notification.request.content.data as { route?: unknown; pantalla?: PantallaDelAviso } | null;
  if (queSePidioEnElAviso(respuesta.actionIdentifier) === 'escribir' && escribirleDesdeElAviso(datos, respuesta.notification.request.content.title)) return;
  // Spec 062: apagada deslizando, va al registro (o a Entrenar si eran varios); tocada como notificación, como siempre.
  const apagada = !!datos?.pantalla && pantallaCompleta.seApagoDeslizando(id);
  anotarRutaDeAviso(apagada ? datos?.pantalla?.ruta : datos?.route);
  if (apagada) dejarElPendiente(datos?.pantalla);
  atenderLasRepeticionesDelHabito(datos?.route, respuesta.notification.date);
  atenderLasRepeticionesDeObjetivos(datos, respuesta.notification.date);
}

/**
 * Spec 057 FR-035: el botón «Escribirle» del aviso de rojo abre el chat 1 a 1 con ese aprendiz (el mismo camino del ícono de chat).
 * El chat se abre con el nombre del título del push («<Nombre> está en rojo hoy»). Devuelve `true` si lo atiende. Si no hay a quién (sin `aprendizId` ni ruta) devuelve `false` y el toque abre la ficha como siempre;
 * si el chat no se pudo abrir (sin sesión, sin red) también se abre la ficha: el mentor nunca se queda sin respuesta. Se carga acá
 * adentro para no arrastrar el chat y la navegación al contexto de sesión (ciclo de importaciones).
 */
function escribirleDesdeElAviso(datos: { route?: unknown } | null, titulo?: unknown): boolean {
  const aprendizId = aprendizDelAviso(datos, (destinoDeRuta(datos?.route) as { alumnoId?: string } | null)?.alumnoId ?? null);
  if (!aprendizId) return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { abrirElChatConElAprendiz } = require('../hooks/useEscribirleAlAprendiz') as typeof import('../hooks/useEscribirleAlAprendiz');
    abrirElChatConElAprendiz(aprendizId, nombreDelTituloDelAviso(titulo)).catch(() => {
      anotarRutaDeAviso(datos?.route);
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Spec 009 («Repetir si no la atiendo»): tocar CUALQUIER alarma de un hábito es atenderlo, y sus repeticiones de hoy
 * dejan de sonar. El módulo se carga acá adentro, no arriba: arrastra las alarmas locales y este archivo lo importa
 * el contexto de sesión. Un fallo no puede romper la apertura del aviso, que es lo que importa.
 */
function atenderLasRepeticionesDelHabito(ruta: unknown, entregadaEnMs: unknown): void {
  if (typeof ruta !== 'string' || !ruta.startsWith('/habitos/')) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { atenderLaAlarmaDeUnHabito } = require('../../habits/notificaciones/repeticiones') as typeof import('../../habits/notificaciones/repeticiones');
    void atenderLaAlarmaDeUnHabito(ruta, entregadaEnMs).catch(() => undefined);
  } catch {
    // Sin esto el aviso se abre igual; las repeticiones de hoy sonarían, que es lo mismo que antes de la spec.
  }
}

/**
 * Spec 010 («Repetir si no la atiendo» en las acciones de los objetivos): tocar la alarma de una acción, o el recordatorio
 * diario, es atenderlos, y sus repeticiones de hoy dejan de sonar. Solo las alarmas cuya combinación repite llevan la acción
 * (`rocaId`) o `diario` en sus datos. Mismo cuidado que arriba: se carga acá adentro y un fallo no rompe la apertura.
 */
function atenderLasRepeticionesDeObjetivos(datos: unknown, entregadaEnMs: unknown): void {
  const d = datos as { rocaId?: unknown; diario?: unknown } | null;
  if (!d || (typeof d.rocaId !== 'string' && d.diario !== true)) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { atenderLaAlarmaDeObjetivos } = require('../../objetivos/notificaciones/repeticionesDeAcciones') as typeof import('../../objetivos/notificaciones/repeticionesDeAcciones');
    void atenderLaAlarmaDeObjetivos(datos, entregadaEnMs).catch(() => undefined);
  } catch {
    // Sin esto el aviso se abre igual; las repeticiones de hoy sonarían, que es lo mismo que sin «Repetir».
  }
}

/**
 * Empieza a escuchar. Cubre los dos caminos, que son distintos:
 *
 * - **App viva** (en primer plano o en segundo): llega por el listener.
 * - **App cerrada**: el toque la abre y el listener todavía no existía cuando ocurrió;
 *   `getLastNotificationResponseAsync()` es la única forma de enterarse.
 *
 * El segundo devuelve la última respuesta aunque ya se haya atendido en un arranque anterior —de
 * ahí el conjunto `atendidas`, que impide que el mismo toque reabra la ficha cada vez que la
 * persona vuelve a abrir la app.
 */
export function escucharAperturaDeAviso(): () => void {
  if (Platform.OS === 'web') return escucharEnLaWeb();
  const N = notificaciones();
  if (!N) return () => {};

  registrarLaCategoriaDeRojo(N);
  const suscripcion = N.addNotificationResponseReceivedListener(atender);
  void N.getLastNotificationResponseAsync().then(atender).catch(() => {});
  const dejarLasAlarmas = escucharAlarmasDeIphone();
  return () => {
    suscripcion.remove();
    dejarLasAlarmas();
  };
}

/**
 * Spec 062 FR-021: apagar una alarma de AlarmKit no da una respuesta de notificación; el teléfono deja anotada la ruta.
 * Se lee al abrir, cuando el módulo avisa y al volver a primer plano (la acción de iOS puede correr después).
 */
function escucharAlarmasDeIphone(): () => void {
  const nativo = alarmKit();
  if (!nativo) return () => {};
  const tomar = () => {
    const apertura = nativo.tomarAperturaDeAlarma();
    if (!apertura) return;
    anotarRutaDeAviso(apertura.ruta);
    for (const clave of apertura.claves) {
      const [tipo, id] = clave.split(':');
      if (tipo === 'habito') atenderLasRepeticionesDelHabito(`/habitos/${id}`, apertura.cuandoMs);
      else atenderLasRepeticionesDeObjetivos({ rocaId: id }, apertura.cuandoMs);
    }
  };
  tomar();
  const aviso = nativo.addListener('alAbrirDesdeAlarma', tomar);
  const estado = AppState.addEventListener('change', siguiente => {
    if (siguiente === 'active') tomar();
  });
  return () => {
    aviso.remove();
    estado.remove();
  };
}

/**
 * En la web (D-218, 2026-09-28, pedido del dueño): tocar el push abre lo mismo que en el teléfono.
 *
 * El service worker (`public/renaser-push-sw.js`) tiene dos caminos:
 * - **Con una ventana abierta**, la enfoca y le manda `{ tipo: 'renaser-abrir-aviso', ruta }`.
 * - **Sin ventana**, abre una nueva en la ruta del aviso (`/habitos/…`); Vercel la sirve con
 *   `index.html` y acá se lee de la barra de direcciones, y se limpia para que recargar no la repita.
 */
export const MENSAJE_DEL_SERVICE_WORKER = 'renaser-abrir-aviso';

/** La ruta de un mensaje del service worker, o `null` si el mensaje no es de un aviso. Pura. */
export function rutaDelMensajeDelServiceWorker(datos: unknown): string | null {
  const d = datos as { tipo?: unknown; ruta?: unknown } | null;
  return d && d.tipo === MENSAJE_DEL_SERVICE_WORKER && typeof d.ruta === 'string' ? d.ruta : null;
}

function escucharEnLaWeb(): () => void {
  if (typeof window === 'undefined') return () => {};
  const inicial = `${window.location.pathname}${window.location.search}`;
  if (anotarRutaDeAviso(inicial)) window.history.replaceState(null, '', '/');
  const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  if (!sw) return () => {};
  const oyente = (evento: MessageEvent) => {
    const ruta = rutaDelMensajeDelServiceWorker(evento.data);
    if (ruta) {
      anotarRutaDeAviso(ruta);
      return;
    }
    // D-221: un mensaje de chat con la página a la vista. Se carga acá para no arrastrar el audio.
    const deChat = rutaDelMensajeDeChat(evento.data);
    if (deChat) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { atenderAvisoDeChatEnPrimerPlano } = require('../../chat/avisos/atenderAvisoDeChat') as typeof import('../../chat/avisos/atenderAvisoDeChat');
      atenderAvisoDeChatEnPrimerPlano({ route: deChat });
    }
  };
  sw.addEventListener('message', oyente);
  return () => sw.removeEventListener('message', oyente);
}
