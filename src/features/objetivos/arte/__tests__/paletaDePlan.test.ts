import { describe, expect, it } from '@jest/globals';

import { dibujoDeLaFase, escenaDePlan } from '../dibujosDePlan';
import { esNavidadEnPlan, NOCHE_DE_NAVIDAD, paletaDePlan } from '../paletaDePlan';

describe('la noche de Plan', () => {
  it('solo cambia la paleta en modo oscuro y en Navidad: el resto es la de la app', () => {
    expect(paletaDePlan('dark', true)).toBe(NOCHE_DE_NAVIDAD);
    expect(paletaDePlan('dark', false)).toBeNull();
    expect(paletaDePlan('light', true)).toBeNull();
  });

  // spec 058 FR-022
  it('la Navidad de Plan va del 1 de diciembre al 6 de enero', () => {
    expect(esNavidadEnPlan(new Date(2026, 11, 22))).toBe(true);
    expect(esNavidadEnPlan(new Date(2027, 0, 6))).toBe(true);
    expect(esNavidadEnPlan(new Date(2027, 0, 7))).toBe(false);
    expect(esNavidadEnPlan(new Date(2026, 10, 30))).toBe(false);
  });

  it('hay dibujo para las cuatro fases y las cuatro escenas, en los dos modos y todo el año', () => {
    for (const navidad of [true, false]) {
      for (const escena of ['cierre', 'meta', 'mes', 'semana-que-viene'] as const) expect(escenaDePlan(escena, navidad)).toBeDefined();
      for (const oscuro of [true, false]) {
        for (const fase of [1, 2, 3, 4] as const) {
          expect(dibujoDeLaFase('franja-fase', fase, { navidad, oscuro })).toBeDefined();
          expect(dibujoDeLaFase('recorrido', fase, { navidad, oscuro })).toBeDefined();
        }
      }
    }
  });
});
