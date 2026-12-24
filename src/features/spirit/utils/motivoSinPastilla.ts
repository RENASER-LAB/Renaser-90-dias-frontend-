import type { SpiritStatusApi } from '../types/spirit.types';

/** Desde esta hora sale la Pastilla del día (`EspirituService.HORA_DESBLOQUEO` del servidor). */
const HORA_DE_SALIDA = 7;

/** Por qué hoy no hay audio (#358). Antes decía siempre «a partir del día 8», también a quien ya llevaba semanas con la Pastilla. */
export function motivoSinPastilla(estado: SpiritStatusApi | null, ahora: Date): string {
  if (!estado || estado.currentDay === null) return 'Todavía no tienes una Pastilla disponible. Aparece a partir del día 8 de tu programa.';
  if (estado.currentDay >= Math.max(...estado.days.map(d => d.day))) return 'Ya recorriste todas las Pastillas.';
  if (ahora.getHours() < HORA_DE_SALIDA) return 'La Pastilla de hoy sale a las 7:00.';
  return 'Hoy no hay Pastilla nueva. Vuelve mañana desde las 7:00.';
}
