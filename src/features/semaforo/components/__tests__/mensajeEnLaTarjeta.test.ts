import { fuentes } from '../../../../theme/fuentes';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import { Image } from 'expo-image';

/**
 * El mensaje del día en la tarjeta del semáforo de Hoy (spec 006 del backend, T026–T027).
 *
 * Lo que se fija (spec 063): la tarjeta de Yo no dibuja el mensaje (está en el detalle del semáforo); el
 * mensaje es el texto del servidor, sin el sticker del búho; con «reducir movimiento» no hay fundido.
 */

let mockReducido = false;

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
jest.mock('../graficos', () => ({ GraficoDeDias: () => null, GraficoDeSemanas: () => null }));
/* Mismo doble de Reanimated que `jest.setup.js`, pero con «reducir movimiento» a voluntad de la prueba. */
jest.mock('react-native-reanimated', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doble: any = jest.requireActual('react-native-reanimated/mock');
  const { useRef } = jest.requireActual<typeof import('react')>('react');
  return {
    ...doble,
    useReducedMotion: () => mockReducido,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    useSharedValue: (inicial: any) => {
      const ref = useRef<unknown>(null);
      if (ref.current === null) ref.current = doble.useSharedValue(inicial);
      return ref.current;
    },
  };
});

import { formatearPorcentaje } from '../../utils/lecturaDelSemaforo';
import { TarjetaSemaforoHoy } from '../TarjetaSemaforoHoy';
import type { MensajeDelSemaforo as MensajeDto, SemaforoDeHoy } from '../../types/semaforo.types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const MENSAJE: MensajeDto = {
  id: 'a011',
  texto: 'María, faltan 2 para avanzar de color. Empieza por lo más sencillo y recupera movimiento.',
  sticker: 'azul-reloj',
};

const SEMAFORO: SemaforoDeHoy = {
  color: 'AMARILLO',
  etiqueta: 'Requiere atención',
  porcentaje: 71.4,
  diasConDatos: 6,
  pausado: false,
  dias: null,
  mensaje: null,
};

let raiz: ReactTestRenderer | null = null;

function dibujar(elemento: React.ReactElement): ReactTestRenderer {
  act(() => {
    raiz = TestRenderer.create(elemento);
  });
  return raiz!;
}

const tarjeta = (semaforo: SemaforoDeHoy) =>
  dibujar(React.createElement(TarjetaSemaforoHoy, { semaforo, dias: null, onAbrir: () => undefined }));

const textos = (r: ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => React.Children.toArray(n.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''));

const etiquetaDeLaTarjeta = (r: ReactTestRenderer): string =>
  r.root.findAll(n => n.props.accessibilityRole === 'button' && typeof n.props.onPress === 'function')[0].props.accessibilityLabel;

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  mockReducido = false;
});

// spec 063 FR-014
describe('el mensaje del día no se dibuja (pedido del dueño, 2026-12-23: «no la leen, quítala»)', () => {
  /* Spec 063 (2026-12-23): el mockup de Yo no lleva el mensaje en la fila; pasó al detalle, como cita y sin el búho. */
  it('la tarjeta de Yo no lo dibuja: con o sin mensaje dice lo mismo', () => {
    const conMensaje = textos(tarjeta({ ...SEMAFORO, mensaje: MENSAJE }));
    act(() => raiz?.unmount());
    const sinMensaje = textos(tarjeta(SEMAFORO));
    expect(conMensaje).toEqual(sinMensaje);
    expect(sinMensaje).toEqual(expect.arrayContaining(['Tu semáforo', 'Requiere atención', formatearPorcentaje(71.4)]));
    expect(etiquetaDeLaTarjeta(raiz!)).toBe(
      `Abrir tu semáforo de los últimos 7 días. Requiere atención, ${formatearPorcentaje(71.4)}. 6 de 7 días con datos.`,
    );
  });
});
