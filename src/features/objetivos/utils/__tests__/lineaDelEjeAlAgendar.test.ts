import { describe, expect, it } from '@jest/globals';

import { lineaDelEje } from '../lineaDelEjeAlAgendar';

/**
 * La línea de cada eje en «Agendar mis acciones» (28/11, pedido del dueño): un eje sin acciones no dice solo «Semana 1»;
 * dice qué falta. Un objetivo escrito de verdad se muestra tal cual.
 */
describe('la línea de cada eje al agendar', () => {
  it('«Semana 1» a secas no se repite: con cero acciones dice qué falta', () => {
    for (const titulo of ['Semana 1', 'semana 12', ' Semana 3 ', '', null, undefined]) {
      expect(lineaDelEje({ titulo, acciones: 0, topeAlcanzado: false })).toBe('Sin acciones este día: elige una o escribe la tuya.');
    }
  });

  it('con acciones y rótulo genérico dice cuánto queda', () => {
    expect(lineaDelEje({ titulo: 'Semana 1', acciones: 1, topeAlcanzado: false })).toBe('Puedes sumar hasta tres.');
    expect(lineaDelEje({ titulo: 'Semana 1', acciones: 3, topeAlcanzado: true })).toBe('Llegaste a tres acciones.');
  });

  it('un objetivo de la semana escrito por la persona se muestra tal cual', () => {
    expect(lineaDelEje({ titulo: 'Bajar 2 kilos', acciones: 0, topeAlcanzado: false })).toBe('Bajar 2 kilos');
    expect(lineaDelEje({ titulo: 'Semana de lanzamiento', acciones: 2, topeAlcanzado: false })).toBe('Semana de lanzamiento');
  });
});
