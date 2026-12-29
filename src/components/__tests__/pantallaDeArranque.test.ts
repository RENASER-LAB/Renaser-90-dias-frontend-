/** Al abrir la app solo se ve el logo: el botón de SER no aparece suelto sobre la pantalla vacía (dueño, 2026-12-29). */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

const mockTema = { mode: 'light' as 'light' | 'dark' };
jest.mock('../../theme/ThemeContext', () => ({ useTheme: () => ({ c: { bg: '#fff', textStrong: '#F1E9DC' }, mode: mockTema.mode }) }));

import { useSerEnLaCabecera } from '../../features/renasia/state/serEnLaCabecera';
import { PantallaDeArranque } from '../PantallaDeArranque';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let raiz: ReactTestRenderer;
let escondido: boolean;
function BotonDeSer() {
  escondido = useSerEnLaCabecera();
  return null;
}
const dibujar = (abriendo: boolean) => React.createElement(React.Fragment, null, abriendo ? React.createElement(PantallaDeArranque) : null, React.createElement(BotonDeSer));

afterEach(() => {
  act(() => raiz.unmount());
  mockTema.mode = 'light';
});

describe('la pantalla de arranque', () => {
  it('esconde el botón de SER mientras está, y lo devuelve al irse', () => {
    act(() => void (raiz = TestRenderer.create(dibujar(true))));
    expect(escondido).toBe(true);
    act(() => raiz.update(dibujar(false)));
    expect(escondido).toBe(false);
  });

  it('el logo se lee también en modo oscuro', () => {
    const tinte = () => raiz.root.findAll(n => n.props?.resizeMode === 'contain')[0].props.tintColor;
    act(() => void (raiz = TestRenderer.create(dibujar(true))));
    expect(tinte()).toBeUndefined();
    act(() => raiz.unmount());
    mockTema.mode = 'dark';
    act(() => void (raiz = TestRenderer.create(dibujar(true))));
    expect(tinte()).toBe('#F1E9DC');
  });
});
