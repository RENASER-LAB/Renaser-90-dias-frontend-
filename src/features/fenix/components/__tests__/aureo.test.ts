/** Áureo por fuera: cuándo está vivo y cuándo es la foto fija. El movimiento se prueba en `ser/__tests__/motorDeSer.test.ts`. */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

let mockReducido = false;
let mockALaVista = true;
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => mockReducido }));
jest.mock('../../../renasia/hooks/useOrbeALaVista', () => ({ useOrbeALaVista: () => mockALaVista }));
jest.mock('../../ser/SerVivo', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return { SerVivo: (p: object) => R.createElement(View, { testID: 'ser-vivo', ...p }) };
});

import type { PropsDeSerVivo } from '../../ser/SerVivo';
import { duracionDelGesto } from '../../utils/gestosDeAureo';
import { Aureo, type GestoDeAureo } from '../Aureo';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let raiz: ReactTestRenderer;
type Props = Partial<React.ComponentProps<typeof Aureo>>;
const elemento = (p: Props) => React.createElement(Aureo, { size: 200, ahora: VERANO, ...p });
const montar = (p: Props) => act(() => { raiz = TestRenderer.create(elemento(p)); });
const cambiar = (p: Props) => act(() => raiz.update(elemento(p)));
const vivo = () => raiz.root.findAll(n => n.props.testID === 'ser-vivo' && typeof n.type !== 'string')[0]?.props as PropsDeSerVivo | undefined;
const foto = () => raiz.root.findAll(n => typeof n.type !== 'string' && n.props.navidad !== undefined && n.props.alDibujar === undefined)[0]?.props as { gesto: GestoDeAureo; navidad: boolean } | undefined;
afterEach(() => {
  mockReducido = false;
  mockALaVista = true;
  act(() => raiz.unmount());
});
const VERANO = new Date(2027, 1, 10, 12);
const NAVIDAD = new Date(2026, 11, 23, 12);
const GESTOS: GestoDeAureo[] = ['llega', 'reposo', 'saluda', 'escucha', 'piensa', 'habla', 'celebra'];

describe('Áureo', () => {
  // spec 067 FR-008
  it('está vivo en cada gesto; `quieto` es la foto y no abre ningún lienzo', () => {
    montar({});
    for (const gesto of GESTOS) {
      cambiar({ gesto });
      expect(vivo()?.gesto).toBe(gesto);
      cambiar({ gesto, quieto: true });
      expect(vivo()).toBeUndefined();
      expect(foto()?.gesto).toBe(gesto);
    }
  });

  // spec 067 FR-008
  it('nunca hay un hueco: la foto está hasta que el vivo pinta, y vuelve si deja de estar vivo', () => {
    const onVisible = jest.fn();
    montar({ gesto: 'llega', onVisible });
    expect(foto()).toBeDefined();
    expect(onVisible).not.toHaveBeenCalled();
    act(() => vivo()!.alDibujar());
    expect(foto()).toBeUndefined();
    expect(onVisible).toHaveBeenCalledTimes(1);
    cambiar({ gesto: 'saluda', onVisible });
    expect(foto()).toBeUndefined();
    cambiar({ gesto: 'reposo', quieto: true });
    expect(foto()?.gesto).toBe('reposo');
    cambiar({ gesto: 'saluda' });
    expect(foto()).toBeDefined();
  });

  // spec 067 FR-006
  it('lleva gorro solo en la temporada de Navidad, también en la foto', () => {
    montar({ ahora: NAVIDAD });
    expect([vivo()?.navidad, foto()?.navidad]).toEqual([true, true]);
    cambiar({ ahora: VERANO });
    expect([vivo()?.navidad, foto()?.navidad]).toEqual([false, false]);
  });

  // spec 067 FR-009
  it('fuera de la vista deja de dibujarse', () => {
    mockALaVista = false;
    montar({});
    expect(vivo()?.activo).toBe(false);
  });

  // Closes #364: con la escala de animación del sistema en 0 toda la app quedaba quieta.
  // spec 067 FR-007
  it('con «reducir movimiento» hace cada gesto UNA vez y se queda en la foto', () => {
    mockReducido = true;
    jest.useFakeTimers();
    montar({ gesto: 'celebra' });
    act(() => jest.advanceTimersByTime(duracionDelGesto('celebra') - 1));
    expect(vivo()).toBeDefined();
    act(() => jest.advanceTimersByTime(1));
    expect(vivo()).toBeUndefined();
    expect(foto()?.gesto).toBe('celebra');
    act(() => jest.advanceTimersByTime(20_000));
    expect(vivo()).toBeUndefined();
    cambiar({ gesto: 'saluda' });
    expect(vivo()?.gesto).toBe('saluda');
    act(() => jest.advanceTimersByTime(duracionDelGesto('saluda')));
    expect(vivo()).toBeUndefined();
    jest.useRealTimers();
  });

  it('sin etiqueta es un adorno; con etiqueta se anuncia', () => {
    montar({});
    expect(raiz.root.findAll(n => n.props.accessibilityRole === 'image')).toHaveLength(0);
    cambiar({ etiqueta: 'Áureo te saluda' });
    expect(raiz.root.findAll(n => n.props.accessibilityLabel === 'Áureo te saluda').length).toBeGreaterThan(0);
  });
});
