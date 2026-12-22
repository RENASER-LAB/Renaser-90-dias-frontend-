import { describe, expect, it } from '@jest/globals';

import { EJES } from '../../types/objetivos.types';
import { PIEZAS_DE_PLAN } from '../dibujosDePlan';
import { dibujoDeLaAccion } from '../dibujoDeLaAccion';

// spec 058 FR-026
describe('el dibujo de una acción', () => {
  it.each([
    ['Desayunar fruta', 'fruta'],
    ['Caminar 30 minutos', 'zapatilla'],
    ['Caminar por la costa', 'sol-y-mar'],
    ['Preparar la cena', 'cena'],
    ['Llamar a mi mentor', 'conversar'],
    ['Presentar dos propuestas', 'carpeta'],
  ])('«%s» se dibuja con %s', (titulo, pieza) => expect(dibujoDeLaAccion(titulo, 'CUERPO')).toBe(pieza));

  it('sin una palabra conocida usa el del eje, y todos los ejes tienen uno', () => {
    for (const eje of EJES) expect(PIEZAS_DE_PLAN[dibujoDeLaAccion('Xyz', eje)]).toBeDefined();
  });
});
