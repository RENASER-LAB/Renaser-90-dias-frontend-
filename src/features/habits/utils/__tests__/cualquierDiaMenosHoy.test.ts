import { afterEach, describe, expect, it, jest } from '@jest/globals';

import {
  conElRelojEn, DOMINGO_0030_LIMA, DOMINGO_2330_LIMA, MIERCOLES_10_LIMA, MIERCOLES_22_LIMA, type ModulosDelPlanificador,
} from '../../../objetivos/utils/__tests__/relojDeLima';

/**
 * «Siempre» del Horario (2026-12-21): se cambia cualquier día de la semana menos el de hoy (D-91). El servidor guarda «los lunes» en el acto y, un lunes,
 * movería también la hora de hoy. El domingo es el caso que se escapa solo: la app dibuja entonces la semana siguiente, pero «los domingos» incluyen hoy.
 */
const cambiables = ({ DIAS_DEL_PLAN, sePuedeCambiarSiempre }: ModulosDelPlanificador) => DIAS_DEL_PLAN.filter(d => sePuedeCambiarSiempre(d));

afterEach(() => {
  jest.useRealTimers();
});

describe('qué días se pueden cambiar «Siempre»', () => {
  it('un miércoles: los que ya pasaron y los que vienen, no el miércoles, también de noche (en UTC ya es jueves)', () => {
    for (const instante of [MIERCOLES_10_LIMA, MIERCOLES_22_LIMA]) {
      expect(cambiables(conElRelojEn(instante))).toEqual(['LUN', 'MAR', 'JUE', 'VIE', 'SÁB', 'DOM']);
    }
  });

  it('un domingo: de lunes a sábado sí (E-137) y el domingo no, de la primera a la última media hora', () => {
    for (const instante of [DOMINGO_0030_LIMA, DOMINGO_2330_LIMA]) {
      expect(cambiables(conElRelojEn(instante))).toEqual(['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']);
    }
  });
});
