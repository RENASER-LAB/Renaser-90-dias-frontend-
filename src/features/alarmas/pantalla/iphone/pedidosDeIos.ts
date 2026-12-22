// SOLO tipos: cargar `expo-notifications` de verdad rompe Expo Go (ver `recordatoriosDeHabito.ts`).
import type * as TipoNotificaciones from 'expo-notifications';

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

type Notificaciones = typeof TipoNotificaciones;

const originales = new WeakMap<object, unknown>();

/** El módulo sin anotar, para quien mueve un aviso sin que cuente como que la app lo programó o lo canceló. */
export function sinAnotar<T extends object>(N: T): T {
  return (originales.get(N) as T | undefined) ?? N;
}

/** El mismo módulo, anotando lo que se programa y se cancela. Sin AlarmKit, el módulo tal cual. */
export function anotandoLosPedidos(N: Notificaciones): Notificaciones {
  if (!alarmKit()) return N;
  const propio = (value: unknown) => ({ value, enumerable: true });
  const envuelto = Object.create(N, {
    scheduleNotificationAsync: propio(async (pedido: TipoNotificaciones.NotificationRequestInput) => {
      const identificador = await N.scheduleNotificationAsync(pedido);
      const anotado = pedidoAAnotar(pedido, Date.now());
      await conLaLibreta(libreta => {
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
