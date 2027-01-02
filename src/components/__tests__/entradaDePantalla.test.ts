/**
 * La entrada de Hoy, Plan y Entrenar (28/12). Si falla: vuelve a correr al regresar o al refrescar, o el contenido puede quedar invisible
 * cuando la animación no corre.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.unmock('../../features/auth/hooks/useEntradaAsentada');
jest.mock('react-native-reanimated', () => {
  const doble = require('react-native-reanimated/mock');
  const { useRef } = require('react');
  // La animación que nunca avanza: el valor se queda en 0.
  return {
    ...doble,
    useReducedMotion: () => false,
    useSharedValue: (inicial: number) => useRef(doble.useSharedValue(inicial)).current,
    withDelay: () => 0,
    withTiming: () => 0,
  };
});

import { EntradaDePantalla, entradaPendiente, reiniciarEntradas, VENTANA_DE_ENTRADA_MS } from '../EntradaDePantalla';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let arbol: ReactTestRenderer;
const bloque = (lista = true, indice = 0) =>
  React.createElement(EntradaDePantalla, { pantalla: 'plan', indice, lista, children: React.createElement(Text, null, 'Tu semana') });
const montar = (elemento: React.ReactElement) => act(() => void (arbol = TestRenderer.create(elemento)));
const opacidad = () => StyleSheet.flatten(arbol.root.findAll(n => n.type === Text)[0].parent!.props.style)?.opacity;
const pasan = (ms: number) => act(() => jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  reiniciarEntradas();
});
afterEach(() => {
  act(() => arbol.unmount());
  jest.useRealTimers();
});

describe('la entrada de una pantalla', () => {
  it.each([0, 5, 9])('el bloque %i se ve aunque la animación no corra', indice => {
    montar(bloque(true, indice));
    expect(opacidad()).toBe(0);
    pasan(700);
    expect(opacidad()).toBe(1);
  });

  it('corre una sola vez: al volver a dibujarse la pantalla ya no entra', () => {
    montar(bloque());
    pasan(VENTANA_DE_ENTRADA_MS);
    expect(entradaPendiente('plan')).toBe(false);
    expect(entradaPendiente('hoy')).toBe(true);
    act(() => arbol.unmount());
    montar(bloque());
    expect(opacidad()).toBeUndefined();
  });

  it('refrescar no la repite: el bloque sigue visible', () => {
    montar(bloque());
    pasan(700);
    act(() => arbol.update(bloque()));
    expect(opacidad()).toBe(1);
  });

  it('si otra vista la reemplaza antes de terminar (la Bienvenida), todavía no cuenta como vista', () => {
    montar(bloque());
    pasan(200);
    act(() => arbol.unmount());
    pasan(VENTANA_DE_ENTRADA_MS);
    expect(entradaPendiente('plan')).toBe(true);
  });

  it('con el contenido escondido espera: la ventana empieza cuando se ve', () => {
    montar(bloque(false));
    pasan(VENTANA_DE_ENTRADA_MS * 2);
    expect(entradaPendiente('plan')).toBe(true);
    act(() => arbol.update(bloque(true)));
    pasan(700);
    expect(opacidad()).toBe(1);
  });
});

// Closes #384: en un teléfono lento, cambiar el estilo animado por uno fijo lo congelaba en su último valor y Hoy quedaba en blanco para siempre.
describe('el estilo animado nunca se quita', () => {
  it.each(['components/EntradaDePantalla.tsx', 'features/auth/components/EntradaEscalonada.tsx'])('%s', archivo => {
    const fuente = fs.readFileSync(path.join(__dirname, '../..', archivo), 'utf-8');
    expect(fuente).toContain('<Animated.View style={[style, asentada && VISIBLE, estilo]}>');
    expect(fuente).toContain('useEntradaAsentada(progreso, ');
  });
  it('el seguro termina la animación, no la reemplaza', () => {
    expect(fs.readFileSync(path.join(__dirname, '../../features/auth/hooks/useEntradaAsentada.ts'), 'utf-8')).toContain('progreso.set(1);');
  });
});

describe('las tres pantallas la usan', () => {
  it.each([
    ['screens/HoyScreen.tsx', 'hoy', 6],
    ['screens/PlanScreen.tsx', 'plan', 3],
    ['features/training/components/TrainingPorHora.tsx', 'entrenar', 4],
  ])('%s', (archivo, pantalla, bloques) => {
    const fuente = fs.readFileSync(path.join(__dirname, '../..', archivo as string), 'utf-8');
    expect(fuente.split(`<EntradaDePantalla pantalla="${pantalla}"`).length - 1).toBe(bloques);
  });
});
