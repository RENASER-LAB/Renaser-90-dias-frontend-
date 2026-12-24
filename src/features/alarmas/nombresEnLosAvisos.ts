import {
  cargarNotificaciones,
  habitoDelAviso,
  nombreEnElAviso,
  recordatoriosPorHabito,
} from '../habits/notificaciones/recordatoriosDeHabito';
import { conElDisparadorPedido } from './pantalla/iphone/pedidosDeIos';
import { planDeRearmado, type AlarmaProgramada, type PedidoDeRearmado } from './rearmarAlarmas';

/**
 * El nombre del hábito en los avisos ya programados (issue #344). Un aviso guarda el nombre con que se programó: los de antes llevan el del catálogo en
 * mayúsculas («JUGO VERDE») y los de un hábito renombrado, el nombre viejo. Se vuelven a programar con el mismo identificador, la misma hora y el mismo
 * canal; solo cambia el nombre. Si el aviso está agrupado con otros, su texto propio viaja en `data.avisoOriginal`: se corrige ahí y el agrupado
 * (`avisosJuntos.ts`), que corre después, rehace el texto de todos.
 */
export function planDeNombres(
  programadas: AlarmaProgramada[],
  nombrePorAviso: ReadonlyMap<string, string>,
  ahoraMs: number,
): PedidoDeRearmado[] {
  const conOtroNombre = programadas.flatMap(p => {
    const nombre = nombrePorAviso.get(p?.identifier);
    if (!nombre) return [];
    const datos = (p.content?.data ?? undefined) as Record<string, unknown> | undefined;
    const original = datos?.avisoOriginal as { title?: string | null } | undefined;
    const titulo = original?.title ?? p.content?.title ?? '';
    const actual = habitoDelAviso(titulo);
    if (!actual || actual === nombre) return [];
    const corregido = titulo.slice(0, titulo.length - actual.length) + nombre;
    const content = original
      ? { ...p.content, data: { ...datos, avisoOriginal: { ...original, title: corregido } } }
      : { ...p.content, title: corregido };
    return [{ ...p, content }];
  });
  // Margen 0, como el cambio de sonido: si se saltara una recién vencida, seguiría con el nombre viejo todos los días.
  return planDeRearmado(conOtroNombre, ahoraMs, 0);
}

/**
 * Pone el nombre que se lee en la app en los avisos de hábitos ya programados. `titulos`: el del catálogo de cada hábito; sin él, solo se corrigen los que
 * la persona renombró. Las repeticiones no hacen falta: `sincronizarRepeticiones` las rehace si cambia su título. Devuelve cuántos corrigió.
 */
export async function ponerLosNombresEnLosAvisos(
  userId: string,
  titulos: ReadonlyMap<string, string>,
  ahoraMs: number = Date.now(),
): Promise<number> {
  const N = cargarNotificaciones();
  if (!N) return 0;
  try {
    const nombrePorAviso = new Map<string, string>();
    for (const [habitoId, ids] of await recordatoriosPorHabito(userId)) {
      const nombre = await nombreEnElAviso(userId, habitoId, titulos.get(habitoId) ?? '');
      if (nombre) for (const id of ids) nombrePorAviso.set(id, nombre);
    }
    if (nombrePorAviso.size === 0) return 0;
    // Issue #341: en iPhone, con el disparador que se pidió; el que iOS devuelve no sirve para volver a programar.
    const programadas = await conElDisparadorPedido((await N.getAllScheduledNotificationsAsync()) as AlarmaProgramada[]);
    let corregidos = 0;
    for (const pedido of planDeNombres(programadas, nombrePorAviso, ahoraMs)) {
      try {
        await N.scheduleNotificationAsync(pedido);
        corregidos++;
      } catch {
        // Uno que falla no impide los demás: se queda con el nombre anterior.
      }
    }
    return corregidos;
  } catch {
    return 0;
  }
}
