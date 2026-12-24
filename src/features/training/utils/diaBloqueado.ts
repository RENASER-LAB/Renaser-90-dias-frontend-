import type { DiaDelPlan } from '../../habits/utils/semanaDelPlan';

/** Cada día como se dice en una frase: «los lunes», «los sábados». */
const EN_PLURAL: Record<DiaDelPlan, string> = {
  LUN: 'lunes', MAR: 'martes', 'MIÉ': 'miércoles', JUE: 'jueves', VIE: 'viernes', 'SÁB': 'sábados', DOM: 'domingos',
};

/**
 * Por qué no responde un día de la fila del Horario. Sin decirlo, el de hoy parecía roto: en «Siempre» se veía igual que los demás y tocarlo no hacía
 * nada (dueño, 2026-12-21: «¿por qué no cargan los días?»).
 *
 * En «Siempre» hoy sigue bloqueado a propósito: el servidor guarda «los lunes» en el acto, y un lunes eso movería también el de hoy (D-91).
 */
export function porQueNoSePuede(
  dia: DiaDelPlan,
  { corre, esHoy, enSemana }: { corre: boolean; esHoy: boolean; enSemana: boolean },
): string {
  if (!corre) return `Este hábito no va los ${EN_PLURAL[dia]}.`;
  if (!esHoy) return 'Ese día ya pasó.';
  return enSemana ? 'El día de hoy ya no se cambia.' : `Hoy ya no se mueve: los ${EN_PLURAL[dia]} se cambian desde mañana.`;
}
