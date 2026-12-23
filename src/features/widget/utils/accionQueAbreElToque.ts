import type { EjeObjetivo, RocaDiariaApi } from '../../objetivos/types/objetivos.types';

const horaCorta = (hora: string | null) => (/^(\d{2}:\d{2})/.exec(hora ?? '')?.[1]) ?? '99:99';

/**
 * Spec 059 FR-015: la acción que abre el toque de una fila del widget. De las de HOY en ese eje, la primera pendiente (la que
 * el widget llama «la siguiente»: por hora y luego por posición, igual que `copiaParaElWidget`). Si ya no queda ninguna —se
 * cumplió desde otro teléfono, o todas están hechas— devuelve `null` y Plan se queda en el eje. No cuenta lo bloqueado ni lo
 * agendado sin señal que aún no llegó al servidor: no se pueden marcar.
 */
export function accionQueAbreElToque(
  rocas: readonly RocaDiariaApi[] | null | undefined,
  eje: EjeObjetivo | null,
  fecha: string,
  /** Spec 062: la alarma de UNA acción abre esa, si sigue pendiente. */
  accionId?: string | null,
): RocaDiariaApi | null {
  if (!rocas || !eje) return null;
  const pendientes = rocas
    .filter(r => r.eje === eje && r.fecha === fecha && !r.completada && !r.bloqueada && r.pendienteDeEnvio !== true)
    .sort((a, b) => horaCorta(a.horaInicio).localeCompare(horaCorta(b.horaInicio)) || a.posicion - b.posicion);
  return pendientes.find(r => r.id === accionId) ?? pendientes[0] ?? null;
}
