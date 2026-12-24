import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { ScrollView } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

/**
 * La rueda de la hora también se toca (2026-12-21, mockup de Entrenar: «Desliza o toca un número para elegirlo»). Antes solo se deslizaba: quien no
 * podía hacer el gesto, o usaba el lector de pantalla, no tenía cómo elegir.
 */
jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});

import { RuedaHoraPicker } from '../RuedaHoraPicker';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: ReactTestRenderer | null = null;

function montar(hora: number, minuto: number) {
  const onCambiar = jest.fn<(h: number, m: number) => void>();
  act(() => {
    raiz = TestRenderer.create(React.createElement(RuedaHoraPicker, { horaInicial: hora, minutoInicial: minuto, onCambiar }));
  });
  return onCambiar;
}
const numero = (nombre: string) => raiz!.root.findAll(n => typeof n.props.onPress === 'function' && n.props.accessibilityLabel === nombre)[0];

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  jest.useRealTimers();
});

describe('la rueda de la hora', () => {
  it('tocar un número lo elige en el acto, conservando el otro', () => {
    const onCambiar = montar(7, 15);
    act(() => numero('Hora 09').props.onPress());
    expect(onCambiar).toHaveBeenLastCalledWith(9, 15);
    act(() => numero('Minuto 40').props.onPress());
    expect(onCambiar).toHaveBeenLastCalledWith(9, 40);
  });

  it('dice cuál está elegido', () => {
    montar(7, 15);
    expect(numero('Hora 07').props.accessibilityState).toEqual({ selected: true });
    expect(numero('Hora 08').props.accessibilityState).toEqual({ selected: false });
  });

  it('a las 23 no ofrece pasar de las 23:40 (D-122)', () => {
    const onCambiar = montar(22, 55);
    act(() => numero('Hora 23').props.onPress());
    expect(onCambiar).toHaveBeenLastCalledWith(23, 40);
    expect(numero('Minuto 40')).toBeDefined();
    expect(numero('Minuto 41')).toBeUndefined();
  });

  it('un toque justo después de deslizar no se pierde: el aviso que esperaba traía el valor de antes', () => {
    jest.useFakeTimers();
    const onCambiar = montar(7, 0);
    const [horas] = raiz!.root.findAll(n => n.type === ScrollView);
    act(() => horas.props.onScroll({ nativeEvent: { contentOffset: { y: 44 * 8, x: 0 } } }));
    act(() => numero('Hora 10').props.onPress());
    act(() => { jest.advanceTimersByTime(500); });
    expect(onCambiar).toHaveBeenLastCalledWith(10, 0);
  });
});
