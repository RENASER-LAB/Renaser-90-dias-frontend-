/** La pantalla: con video y música, y lo que queda cuando no puede o no debe haberlos. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space }) };
});
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('../../../../utils/tacto', () => ({ tacto: { logro: jest.fn(), seleccion: jest.fn() } }));
let mockReducido = false;
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  default: { View: 'View' },
  useReducedMotion: () => mockReducido,
  useSharedValue: (v: number) => ({ get: () => v, set: () => undefined }),
  useAnimatedStyle: () => ({}),
  withTiming: (v: number) => v,
  withDelay: (_: number, v: number) => v,
  ReduceMotion: { Never: 'never' },
  Easing: { bezier: () => undefined, out: () => undefined, inOut: () => undefined, cubic: undefined },
}));
jest.mock('../escenas', () => ({ escenaDe: () => ({ video: 1, cuadro: 2, musica: 3 }) }));
let mockFallaElAudio = false;
const mockMusica = { volume: 1, muted: false, play: jest.fn(), pause: jest.fn(), remove: jest.fn() };
const mockModo = jest.fn(async (_modo: object) => undefined);
jest.mock('expo-audio', () => ({
  createAudioPlayer: () => {
    if (mockFallaElAudio) throw new Error('sin audio');
    return mockMusica;
  },
  setAudioModeAsync: (modo: object) => mockModo(modo),
}));
let mockModuloNativo: object | null = {};
jest.mock('expo', () => ({ requireOptionalNativeModule: () => mockModuloNativo }));

const mockOyentes: Record<string, (e: unknown) => void> = {};
const mockReproductor = {
  loop: true,
  volume: 1,
  muted: false,
  audioMixingMode: '',
  showNowPlayingNotification: true,
  timeUpdateEventInterval: 0,
  play: jest.fn(),
  pause: jest.fn(),
  addListener: (nombre: string, f: (e: unknown) => void) => {
    mockOyentes[nombre] = f;
    return { remove: jest.fn() };
  },
};
jest.mock('expo-video', () => {
  const R = jest.requireActual<typeof import('react')>('react');
  return {
    useVideoPlayer: (_f: unknown, preparar: (p: unknown) => void) => {
      R.useState(() => preparar(mockReproductor));
      return mockReproductor;
    },
    VideoView: () => R.createElement('VideoDeLaEscena'),
  };
});

import AsyncStorage from '@react-native-async-storage/async-storage';
import { PantallaDeCelebracion } from '../PantallaDeCelebracion';
import type { ContenidoDeCelebracion } from '../utils/reglas';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const contenido: ContenidoDeCelebracion = {
  escena: 'semana', ceja: 'Semana 3 · Cuerpo', titulo: 'Semana cerrada', linea: 'Cumpliste todas tus acciones.', cifras: [{ valor: '9/10', rotulo: 'Tu nota' }], barra: null,
};
const alCerrar = jest.fn();
let raiz: ReactTestRenderer | null = null;
async function montar() {
  await act(async () => {
    raiz = TestRenderer.create(React.createElement(PantallaDeCelebracion, { contenido, alCerrar }));
  });
}
async function arrancar() {
  act(() => mockOyentes.playingChange({ isPlaying: true }));
  await act(async () => { jest.advanceTimersByTime(200); });
}
const con = (etiqueta: string) => raiz!.root.findAll(n => (n.props.accessibilityLabel === etiqueta || n.props.label === etiqueta) && typeof n.props.onPress === 'function');
const hayVideo = () => raiz!.root.findAll(n => (n.type as unknown) === 'VideoDeLaEscena').length > 0;
const hayCuadro = () => raiz!.root.findAll(n => n.props.testID === 'ultimo-cuadro').length > 0;
const hayTitulo = () => raiz!.root.findAll(n => n.props.children === 'Semana cerrada').length > 0;

beforeEach(async () => {
  jest.useFakeTimers();
  mockReducido = false;
  mockModuloNativo = {};
  mockFallaElAudio = false;
  mockMusica.volume = 1;
  mockMusica.muted = false;
  mockMusica.play.mockReset();
  mockMusica.pause.mockReset();
  mockModo.mockClear();
  alCerrar.mockReset();
  await AsyncStorage.clear();
});
afterEach(() => {
  act(() => raiz?.unmount());
  jest.useRealTimers();
});

// spec 058 FR-030
describe('sin video', () => {
  it.each([
    ['con «reducir movimiento»', () => { mockReducido = true; }],
    ['en una instalación sin el módulo nativo', () => { mockModuloNativo = null; }],
  ])('%s: el último cuadro y el texto de una vez, sin música', async (_n, preparar) => {
    preparar();
    await montar();
    expect(hayCuadro()).toBe(true);
    expect(hayTitulo()).toBe(true);
    expect(hayVideo()).toBe(false);
    expect(con('Silenciar la música')).toHaveLength(0);
    expect(con('Volver a mi plan').length).toBeGreaterThan(0);
  });

  it('si el video falla o no arranca, queda el cuadro con el texto', async () => {
    await montar();
    act(() => mockOyentes.statusChange({ status: 'error' }));
    expect(hayCuadro()).toBe(true);
    expect(hayTitulo()).toBe(true);
    act(() => raiz?.unmount());
    await montar();
    act(() => { jest.advanceTimersByTime(3100); });
    expect(hayCuadro()).toBe(true);
    expect(hayTitulo()).toBe(true);
  });
});

describe('con video', () => {
  // spec 058 FR-029
  it('el texto entra al final de la escena', async () => {
    // Mientras corre la escena, nada la tapa: el fondo del texto entra con el texto, y debajo está el primer cuadro (sin parpadeo en blanco).
    const hay = (id: string) => raiz!.root.findAll(n => n.props.testID === id).length > 0;
    await montar();
    expect(hayVideo()).toBe(true);
    expect(hayTitulo()).toBe(false);
    expect([hay('fondo-del-texto'), hay('primer-cuadro')]).toEqual([false, true]);
    act(() => mockOyentes.timeUpdate({ currentTime: 2 }));
    expect(hayTitulo()).toBe(false);
    act(() => mockOyentes.timeUpdate({ currentTime: 4 }));
    expect(hayTitulo()).toBe(true);
    expect(hay('fondo-del-texto')).toBe(true);
  });

  // spec 058 FR-031
  it('el video va mudo y la música arranca recién cuando el video se reproduce, sin sonar en silencio y mezclada', async () => {
    await montar();
    expect(mockReproductor).toMatchObject({ muted: true, loop: false, audioMixingMode: 'mixWithOthers' });
    await act(async () => { jest.advanceTimersByTime(500); });
    expect(mockMusica.play).not.toHaveBeenCalled();
    await arrancar();
    expect(mockModo).toHaveBeenLastCalledWith({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
    expect(mockMusica.play).toHaveBeenCalledTimes(1);
    expect(mockMusica).toMatchObject({ volume: 0.8, muted: false });
  });

  // spec 058 FR-031
  it('al parar el video se vuelve a poner el modo silencio y la música no empieza de nuevo; al salir queda el modo de siempre', async () => {
    await montar();
    await arrancar();
    mockModo.mockClear();
    await act(async () => {
      mockOyentes.playingChange({ isPlaying: false });
    });
    await act(async () => { jest.advanceTimersByTime(200); });
    expect(mockModo).toHaveBeenLastCalledWith({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
    expect(mockMusica.play).toHaveBeenCalledTimes(1);
    act(() => raiz?.unmount());
    expect(mockModo).toHaveBeenLastCalledWith({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' });
    expect(mockMusica.remove).toHaveBeenCalled();
  });

  // spec 058 FR-031
  it('si el audio falla, la escena sigue sin música', async () => {
    mockFallaElAudio = true;
    await montar();
    await arrancar();
    act(() => mockOyentes.playToEnd({}));
    expect(hayVideo()).toBe(true);
    expect(hayTitulo()).toBe(true);
    expect(mockMusica.play).not.toHaveBeenCalled();
  });

  // spec 058 FR-031
  it('al saltar la música baja en 300 ms, no en seco', async () => {
    await montar();
    await arrancar();
    act(() => con('Saltar al final')[0].props.onPress());
    expect(hayTitulo()).toBe(true);
    act(() => { jest.advanceTimersByTime(150); });
    expect(mockMusica.volume).toBeGreaterThan(0);
    expect(mockMusica.volume).toBeLessThan(0.8);
    expect(mockMusica.pause).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(200); });
    expect(mockMusica.volume).toBe(0);
    expect(mockMusica.pause).toHaveBeenCalled();
  });

  // spec 058 FR-031
  it('al cerrar espera a que la música baje', async () => {
    await montar();
    await arrancar();
    act(() => mockOyentes.playToEnd({}));
    act(() => con('Volver a mi plan')[0].props.onPress({}));
    expect(alCerrar).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(320); });
    expect(alCerrar).toHaveBeenCalledTimes(1);
    expect(mockMusica.volume).toBe(0);
  });

  // spec 058 FR-031
  it('el botón silencia, y el teléfono lo recuerda', async () => {
    await montar();
    await arrancar();
    await act(async () => { con('Silenciar la música')[0].props.onPress(); });
    expect(mockMusica.muted).toBe(true);
    act(() => raiz?.unmount());
    mockMusica.muted = false;
    await montar();
    await arrancar();
    expect(mockMusica.muted).toBe(true);
    expect(con('Activar la música').length).toBeGreaterThan(0);
  });
});
