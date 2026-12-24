import * as habitsApi from '../api/habitsApi';
import type { DesbloqueoHabitoApi, PreferenciaHabitoApi } from '../types/habits.types';
import { quitarNotaDeCumplido } from './cumplidoDeHoy';
import { cancelar } from './recordatoriosDeHabito';
import { alCumplirElHabito } from './repeticiones';

/**
 * Las alarmas del teléfono de un hábito en pausa (2026-12-21). Pausar solo escribía en el servidor: el hábito salía de la lista y seguía sonando, y la
 * puesta al día —que lee las preferencias de horario, donde no está la pausa— las volvía a dejar puestas.
 *
 * - **«Hasta que yo lo reactive»** (o hasta una fecha): se cancelan. Quedan fuera de la puesta al día mientras dure (`sinLosQueEstanEnPausa`).
 * - **«Solo hoy»**: es lo mismo que haberlo cumplido hoy (issue #33): no suena más en el día y mañana suena normal, aunque la app no se abra.
 */

/** Los hábitos cuya pausa pasa de hoy: esos no suenan. El de «Solo hoy» no está: mañana tiene que sonar. */
export function habitosQueNoSuenanPorLaPausa(desbloqueos: readonly DesbloqueoHabitoApi[], hoyIso: string): Set<string> {
  return new Set(desbloqueos.filter(d => d.paused && (d.pausedUntil === null || d.pausedUntil > hoyIso)).map(d => d.habitId));
}

/** Las preferencias de los hábitos que sí suenan. Si no se pudo leer qué está en pausa, todas: mejor un aviso de más que uno de menos. */
export async function sinLosQueEstanEnPausa(preferencias: PreferenciaHabitoApi[], hoyIso: string): Promise<PreferenciaHabitoApi[]> {
  try {
    const enPausa = habitosQueNoSuenanPorLaPausa((await habitsApi.obtenerPlanDesbloqueos()).items, hoyIso);
    return enPausa.size === 0 ? preferencias : preferencias.filter(p => !enPausa.has(p.habitId));
  } catch {
    return preferencias;
  }
}

/** Al pausar un hábito desde este teléfono. Nunca lanza: la pausa ya quedó guardada. */
export async function callarPorLaPausa(userId: string, habitoId: string, soloHoy: boolean): Promise<void> {
  try {
    if (soloHoy) await alCumplirElHabito(userId, habitoId);
    else await cancelar(userId, habitoId);
  } catch {
    // La próxima puesta al día lo deja como corresponde.
  }
}

/** Al reactivarlo: suelta la marca de «hoy no suena» que dejó «Solo hoy». Rehacer las alarmas es de quien llama, que sabe la hora y los días. */
export async function soltarLaPausa(userId: string, habitoId: string): Promise<void> {
  await quitarNotaDeCumplido(userId, habitoId);
}
