/** La Bienvenida (28/12): Áureo saluda al llegar, comenta el día y queda en reposo. */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../../fenix/components/Aureo', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return { Aureo: (p: object) => R.createElement(View, { testID: 'aureo-doble', ...p }) };
});
jest.mock('../BotonHablarConSer', () => ({ BotonHablarConSer: () => null }));
jest.mock('../DeslizarParaEmpezar', () => ({ DeslizarParaEmpezar: () => null }));
jest.mock('../../../renasia/state/serEnLaCabecera', () => ({ marcarSerEnLaCabecera: () => () => {} }));
jest.mock('../../../../hooks/useSystemBackHandler', () => ({ useSystemBackHandler: () => {} }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual<typeof import('react-native')>('react-native').View }));
jest.mock('../../../../theme/ThemeContext', () => ({ useTheme: () => ({ c: {} }) }));
jest.mock('../../../habits/components/IlustracionDeHabito', () => ({ IlustracionDeHabito: () => null }));
let mockReducido = false;
jest.mock('react-native-reanimated', () => ({ ...jest.requireActual<object>('react-native-reanimated/mock'), useReducedMotion: () => mockReducido }));

import { BienvenidaDeHoy } from '../BienvenidaDeHoy';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let raiz: ReactTestRenderer;
const base = { diaPrograma: 12, fechaDeHoy: '2026-12-28', fase: 'reposo' as const, voz: null, bloqueDeVoz: null, onCerrar: () => {} };
const gesto = () => raiz.root.findAll(n => n.props.testID === 'aureo-doble')[0].props.gesto;
const unaVuelta = (ms = 3618) => act(() => jest.advanceTimersByTime(ms));

afterEach(() => {
  mockReducido = false;
  act(() => raiz.unmount());
  jest.useRealTimers();
});

describe('los gestos de la Bienvenida', () => {
  it('saluda, comenta el día con lo que llegó mientras saludaba y queda en reposo', () => {
    jest.useFakeTimers();
    act(() => void (raiz = TestRenderer.create(React.createElement(BienvenidaDeHoy, base))));
    expect(gesto()).toBe('llega');
    act(() => raiz.update(React.createElement(BienvenidaDeHoy, { ...base, comentario: 'celebra' as const })));
    expect(gesto()).toBe('llega');
    unaVuelta(2320);
    expect(gesto()).toBe('celebra');
    unaVuelta();
    expect(gesto()).toBe('reposo');
  });

  it('sin nada que comentar, de la llegada pasa a reposo y después va alternando gestos con un descanso', () => {
    jest.useFakeTimers();
    act(() => void (raiz = TestRenderer.create(React.createElement(BienvenidaDeHoy, base))));
    unaVuelta(2320);
    expect(gesto()).toBe('reposo');
    for (const esperado of ['celebra', 'saluda', 'piensa', 'celebra']) {
      unaVuelta(1800);
      expect(gesto()).toBe(esperado);
      unaVuelta();
      expect(gesto()).toBe('reposo');
    }
  });

  it('con «reducir movimiento» o con la voz de SER abierta no hay ronda', () => {
    jest.useFakeTimers();
    mockReducido = true;
    act(() => void (raiz = TestRenderer.create(React.createElement(BienvenidaDeHoy, base))));
    unaVuelta(2320);
    unaVuelta(20_000);
    expect(gesto()).toBe('reposo');
    mockReducido = false;
    act(() => raiz.unmount());
    act(() => void (raiz = TestRenderer.create(React.createElement(BienvenidaDeHoy, { ...base, fase: 'escuchando' as const }))));
    const alEscuchar = gesto();
    unaVuelta(30_000);
    expect(gesto()).toBe(alEscuchar);
  });
});
