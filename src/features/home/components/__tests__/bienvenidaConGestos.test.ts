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
jest.mock('../../../../components/Icon', () => ({ Icon: () => null }));

import { BienvenidaDeHoy } from '../BienvenidaDeHoy';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let raiz: ReactTestRenderer;
const base = { diaPrograma: 12, fechaDeHoy: '2026-12-28', fase: 'reposo' as const, voz: null, bloqueDeVoz: null, onCerrar: () => {} };
const gesto = () => raiz.root.findAll(n => n.props.testID === 'aureo-doble')[0].props.gesto;
const unaVuelta = () => act(() => jest.advanceTimersByTime(3618));

afterEach(() => {
  act(() => raiz.unmount());
  jest.useRealTimers();
});

describe('los gestos de la Bienvenida', () => {
  it('saluda, comenta el día con lo que llegó mientras saludaba y queda en reposo', () => {
    jest.useFakeTimers();
    act(() => void (raiz = TestRenderer.create(React.createElement(BienvenidaDeHoy, base))));
    expect(gesto()).toBe('saluda');
    act(() => raiz.update(React.createElement(BienvenidaDeHoy, { ...base, comentario: 'celebra' as const })));
    expect(gesto()).toBe('saluda');
    unaVuelta();
    expect(gesto()).toBe('celebra');
    unaVuelta();
    expect(gesto()).toBe('reposo');
  });

  it('sin nada que comentar, del saludo pasa a reposo', () => {
    jest.useFakeTimers();
    act(() => void (raiz = TestRenderer.create(React.createElement(BienvenidaDeHoy, base))));
    unaVuelta();
    expect(gesto()).toBe('reposo');
  });
});
