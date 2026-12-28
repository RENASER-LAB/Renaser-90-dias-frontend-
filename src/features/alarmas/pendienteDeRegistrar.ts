import { Platform } from 'react-native';
// SOLO tipos: cargar `expo-notifications` de verdad rompe Expo Go (ver `recordatoriosDeHabito.ts`).
import type * as TipoNotificaciones from 'expo-notifications';

import { antelacionDe } from './avisoPrevio';

/**
 * Apagar la alarma no es cumplir (dueño, 2026-12-28: «el recordatorio, si deslizo, ¿por qué desaparece?»; issue #363). Al deslizarla queda un aviso
 * callado, «Te falta registrar: Jugo verde», que lleva al registro y se va solo al cumplirlo. Uno de un día anterior ya no sirve y se quita al abrir.
 *
 * Nunca lanza: es un refuerzo sobre lo que ya hace la alarma.
 */

const PREFIJO = 'pendiente-de-registrar:';
const CANAL = 'pendiente-de-registrar';

interface DatosDelPendiente {
  route: string;
  /** Lo que falta (`habito:{id}`, `accion:{id}`): se va cuando no queda ninguno. */
  pendientes: string[];
  nombre: string;
}

type Bandeja = { date: number; request: { identifier: string; content: { title?: string | null; data?: unknown } } };

/* Se carga al usarlo: este archivo lo importan módulos que `recordatoriosDeHabito` también usa. */
function notificaciones(): typeof TipoNotificaciones | null {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { cargarNotificaciones } = require('../habits/notificaciones/recordatoriosDeHabito') as typeof import('../habits/notificaciones/recordatoriosDeHabito');
  return cargarNotificaciones();
}

const enSerie = (() => {
  let cola: Promise<unknown> = Promise.resolve();
  return <T>(tarea: () => Promise<T>, siFalla: T): Promise<T> => {
    const turno = cola.then(tarea).catch(() => siFalla);
    cola = turno;
    return turno;
  };
})();

async function publicar(N: typeof TipoNotificaciones, id: string, datos: DatosDelPendiente): Promise<void> {
  if (Platform.OS === 'android') {
    await N.setNotificationChannelAsync(CANAL, {
      name: 'Hábitos por registrar', importance: N.AndroidImportance.LOW, sound: null, enableVibrate: false,
    });
  }
  await N.scheduleNotificationAsync({
    identifier: id,
    content: { title: `Te falta registrar: ${datos.nombre}`, body: 'Toca para registrarlo.', sound: false, data: { ...datos } },
    trigger: Platform.OS === 'android' ? { channelId: CANAL } : null,
  });
}

/**
 * ¿Es un recordatorio de antes de la hora de alguno de estos? La ruta de un hábito lleva su id; el de una acción lo trae en `data.accion`. El que
 * nombra a varios («… y 2 más») se queda si solo se atendió uno.
 */
function esElPrevioDe(aviso: Bandeja, claves: readonly string[]): boolean {
  const { title, data } = aviso?.request?.content ?? {};
  const { route, accion, avisoOriginal } = (data ?? {}) as { route?: unknown; accion?: unknown; avisoOriginal?: unknown };
  if (typeof title !== 'string' || antelacionDe(title) === 0 || (avisoOriginal && claves.length < 2)) return false;
  return claves.some(clave => {
    const id = clave.slice(clave.indexOf(':') + 1);
    return accion === id || (typeof route === 'string' && route.includes(id));
  });
}

/** Queda el aviso de lo que se apagó sin cumplir. */
export function dejarPendiente(claves: readonly string[], nombre: string, ruta: string): Promise<void> {
  return enSerie(async () => {
    const N = notificaciones();
    if (!N || claves.length === 0) return;
    // El «En 30 min: …» de lo mismo ya no dice la verdad.
    for (const aviso of (await N.getPresentedNotificationsAsync()) as unknown as Bandeja[]) {
      if (esElPrevioDe(aviso, claves)) await N.dismissNotificationAsync(aviso.request.identifier);
    }
    await publicar(N, `${PREFIJO}${claves.join('+')}`, { route: ruta, pendientes: [...claves], nombre });
  }, undefined);
}

const datosDe = (aviso: Bandeja): DatosDelPendiente | null => {
  if (!aviso?.request?.identifier?.startsWith(PREFIJO)) return null;
  const datos = aviso.request.content?.data as Partial<DatosDelPendiente> | undefined;
  return Array.isArray(datos?.pendientes) ? (datos as DatosDelPendiente) : null;
};

/** Se cumplió: su pendiente y su recordatorio de antes se van. El pendiente de varios se queda mientras falte alguno. */
export function quitarPendiente(clave: string): Promise<void> {
  return enSerie(async () => {
    const N = notificaciones();
    if (!N) return;
    for (const aviso of (await N.getPresentedNotificationsAsync()) as unknown as Bandeja[]) {
      if (esElPrevioDe(aviso, [clave])) {
        await N.dismissNotificationAsync(aviso.request.identifier);
        continue;
      }
      const datos = datosDe(aviso);
      if (!datos?.pendientes.includes(clave)) continue;
      const pendientes = datos.pendientes.filter(p => p !== clave);
      if (pendientes.length === 0) await N.dismissNotificationAsync(aviso.request.identifier);
      else await publicar(N, aviso.request.identifier, { ...datos, pendientes });
    }
  }, undefined);
}

/** Los de otro día, o todos (`todos`, al cerrar sesión). */
export function quitarPendientesViejos(ahora: Date = new Date(), todos = false): Promise<void> {
  return enSerie(async () => {
    const N = notificaciones();
    if (!N) return;
    for (const aviso of (await N.getPresentedNotificationsAsync()) as unknown as Bandeja[]) {
      if (!datosDe(aviso)) continue;
      if (todos || new Date(aviso.date).toDateString() !== ahora.toDateString()) await N.dismissNotificationAsync(aviso.request.identifier);
    }
  }, undefined);
}
