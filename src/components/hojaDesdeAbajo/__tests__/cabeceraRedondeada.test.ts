import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

/** La cabecera `redondeada` es solo de las hojas de Plan: sin pedirla, la hoja de toda la app no cambia. */

jest.mock('../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../theme/tokens')>('../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }) };
});
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

import { fuentes } from '../../../theme/fuentes';
import { HojaDesdeAbajo } from '../HojaDesdeAbajo';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: ReactTestRenderer | null = null;
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
});

function letraDelTitulo(redondeada?: boolean): string | undefined {
  act(() => {
    raiz = TestRenderer.create(
      React.createElement(HojaDesdeAbajo, { visible: true, alCerrar: () => undefined, titulo: 'Título', redondeada, children: React.createElement(Text, null, 'x') }),
    );
  });
  const titulo = raiz!.root.findAll(n => (n.type as unknown) === 'Text' && n.props.accessibilityRole === 'header')[0];
  return (StyleSheet.flatten(titulo.props.style) as { fontFamily?: string }).fontFamily;
}

// spec 058 FR-027
describe('HojaDesdeAbajo: cabecera redondeada', () => {
  it('solo quien la pide lleva el título en Nunito', () => {
    expect(letraDelTitulo()).not.toBe(fuentes.redondaFuerte);
    act(() => raiz?.unmount());
    expect(letraDelTitulo(true)).toBe(fuentes.redondaFuerte);
  });

  it('la de Plan no dibuja la agarradera; la de siempre sí', () => {
    const agarraderaVisible = () =>
      raiz!.root.findAll(n => (n.type as unknown) === 'View' && (StyleSheet.flatten(n.props.style) as { width?: number } | undefined)?.width === 36)
        .map(n => (StyleSheet.flatten(n.props.style) as { backgroundColor?: string }).backgroundColor);
    letraDelTitulo();
    expect(agarraderaVisible()).not.toContain('transparent');
    act(() => raiz?.unmount());
    letraDelTitulo(true);
    expect(agarraderaVisible()).toContain('transparent');
  });
});
