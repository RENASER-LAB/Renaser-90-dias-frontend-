/** Áureo dorado: el gesto pedido, su gorro solo en Navidad y foto fija cuando toca (chico, o con «reducir movimiento»). */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

let mockReducido = false;
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => mockReducido }));
jest.mock('expo-image', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return { Image: (p: object) => R.createElement(View, { testID: 'dibujo', ...p }) };
});

/* Para las pruebas todos los AVIF son el mismo número: acá cada uno dice cuál es. */
jest.mock('../../../../../assets/aureo/llega.avif', () => 'llega.avif');
jest.mock('../../../../../assets/aureo/llega-navidad.avif', () => 'llega-navidad.avif');
jest.mock('../../../../../assets/aureo/reposo.avif', () => 'reposo.avif');
jest.mock('../../../../../assets/aureo/reposo-navidad.avif', () => 'reposo-navidad.avif');
jest.mock('../../../../../assets/aureo/saluda.avif', () => 'saluda.avif');
jest.mock('../../../../../assets/aureo/saluda-navidad.avif', () => 'saluda-navidad.avif');
jest.mock('../../../../../assets/aureo/escucha.avif', () => 'escucha.avif');
jest.mock('../../../../../assets/aureo/escucha-navidad.avif', () => 'escucha-navidad.avif');
jest.mock('../../../../../assets/aureo/piensa.avif', () => 'piensa.avif');
jest.mock('../../../../../assets/aureo/piensa-navidad.avif', () => 'piensa-navidad.avif');
jest.mock('../../../../../assets/aureo/habla.avif', () => 'habla.avif');
jest.mock('../../../../../assets/aureo/habla-navidad.avif', () => 'habla-navidad.avif');
jest.mock('../../../../../assets/aureo/celebra.avif', () => 'celebra.avif');
jest.mock('../../../../../assets/aureo/celebra-navidad.avif', () => 'celebra-navidad.avif');

import { duracionDelGesto } from '../../utils/gestosDeAureo';
import { Aureo, type GestoDeAureo } from '../Aureo';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let raiz: ReactTestRenderer;
const dibujo = (p: Partial<React.ComponentProps<typeof Aureo>>) => {
  act(() => {
    raiz = TestRenderer.create(React.createElement(Aureo, { size: 200, ...p }));
  });
  return raiz.root.findAll(n => n.props.testID === (p.gesto === 'llega' && !p.quieto ? 'dibujo-de-la-llegada' : 'dibujo'))[0].props as { source: unknown; autoplay: boolean };
};
afterEach(() => {
  mockReducido = false;
  act(() => raiz.unmount());
});
const VERANO = new Date(2027, 1, 10, 12);
const NAVIDAD = new Date(2026, 11, 23, 12);

// spec 063 FR-003
describe('Áureo', () => {
  it('se mueve en cada gesto y la foto fija no', () => {
    for (const gesto of ['llega', 'reposo', 'saluda', 'escucha', 'piensa', 'habla', 'celebra'] as GestoDeAureo[]) {
      expect(dibujo({ gesto, ahora: VERANO }).autoplay).toBe(true);
      expect(dibujo({ gesto, ahora: VERANO, quieto: true }).autoplay).toBe(false);
    }
  });

  it('lleva gorro solo en la temporada de Navidad, en cada gesto', () => {
    for (const gesto of ['llega', 'reposo', 'saluda', 'escucha', 'piensa', 'habla', 'celebra'] as GestoDeAureo[]) {
      expect(dibujo({ gesto, ahora: NAVIDAD }).source).toBe(`${gesto}-navidad.avif`);
      expect(dibujo({ gesto, ahora: VERANO }).source).toBe(`${gesto}.avif`);
      // Y la foto fija, igual.
      expect(JSON.stringify(dibujo({ gesto, ahora: NAVIDAD, quieto: true }).source)).toContain('navidad');
      expect(JSON.stringify(dibujo({ gesto, ahora: VERANO, quieto: true }).source)).not.toContain('navidad');
    }
  });

  it('si el teléfono no puede leer la animación, queda la foto fija y nunca un hueco', () => {
    for (const gesto of ['llega', 'saluda'] as GestoDeAureo[]) {
      const animado = dibujo({ gesto, ahora: VERANO }) as unknown as { onError: () => void };
      act(() => animado.onError());
      const quedan = raiz.root.findAll(n => typeof n.type !== 'string' && String(n.props.testID).startsWith('dibujo'));
      expect(quedan).toHaveLength(1);
      expect(quedan[0].props.autoplay).toBe(false);
      expect(JSON.stringify(quedan[0].props.source)).toContain('quieto');
      act(() => raiz.unmount());
    }
    dibujo({ ahora: VERANO });
  });

  it('la llegada se queda hasta que el gesto que sigue está dibujado: no se encoge ni deja un hueco', () => {
    dibujo({ gesto: 'llega', ahora: VERANO });
    const hay = (id: string) => raiz.root.findAll(n => n.props.testID === id && typeof n.type !== 'string');
    const lado = () => (hay('dibujo-de-la-llegada')[0].props.style as { width: number }[])[1].width;
    expect(lado()).toBeCloseTo((200 * 300) / 260);
    act(() => raiz.update(React.createElement(Aureo, { size: 200, gesto: 'reposo', ahora: VERANO })));
    expect(lado()).toBeCloseTo((200 * 300) / 260);
    act(() => (hay('dibujo')[0].props as { onDisplay: () => void }).onDisplay());
    expect(hay('dibujo-de-la-llegada')).toHaveLength(0);
    expect(hay('dibujo')).toHaveLength(1);
  });

  // Closes #364: con la escala de animación del sistema en 0 toda la app quedaba quieta.
  it('con «reducir movimiento» hace cada gesto UNA vez y se queda en la foto; `quieto` sigue siendo foto', () => {
    mockReducido = true;
    jest.useFakeTimers();
    const ahora = () => raiz.root.findAll(n => n.props.testID === 'dibujo')[0].props as { source: unknown; autoplay: boolean };
    expect(dibujo({ gesto: 'celebra', ahora: VERANO }).autoplay).toBe(true);
    act(() => jest.advanceTimersByTime(duracionDelGesto('celebra') - 1));
    expect(ahora().autoplay).toBe(true);
    act(() => jest.advanceTimersByTime(1));
    expect(ahora().autoplay).toBe(false);
    expect(JSON.stringify(ahora().source)).toContain('celebra-quieto');
    act(() => jest.advanceTimersByTime(20_000));
    expect(ahora().autoplay).toBe(false);
    // Otro gesto es otra cosa que pasa: también se hace una vez.
    act(() => raiz.update(React.createElement(Aureo, { size: 200, gesto: 'saluda', ahora: VERANO })));
    expect(ahora().autoplay).toBe(true);
    act(() => jest.advanceTimersByTime(duracionDelGesto('saluda')));
    expect(ahora().autoplay).toBe(false);
    act(() => raiz.update(React.createElement(Aureo, { size: 200, gesto: 'piensa', quieto: true, ahora: VERANO })));
    expect(ahora().autoplay).toBe(false);
    jest.useRealTimers();
  });

  it('sin etiqueta es un adorno; con etiqueta se anuncia', () => {
    dibujo({ ahora: NAVIDAD });
    expect(raiz.root.findAll(n => n.props.accessibilityRole === 'image')).toHaveLength(0);
    dibujo({ ahora: NAVIDAD, etiqueta: 'Áureo te saluda' });
    expect(raiz.root.findAll(n => n.props.accessibilityLabel === 'Áureo te saluda').length).toBeGreaterThan(0);
  });
});
