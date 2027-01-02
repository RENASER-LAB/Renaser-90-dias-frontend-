/**
 * Issue #317: al volver de segundo plano la animación de entrada puede no terminar y el login quedaba transparente (los campos estaban, pero
 * no se veían). Si falla: `EntradaEscalonada` volvió a depender de que la animación termine para mostrar su contenido.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.unmock('../hooks/useEntradaAsentada');
jest.mock('react-native-reanimated', () => {
  const doble = require('react-native-reanimated/mock');
  // La animación que nunca avanza: el valor se queda en 0.
  const { useRef } = require('react');
  return {
    ...doble,
    useReducedMotion: () => false,
    useSharedValue: (inicial: number) => useRef(doble.useSharedValue(inicial)).current,
    withDelay: () => 0,
    withTiming: () => 0,
  };
});

import { EntradaEscalonada } from '../components/EntradaEscalonada';

const opacidadDe = (arbol: ReactTestRenderer) => StyleSheet.flatten(arbol.root.findAll(n => n.type === Text)[0].parent!.props.style).opacity;

describe('el bloque del login se ve aunque la animación no termine', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([0, 1, 2])('el bloque %i queda visible antes de medio segundo', indice => {
    let arbol!: ReactTestRenderer;
    act(() => {
      arbol = TestRenderer.create(React.createElement(EntradaEscalonada, { indice, children: React.createElement(Text, null, 'Ingresar') }));
    });
    expect(opacidadDe(arbol)).toBe(0);
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(opacidadDe(arbol)).toBe(1);
    act(() => arbol.unmount());
  });
});
