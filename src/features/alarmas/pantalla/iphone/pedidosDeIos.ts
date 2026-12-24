// SOLO tipos: cargar `expo-notifications` de verdad rompe Expo Go (ver `recordatoriosDeHabito.ts`).
import type * as TipoNotificaciones from 'expo-notifications';
import { Platform } from 'react-native';

import { alarmKit } from './moduloDeAlarmKit';

/**
 * Lo que la app le pidió a `expo-notifications`, anotado tal cual (spec 062 FR-019).
 *
 * Hace falta porque iOS no devuelve el disparador con que se programó (una fecha vuelve como «dentro de N segundos») y
 * porque el aviso que pasa a AlarmKit se cancela como notificación: de acá sale su alarma y, si el permiso se quita,
 * la notificación otra vez. Quien programa y cancela no se entera: se envuelve el módulo en `cargarNotificaciones`.
 */

export interface PedidoDeIos {
  content: { title?: string | null; body?: string | null; data?: Record<string, unknown> | null; sound?: unknown };
  /** Como lo entiende `expo-notifications`; en `date`, en milisegundos. */
  trigger: { type: 'daily' | 'weekly' | 'date'; hour?: number; minute?: number; weekday?: number; date?: number };
  /** Ya no está como notificación: suena por AlarmKit. */
  movido: boolean;
  anotadoMs: number;
}

/** Una alarma de AlarmKit puesta por la app. */
export interface PuestaDeIos {
  id: string;
  firma: string;
  /** Si es de una sola vez, cuándo suena. */
  instanteMs: number | null;
}

export interface LibretaDeIos {
  pedidos: Record<string, PedidoDeIos>;
  puestas: Record<string, PuestaDeIos>;
  /** Con quién se sincronizó la última vez (para rehacer al conceder el permiso). */
  userId: string | null;
}

export const CLAVE_DE_LA_LIBRETA = 'renaser.alarmas.iphone';

/* Se carga al usarlo: este archivo lo importan módulos cuyas pruebas no traen el almacenamiento. */
function almacenamiento(): typeof import('@react-native-async-storage/async-storage').default {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const modulo = require('@react-native-async-storage/async-storage');
  return modulo.default ?? modulo;
}

const vacia = (): LibretaDeIos => ({ pedidos: {}, puestas: {}, userId: null });

export async function leerLibreta(): Promise<LibretaDeIos> {
  try {
    const leida = JSON.parse((await almacenamiento().getItem(CLAVE_DE_LA_LIBRETA)) ?? 'null') as Partial<LibretaDeIos> | null;
    return { ...vacia(), ...(leida ?? {}) };
  } catch {
    return vacia();
  }
}

let cola: Promise<unknown> = Promise.resolve();

/** Un cambio por vez sobre la libreta. Lo que se devuelve es lo que devuelva `cambio`. */
export function conLaLibreta<T>(cambio: (libreta: LibretaDeIos) => Promise<T> | T): Promise<T> {
  const correr = async () => {
    const libreta = await leerLibreta();
    const resultado = await cambio(libreta);
    await almacenamiento().setItem(CLAVE_DE_LA_LIBRETA, JSON.stringify(libreta)).catch(() => undefined);
    return resultado;
  };
  const turno = cola.then(correr, correr);
  cola = turno.catch(() => undefined);
  return turno;
}

/** El pedido tal como se anota; `null` si su disparador no sirve para una alarma (la prueba de 3 s, un push). */
export function pedidoAAnotar(pedido: unknown, ahoraMs: number): PedidoDeIos | null {
  const { content, trigger } = (pedido ?? {}) as { content?: PedidoDeIos['content']; trigger?: Record<string, unknown> | null };
  if (!content || !trigger) return null;
  const base = { content, movido: false, anotadoMs: ahoraMs };
  const { type, hour, minute, weekday, date } = trigger;
  if (type === 'daily' || type === 'weekly') {
    if (typeof hour !== 'number' || typeof minute !== 'number') return null;
    return { ...base, trigger: { type, hour, minute, ...(type === 'weekly' ? { weekday: Number(weekday) } : {}) } };
  }
  if (type === 'date') {
    const ms = date instanceof Date ? date.getTime() : Number(date);
    return Number.isFinite(ms) ? { ...base, trigger: { type, date: ms } } : null;
  }
  return null;
}

/** Lo que iOS devuelve de una alarma que se repite («calendario»), como se pide: diaria o semanal. `null` si es otra cosa. */
export function disparadorQueSeRepite(crudo: unknown): PedidoDeIos['trigger'] | null {
  const t = (crudo ?? {}) as { type?: string; repeats?: boolean; dateComponents?: Record<string, unknown> | null };
  const c = t.dateComponents;
  if (t.type !== 'calendar' || !t.repeats || !c || c.day != null || c.month != null) return null;
  if (typeof c.hour !== 'number' || typeof c.minute !== 'number') return null;
  return { type: c.weekday == null ? 'daily' : 'weekly', hour: c.hour, minute: c.minute, ...(c.weekday == null ? {} : { weekday: Number(c.weekday) }) };
}

