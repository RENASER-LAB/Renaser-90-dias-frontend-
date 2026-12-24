/**
 * Quien termina su programa sigue usando Plan (decisión del dueño, 2026-12-24; D-377 del backend). Desde el último día el día del programa
 * queda fijo, así que las cuentas de `periodoDelPrograma` (que salen de él) dirían «semana 13» para siempre: la semana la dice el servidor.
 */
import { diasDelProgramaDe, sumarDias } from './mesDelPrograma';

/** La última semana que guarda el servidor (`SemanaPrograma.MAXIMA_SEMANA`). */
export const MAXIMA_SEMANA_DEL_SERVIDOR = 53;

export interface SemanaDespuesDelPrograma {
  /** La semana en curso según el servidor. */
  numero: number;
  /** Lunes (o primer día) y domingo de esa semana, `YYYY-MM-DD`. */
  inicio: string | null;
  fin: string | null;
  /** El Día 1 elegido, `YYYY-MM-DD`. */
  diaUno: string | null;
}

/** Está en su último día o después. */
export function llegoAlUltimoDia(diaPrograma: number, duracionDias?: number | null): boolean {
  return diaPrograma >= diasDelProgramaDe(duracionDias);
}

/** La semana que se arma HOY: la de hoy, salvo el domingo, que prepara la que empieza el lunes. */
export function semanaQueSeArmaDespues(numero: number, hoy: Date = new Date()): number {
  return hoy.getDay() === 0 ? Math.min(numero + 1, MAXIMA_SEMANA_DEL_SERVIDOR) : numero;
}

function aFecha(iso: string): Date {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return new Date(anio, mes - 1, dia, 12);
}

export function fechasDeLaSemanaEnCurso(semana: SemanaDespuesDelPrograma): { desde: Date; hasta: Date } | null {
  return semana.inicio && semana.fin ? { desde: aFecha(semana.inicio), hasta: aFecha(semana.fin) } : null;
}

/** El último día del programa: con él como «hoy», las fechas de las semanas y los meses del programa no se corren. */
export function ultimoDiaDelPrograma(semana: SemanaDespuesDelPrograma, duracionDias?: number | null): Date | undefined {
  return semana.diaUno ? sumarDias(aFecha(semana.diaUno), diasDelProgramaDe(duracionDias) - 1) : undefined;
}
