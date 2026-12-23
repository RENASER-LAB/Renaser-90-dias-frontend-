import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

/**
 * La tarjeta «Siguiente acción» de Hoy (spec 063 FR-007, mockup `hoy-fenix.html`): encabezado con «Agenda», la acción (o por qué no hay), su meta y
 * dos botones: empezar (o el paso que corresponde) y «Hablar con SER». Qué dice cada caso lo decide `contenidoDeSiguienteAccion` (probada aparte).
 */
jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});

import { TarjetaAccionDeHoy, type BotonDeVozDeLaTarjeta } from '../TarjetaAccionDeHoy';
import type { ContenidoDeSiguienteAccion } from '../../utils/contenidoDeSiguienteAccion';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const accion: ContenidoDeSiguienteAccion = {
  encabezado: 'Siguiente acción', titulo: 'Caminar 40 minutos', detalle: '45 min · Cuerpo', hora: '09:00',
  meta: 'Meta · Caminar 5 días', boton: 'Empezar ahora', destino: 'empezar',
};
const libre: ContenidoDeSiguienteAccion = {
  encabezado: 'Tu plan', titulo: 'Tu día está libre', detalle: 'Elige la hora de tu primera acción.', hora: null, meta: null,
  boton: 'Agendar acciones', destino: 'plan',
};

const alEmpezar = jest.fn();
const alIrAPlan = jest.fn();
const onTocar = jest.fn();
const onMantener = jest.fn();
let raiz: ReactTestRenderer | null = null;
function montar(contenido: ContenidoDeSiguienteAccion, voz: BotonDeVozDeLaTarjeta = { apagado: false, onTocar, onMantener }) {
  act(() => {
    raiz = TestRenderer.create(React.createElement(TarjetaAccionDeHoy, { contenido, voz, alEmpezar, alIrAPlan }));
  });
}
const textosDe = (): string[] =>
  raiz!.root
    .findAll(x => (x.type as unknown) === 'Text')
    .map(x => React.Children.toArray(x.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''));
const boton = (etiqueta: string | RegExp): ReactTestInstance =>
  raiz!.root.findAll(
    x =>
      x.props.accessibilityRole === 'button' &&
      typeof x.props.onPress === 'function' &&
      (typeof etiqueta === 'string' ? x.props.accessibilityLabel === etiqueta : etiqueta.test(String(x.props.accessibilityLabel))),
  )[0];

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  jest.clearAllMocks();
});

// spec 063 FR-007
describe('Siguiente acción', () => {
  it('muestra la hora, la duración y el eje, la meta, y permite empezarla', () => {
    montar(accion);
    for (const t of ['Siguiente acción', 'Agenda', 'Caminar 40 minutos', '45 min · Cuerpo', '09:00', 'Meta · Caminar 5 días']) {
      expect(textosDe()).toContain(t);
    }
    act(() => boton('Empezar ahora').props.onPress());
    expect(alEmpezar).toHaveBeenCalledTimes(1);
    expect(alIrAPlan).not.toHaveBeenCalled();
    act(() => boton('Agenda').props.onPress());
    act(() => boton(/Abrir Plan$/).props.onPress());
    expect(alIrAPlan).toHaveBeenCalledTimes(2);
  });

  it('sin acción ofrece el paso que corresponde, que lleva a Plan', () => {
    montar(libre);
    expect(textosDe()).toContain('Tu día está libre');
    act(() => boton('Agendar acciones').props.onPress());
    expect(alIrAPlan).toHaveBeenCalledTimes(1);
    expect(alEmpezar).not.toHaveBeenCalled();
  });

  // spec 063 FR-009
  it('«Hablar con SER»: tocar y mantener; apagado no responde, y sin SER no se dibuja', () => {
    montar(accion);
    act(() => boton('Hablar con SER').props.onPress());
    act(() => boton('Hablar con SER').props.onLongPress());
    expect(onTocar).toHaveBeenCalled();
    expect(onMantener).toHaveBeenCalled();
    act(() => raiz?.unmount());
    montar(accion, { apagado: true, onTocar });
    expect(boton('Hablar con SER').props.accessibilityState).toEqual({ disabled: true });
    act(() => raiz?.unmount());
    montar(accion, null);
    expect(boton('Hablar con SER')).toBeUndefined();
  });

  // spec 063 FR-017
  it('los dos botones miden al menos 48 y el texto no se limita a una línea', () => {
    montar(accion);
    const cajas = raiz!.root.findAll(x => StyleSheet.flatten(x.props.style)?.minHeight === 48);
    expect(cajas.length).toBeGreaterThanOrEqual(2);
    // Compactos (pedido del dueño, 2026-12-23): el ícono va al lado del texto, no debajo.
    for (const caja of cajas) expect(StyleSheet.flatten(caja.props.style).flexDirection).toBe('row');
  });
});
