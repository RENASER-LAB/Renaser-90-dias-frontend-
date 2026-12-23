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

import { Aureo, type GestoDeAureo } from '../Aureo';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let raiz: ReactTestRenderer;
const dibujo = (p: Partial<React.ComponentProps<typeof Aureo>>) => {
  act(() => {
    raiz = TestRenderer.create(React.createElement(Aureo, { size: 200, ...p }));
  });
  return raiz.root.findAll(n => n.props.testID === 'dibujo')[0].props as { source: unknown; autoplay: boolean };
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
    for (const gesto of ['reposo', 'saluda', 'escucha', 'piensa', 'habla', 'celebra'] as GestoDeAureo[]) {
      expect(dibujo({ gesto, ahora: VERANO }).autoplay).toBe(true);
      expect(dibujo({ gesto, ahora: VERANO, quieto: true }).autoplay).toBe(false);
    }
  });

  it('lleva gorro solo en la temporada de Navidad, en cada gesto', () => {
    for (const gesto of ['reposo', 'saluda', 'escucha', 'piensa', 'habla', 'celebra'] as GestoDeAureo[]) {
      expect(JSON.stringify(dibujo({ gesto, ahora: NAVIDAD }).source)).toContain(`${gesto}-navidad`);
      expect(JSON.stringify(dibujo({ gesto, ahora: VERANO }).source)).not.toContain('navidad');
    }
  });

  it('con «reducir movimiento» es siempre foto fija', () => {
    mockReducido = true;
    expect(dibujo({ gesto: 'celebra', ahora: VERANO }).autoplay).toBe(false);
  });

  it('sin etiqueta es un adorno; con etiqueta se anuncia', () => {
    dibujo({ ahora: NAVIDAD });
    expect(raiz.root.findAll(n => n.props.accessibilityRole === 'image')).toHaveLength(0);
    dibujo({ ahora: NAVIDAD, etiqueta: 'Áureo te saluda' });
    expect(raiz.root.findAll(n => n.props.accessibilityLabel === 'Áureo te saluda').length).toBeGreaterThan(0);
  });
});
