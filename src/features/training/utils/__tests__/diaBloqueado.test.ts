import { describe, expect, it } from '@jest/globals';

import { DIAS_DEL_PLAN } from '../../../habits/utils/semanaDelPlan';
import { porQueNoSePuede } from '../diaBloqueado';

/** El día de hoy en «Siempre» se veía igual que los demás y tocarlo no hacía nada: ahora dice por qué (dueño, 2026-12-21). */
describe('por qué no responde un día del Horario', () => {
  it('en «Siempre», hoy: dice desde cuándo se puede, con el día en plural', () => {
    expect(porQueNoSePuede('LUN', { corre: true, esHoy: true, enSemana: false })).toBe('Hoy ya no se mueve: los lunes se cambian desde mañana.');
    expect(porQueNoSePuede('SÁB', { corre: true, esHoy: true, enSemana: false })).toBe('Hoy ya no se mueve: los sábados se cambian desde mañana.');
  });

  it('en «Por semana» distingue hoy de un día que ya pasó', () => {
    expect(porQueNoSePuede('MIÉ', { corre: true, esHoy: true, enSemana: true })).toBe('El día de hoy ya no se cambia.');
    expect(porQueNoSePuede('LUN', { corre: true, esHoy: false, enSemana: true })).toBe('Ese día ya pasó.');
  });

  it('un día en que el hábito no va lo dice, aunque sea hoy', () => {
    for (const enSemana of [true, false]) {
      expect(porQueNoSePuede('DOM', { corre: false, esHoy: true, enSemana })).toBe('Este hábito no va los domingos.');
    }
  });

  it('nombra los siete días', () => {
    const frases = DIAS_DEL_PLAN.map(d => porQueNoSePuede(d, { corre: false, esHoy: false, enSemana: false }));
    expect(new Set(frases).size).toBe(7);
    expect(frases.join()).not.toContain('undefined');
  });
});
