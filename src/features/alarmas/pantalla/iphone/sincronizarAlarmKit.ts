// SOLO tipos: cargar `expo-notifications` de verdad rompe Expo Go (ver `recordatoriosDeHabito.ts`).
import type * as TipoNotificaciones from 'expo-notifications';

import type { MiembroDeAviso } from '../../avisosJuntos';
import type { SonidoDeAlarma } from '../../sonidoDeAlarma';
import { alarmKit, estadoDeAlarmKit } from './moduloDeAlarmKit';
import { conLaLibreta, pedidoAAnotar, sinAnotar, type PedidoDeIos } from './pedidosDeIos';
import { planDeAlarmKit } from './planDeAlarmKit';

/**
 * Deja AlarmKit como dicen los avisos anotados (spec 062 FR-019 a FR-022). Un aviso está en un solo lado: primero se
 * pone la alarma y recién entonces se quita su notificación; si la alarma deja de corresponder (permiso quitado, sin
 * sonido, ya no es el último), la notificación vuelve.
 */

/** Sin miembro que lo reclame, un pedido se olvida recién pasado esto: recién programado puede no estar guardado aún. */
const GRACIA_MS = 60_000;

/** Lo programado por una versión anterior a esta: diarias y semanales tal cual; las de fecha, si se sabe su instante. */
export function pedidoYaProgramado(programada: unknown, instanteMs: number | undefined, ahoraMs: number): PedidoDeIos | null {
  const { content, trigger } = (programada ?? {}) as {
    content?: PedidoDeIos['content'];
    trigger?: { type?: string; repeats?: boolean; dateComponents?: Record<string, unknown> } | null;
  };
  const c = trigger?.dateComponents;
  if (trigger?.type === 'calendar' && trigger.repeats && c && c.day == null && c.month == null) {
    const type = c.weekday == null ? 'daily' : 'weekly';
    return pedidoAAnotar({ content, trigger: { type, hour: c.hour, minute: c.minute, weekday: c.weekday } }, ahoraMs);
  }
  return instanteMs && instanteMs > ahoraMs ? pedidoAAnotar({ content, trigger: { type: 'date', date: instanteMs } }, ahoraMs) : null;
}

export function nuevoUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}

export interface EntradaDeSincronizacion {
  userId: string;
  /** Si llega envuelto se desenvuelve: acá se mueve el aviso sin que cuente como que la app lo canceló. */
  N: Pick<typeof TipoNotificaciones, 'scheduleNotificationAsync' | 'cancelScheduledNotificationAsync'>;
  programadas: ReadonlyArray<{ identifier: string }>;
  miembrosDe: (porId: Map<string, unknown>) => Promise<Map<string, MiembroDeAviso>>;
  sonido: SonidoDeAlarma;
  instantesPorAviso: ReadonlyMap<string, number>;
  ahoraMs: number;
}

export async function sincronizarAlarmKit(entrada: EntradaDeSincronizacion): Promise<void> {
  const nativo = alarmKit();
  if (!nativo) return;
  const N = sinAnotar(entrada.N);
  const { userId, programadas, miembrosDe, sonido, instantesPorAviso, ahoraMs } = entrada;
  await conLaLibreta(async libreta => {
    libreta.userId = userId;
    const porId = new Map<string, unknown>(programadas.map(p => [p.identifier, p]));
    for (const [id, pedido] of Object.entries(libreta.pedidos)) {
      porId.set(id, { identifier: id, content: pedido.content, trigger: pedido.trigger });
    }
    const miembros = await miembrosDe(porId);

    for (const p of programadas) {
      if (libreta.pedidos[p.identifier] || !miembros.has(p.identifier)) continue;
      const anotado = pedidoYaProgramado(p, instantesPorAviso.get(p.identifier), ahoraMs);
      if (anotado) libreta.pedidos[p.identifier] = anotado;
    }
    for (const [id, pedido] of Object.entries(libreta.pedidos)) {
      const vencido = pedido.trigger.type === 'date' && !(Number(pedido.trigger.date) > ahoraMs);
      if (vencido || (!miembros.has(id) && !pedido.movido && ahoraMs - pedido.anotadoMs > GRACIA_MS)) delete libreta.pedidos[id];
    }

    const deseadas = estadoDeAlarmKit() === 'autorizado'
      ? planDeAlarmKit(libreta.pedidos, miembros, sonido, ahoraMs)
      : [];
    const enElSistema = nativo.alarmasProgramadas();
    const claves = new Set(deseadas.map(d => d.clave));

    // Primero se quitan las que sobran, para no chocar con el tope del sistema.
    for (const [clave, puesta] of Object.entries(libreta.puestas)) {
      if (claves.has(clave)) continue;
      // Una de una sola vez cuya hora ya pasó puede estar sonando ahora: cancelarla la callaría. Se olvida cuando el
      // sistema ya no la tiene.
      if (puesta.instanteMs !== null && puesta.instanteMs <= ahoraMs && enElSistema?.includes(puesta.id)) continue;
      nativo.cancelarAlarma(puesta.id);
      delete libreta.puestas[clave];
    }
    // Una que el sistema tiene y la libreta no (la app se cerró a media sincronización) sonaría para siempre.
    const conocidas = new Set(Object.values(libreta.puestas).map(p => p.id));
    enElSistema?.filter(id => !conocidas.has(id)).forEach(id => nativo.cancelarAlarma(id));

    const cubiertos = new Set<string>();
    for (const { clave, alarma, identificadores } of deseadas) {
      const firma = JSON.stringify(alarma);
      const actual = libreta.puestas[clave];
      let puesta = actual?.firma === firma && (enElSistema === null || enElSistema.includes(actual.id));
      if (!puesta) {
        if (actual) nativo.cancelarAlarma(actual.id);
        delete libreta.puestas[clave];
        const id = nuevoUuid();
        puesta = await nativo.programarAlarma({ ...alarma, id }).catch(() => false);
        if (puesta) libreta.puestas[clave] = { id, firma, instanteMs: alarma.tipo === 'fecha' ? alarma.instanteMs : null };
      }
      if (puesta) identificadores.forEach(id => cubiertos.add(id));
    }

    for (const [id, pedido] of Object.entries(libreta.pedidos)) {
      if (cubiertos.has(id) === pedido.movido) continue;
      try {
        if (cubiertos.has(id)) {
          await N.cancelScheduledNotificationAsync(id);
        } else {
          await N.scheduleNotificationAsync({ identifier: id, content: pedido.content, trigger: pedido.trigger } as never);
        }
        pedido.movido = cubiertos.has(id);
      } catch {
        // La próxima sincronización lo vuelve a intentar.
      }
    }
  });
}
