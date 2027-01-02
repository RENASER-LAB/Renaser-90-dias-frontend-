/** Qué gesto toca en cada momento (28/12). */
import { describe, expect, it } from '@jest/globals';

import { ayerCumplio, comentarioDeLaBienvenida, duracionDelGesto, gestoDelCamino, gestoDeLaRonda } from '../utils/gestosDeAureo';

describe('los gestos de Áureo', () => {
  it('la llegada es corta: la persona viene a empezar su día', () => {
    expect(duracionDelGesto('llega')).toBeLessThanOrEqual(2400);
  });

  it('en la Bienvenida celebra si ayer cumplió; si no, piensa con el día sin armar; si no, nada', () => {
    expect(comentarioDeLaBienvenida({ ayerCumplio: true, sinArmarElDia: true })).toBe('celebra');
    expect(comentarioDeLaBienvenida({ ayerCumplio: false, sinArmarElDia: true })).toBe('piensa');
    expect(comentarioDeLaBienvenida({ ayerCumplio: false, sinArmarElDia: false })).toBeNull();
  });

  it('«ayer cumplió» es solo el día de ayer medido al 100 %', () => {
    const hoy = new Date(2027, 0, 1, 9);
    expect(ayerCumplio(hoy, [{ fecha: '2026-12-31', estado: 'MEDIDO', porcentaje: 100 }])).toBe(true);
    expect(ayerCumplio(hoy, [{ fecha: '2026-12-31', estado: 'MEDIDO', porcentaje: 99 }])).toBe(false);
    expect(ayerCumplio(hoy, [{ fecha: '2026-12-30', estado: 'MEDIDO', porcentaje: 100 }])).toBe(false);
    expect(ayerCumplio(hoy, null)).toBe(false);
  });

  it('en el camino de Plan piensa si falta armar, celebra lo recién cumplido y si no está en reposo', () => {
    expect(gestoDelCamino('arma', false)).toBe('piensa');
    expect(gestoDelCamino('metas', false)).toBe('piensa');
    expect(gestoDelCamino('siguiente', false)).toBe('reposo');
    expect(gestoDelCamino('siguiente', true)).toBe('celebra');
  });
});
