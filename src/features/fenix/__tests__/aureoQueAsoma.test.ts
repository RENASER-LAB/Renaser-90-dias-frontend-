/** Al registrar un hábito Áureo se asoma, celebra y se va (dueño, 29/12). */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('react-native-reanimated', () => ({ ...jest.requireActual<object>('react-native-reanimated/mock'), useReducedMotion: () => false }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('../../../theme/ThemeContext', () => ({ useTheme: () => ({ c: {}, mode: 'light' }) }));
jest.mock('../../../components/TabBar', () => ({ aireDebajoDeLaBarra: () => 8 }));
jest.mock('../../alarmas/pantalla/dibujosDeHabito', () => ({ leerDibujos: async () => ({ d: 'despertar', g: 'gimnasio' }) }));
jest.mock('../components/Aureo', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return { Aureo: (p: object) => R.createElement(View, { ...p, testID: 'aureo-doble' }) };
});

import { avisarHabitoCumplido, avisarHabitoMarcadoSinRed } from '../../habits/eventos/habitoCumplido';
import { AureoQueAsoma } from '../components/AureoQueAsoma';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let raiz: ReactTestRenderer;
const asomado = () => raiz.root.findAll(n => n.props.testID === 'aureo-doble')[0]?.props.gesto as string | undefined;
/* De a poco: dentro de un solo `act` los cambios de estado se juntan al final y los relojes arrancarían tarde. */
const pasan = async (ms: number) => {
  for (let i = 0; i < ms; i += 50) await act(async () => void (await jest.advanceTimersByTimeAsync(50)));
};

beforeEach(() => {
  jest.useFakeTimers();
  act(() => void (raiz = TestRenderer.create(React.createElement(AureoQueAsoma))));
});
afterEach(() => {
  act(() => raiz.unmount());
  jest.useRealTimers();
});

describe('Áureo se asoma al registrar', () => {
  it('espera a que se vaya la hoja, celebra y se va solo', async () => {
    avisarHabitoCumplido({ registroId: '1', puntosOtorgados: 10, habitoId: 'g' });
    await pasan(200);
    expect(asomado()).toBeUndefined();
    await pasan(50);
    expect(asomado()).toBe('celebra');
    await pasan(3300);
    expect(asomado()).toBeUndefined();
  });

  it('al despertar saluda; dos seguidos no se apilan y manda el último', async () => {
    avisarHabitoCumplido({ registroId: '1', puntosOtorgados: 10, habitoId: 'd' });
    await pasan(1500);
    expect(asomado()).toBe('saluda');
    avisarHabitoCumplido({ registroId: '2', puntosOtorgados: 10, habitoId: 'g' });
    await pasan(2500);
    expect(raiz.root.findAll(n => n.props.testID === 'aureo-doble' && typeof n.type !== 'string')).toHaveLength(1);
    expect(asomado()).toBe('celebra');
    await pasan(1200);
    expect(asomado()).toBeUndefined();
  });

  it('ni lo marcado sin señal ni lo que confirma la cola lo despiertan', async () => {
    avisarHabitoMarcadoSinRed({ registroId: '3', habitoId: 'g' });
    avisarHabitoCumplido({ registroId: '3', puntosOtorgados: 10, habitoId: 'g', desdeLaCola: true });
    await pasan(1000);
    expect(asomado()).toBeUndefined();
  });

  it('deja de escuchar al salir', async () => {
    const queja = jest.spyOn(console, 'error').mockImplementation(() => {});
    act(() => raiz.unmount());
    avisarHabitoCumplido({ registroId: '4', puntosOtorgados: 10 });
    await pasan(1000);
    expect(queja).not.toHaveBeenCalled();
    queja.mockRestore();
    act(() => void (raiz = TestRenderer.create(React.createElement(AureoQueAsoma))));
    expect(asomado()).toBeUndefined();
  });
});
