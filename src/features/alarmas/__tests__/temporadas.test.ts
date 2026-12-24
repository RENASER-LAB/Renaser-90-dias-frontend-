/** Tonos de temporada (2026-12-22): se ofrecen del 1 de diciembre al 6 de enero, hora del teléfono, y nunca cambian lo elegido. */
import { describe, expect, it, jest } from '@jest/globals';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { conVibracion, canalDeAlarma, archivoDelCanal, sinVibracion, SONIDOS, sonidosQueSeOfrecen } from '../sonidoDeAlarma';
import { leerPreferencias } from '../preferenciasDeAlarmas';
import { enFechas, enTemporada, TEMPORADAS } from '../temporadas';
import { tonosDelHorario, tonoVecino } from '../../training/utils/comoSuena';
import { HABITO_DE_MUESTRA } from '../vozDeLosHabitos';

const DE_NAVIDAD = SONIDOS.filter(s => s.temporada === 'navidad').map(s => s.clave);
const MARZO = new Date(2027, 2, 15, 10, 0);
const DICIEMBRE = new Date(2026, 11, 15, 10, 0);

describe('cuándo es Navidad', () => {
  it.each([
    ['30 de noviembre a las 23:59', new Date(2026, 10, 30, 23, 59, 59), false],
    ['1 de diciembre a las 00:00', new Date(2026, 11, 1, 0, 0), true],
    ['31 de diciembre a las 23:59', new Date(2026, 11, 31, 23, 59, 59), true],
    ['1 de enero a las 00:00, ya en el año siguiente', new Date(2027, 0, 1, 0, 0), true],
    ['6 de enero a las 23:59', new Date(2027, 0, 6, 23, 59, 59), true],
    ['7 de enero a las 00:00', new Date(2027, 0, 7, 0, 0), false],
    ['mediados de marzo', MARZO, false],
    ['diciembre de otro año', new Date(2030, 11, 20), true],
  ])('%s', (_cuando, fecha, esperado) => {
    expect(enTemporada('navidad', fecha)).toBe(esperado);
  });

  it('una temporada que no cruza el año también incluye sus dos bordes', () => {
    const julio = { desde: [7, 1], hasta: [7, 31] } as const;
    expect([new Date(2027, 5, 30), new Date(2027, 6, 1), new Date(2027, 6, 31), new Date(2027, 7, 1)].map(f => enFechas(julio, f)))
      .toEqual([false, true, true, false]);
    expect(TEMPORADAS.navidad).toEqual({ desde: [12, 1], hasta: [1, 6] });
  });
});

describe('qué se ofrece', () => {
  it('en temporada, los de Navidad; fuera, ninguno', () => {
    expect(DE_NAVIDAD).toEqual(['navidad-cascabeles', 'navidad-noche-de-paz']);
    expect(sonidosQueSeOfrecen('sistema', DICIEMBRE)).toEqual(SONIDOS.filter(s => !s.retirado));
    expect(sonidosQueSeOfrecen('sistema', MARZO)).toEqual(SONIDOS.filter(s => !s.temporada && !s.retirado));
  });

  // spec 062 FR-026
  it('los cuatro primeros tonos y los de relajar ya no se ofrecen, pero a quien eligió uno le sigue sonando y lo ve marcado', () => {
    const retirados = SONIDOS.filter(s => s.retirado).map(s => s.clave);
    expect(retirados).toEqual([
      'alertar-amanecer', 'alertar-marimba', 'alertar-campana', 'alertar-kalimba',
      'relajar-cuenco', 'relajar-campanitas', 'relajar-lluvia', 'relajar-ruido-marron',
    ]);
    for (const clave of retirados) {
      expect(sonidosQueSeOfrecen('sistema', DICIEMBRE).map(s => s.clave)).not.toContain(clave);
      expect(sonidosQueSeOfrecen(clave, DICIEMBRE).map(s => s.clave)).toContain(clave);
      expect(canalDeAlarma('habitos', clave).sonidoDelCanal).toMatch(/^(alertar|relajar)_/);
    }
  });

  it('las flechas del Horario solo los recorren en temporada', () => {
    expect(tonosDelHorario('sistema', DICIEMBRE).slice(-2)).toEqual(DE_NAVIDAD);
    for (const clave of DE_NAVIDAD) expect(tonosDelHorario('sistema', MARZO)).not.toContain(clave);
    expect(tonoVecino('sistema', -1, MARZO)).toBe('alertar-imparable');
    expect(tonoVecino('sistema', -1, DICIEMBRE)).toBe('navidad-noche-de-paz');
  });

  it('fuera de temporada, el vigente sigue en la lista del Horario; al cambiarlo ya no vuelve', () => {
    expect(tonosDelHorario('navidad-cascabeles', MARZO).filter(t => DE_NAVIDAD.includes(t))).toEqual(['navidad-cascabeles']);
    expect(tonoVecino('navidad-cascabeles', 1, MARZO)).toBe('sistema');
    expect(tonoVecino('navidad-cascabeles', -1, MARZO)).toBe('alertar-imparable');
    expect(tonoVecino('sistema', -1, MARZO)).not.toBe('navidad-cascabeles');
  });
});

describe('quien ya lo eligió lo conserva', () => {
  it('lo guardado se lee igual en cualquier fecha, y una clave que la app no conoce vuelve al de fábrica', () => {
    expect(leerPreferencias('{"eventosActivas":true,"sonido":"navidad-cascabeles"}').sonido).toBe('navidad-cascabeles');
    expect(leerPreferencias('{"eventosActivas":true,"sonido":"pascua-campanas"}').sonido).toBe('alertar-nuevo-dia');
  });

  it('su canal y su archivo no dependen de la fecha, con y sin vibración', () => {
    const base = canalDeAlarma('habitos', 'navidad-cascabeles');
    expect(base.id).toBe('recordatorios-habitos-navidad-cascabeles');
    for (const canal of [base, conVibracion(base), sinVibracion(base)]) {
      expect(archivoDelCanal(canal.id)).toBe('navidad_cascabeles.mp3');
    }
    expect(canalDeAlarma('habitos', 'voz', HABITO_DE_MUESTRA).sonidoDelCanal).toBe('voz_habito_despertar.mp3');
  });
});