/**
 * Las alarmas programadas con un disparador que se puede volver a pedir (issue #341). iOS no devuelve el que se le pidió —una diaria vuelve como
 * «calendario» y una fecha, como «dentro de N segundos»—, y por eso cambiar el tono no reescribía ninguna. Sale de lo anotado, del calendario o de
 * `instantes` (cuándo suena, si quien llama lo sabe). La que no se puede saber queda igual. En Android, la misma lista.
 */
export async function conElDisparadorPedido<T extends { identifier: string; trigger: unknown }>(
  programadas: T[],
  instantes: ReadonlyMap<string, number> = new Map(),
  plataforma: string = Platform.OS,
): Promise<T[]> {
  if (plataforma !== 'ios') return programadas;
  const { pedidos } = await leerLibreta();
  return programadas.map(p => {
    const pedido = pedidos[p.identifier]?.trigger ?? disparadorQueSeRepite(p.trigger);
    const instante = pedido?.type === 'date' ? pedido.date : pedido ? undefined : instantes.get(p.identifier);
    if (instante !== undefined) return { ...p, trigger: { type: 'date', value: instante } };
    return pedido ? { ...p, trigger: pedido } : p;
  });
}

/** El tono de los avisos que ya suenan por AlarmKit: no están entre las notificaciones, pero vuelven a serlo si se quita el permiso. */
export async function cambiarElSonidoDeLosMovidos(
  ids: ReadonlySet<string>,
  sonidoPara: (alarma: { identifier: string; content: PedidoDeIos['content']; trigger: unknown }) => boolean | string,
): Promise<void> {
  if (!alarmKit()) return;
  await conLaLibreta(libreta => {
    for (const [identifier, pedido] of Object.entries(libreta.pedidos)) {
      if (!pedido.movido || !ids.has(identifier)) continue;
      pedido.content = { ...pedido.content, sound: sonidoPara({ identifier, content: pedido.content, trigger: pedido.trigger }) };
    }
  }).catch(() => undefined);
}

type Notificaciones = typeof TipoNotificaciones;

const originales = new WeakMap<object, unknown>();

/** El módulo sin anotar, para quien mueve un aviso sin que cuente como que la app lo programó o lo canceló. */
export function sinAnotar<T extends object>(N: T): T {
  return (originales.get(N) as T | undefined) ?? N;
}

/**
 * El mismo módulo, anotando lo que se programa y se cancela. En Android, el módulo tal cual. Desde el issue #341 también se anota en un iPhone sin
 * AlarmKit (iOS 25 o anterior): sin eso no se puede volver a programar una alarma de fecha con otro tono.
 */
export function anotandoLosPedidos(N: Notificaciones): Notificaciones {
  if (Platform.OS !== 'ios' && !alarmKit()) return N;
  const propio = (value: unknown) => ({ value, enumerable: true });
  const envuelto = Object.create(N, {
    scheduleNotificationAsync: propio(async (pedido: TipoNotificaciones.NotificationRequestInput) => {
      const identificador = await N.scheduleNotificationAsync(pedido);
      const ahora = Date.now();
      const anotado = pedidoAAnotar(pedido, ahora);
      await conLaLibreta(libreta => {
        // Una de fecha que ya sonó no vuelve: sin AlarmKit nadie más la saca de la libreta.
        for (const [id, { trigger, movido }] of Object.entries(libreta.pedidos)) {
          if (!movido && trigger.type === 'date' && Number(trigger.date) <= ahora) delete libreta.pedidos[id];
        }
        if (anotado) libreta.pedidos[identificador] = anotado;
        else delete libreta.pedidos[identificador];
      }).catch(() => undefined);
      return identificador;
    }),
    cancelScheduledNotificationAsync: propio(async (identificador: string) => {
      await conLaLibreta(libreta => {
        delete libreta.pedidos[identificador];
      }).catch(() => undefined);
      await N.cancelScheduledNotificationAsync(identificador);
    }),
    cancelAllScheduledNotificationsAsync: propio(async () => {
      await conLaLibreta(libreta => {
        alarmKit()?.quitarTodasLasPantallas();
        libreta.pedidos = {};
        libreta.puestas = {};
        libreta.userId = null;
      }).catch(() => undefined);
      await N.cancelAllScheduledNotificationsAsync();
    }),
  }) as Notificaciones;
  originales.set(envuelto, N);
  return envuelto;
}
