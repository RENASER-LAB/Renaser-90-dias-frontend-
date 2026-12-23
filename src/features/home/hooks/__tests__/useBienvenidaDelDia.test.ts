import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Linking } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
const mockHoy = { enfocada: true };
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => mockHoy.enfocada }));
const mockAviso = { respuesta: null as unknown, rutaEn: null as number | null };
jest.mock('expo-notifications', () => ({ getLastNotificationResponseAsync: () => Promise.resolve(mockAviso.respuesta) }));
jest.mock('../../../mentor/notificaciones/rutaDeAviso', () => ({ momentoDeLaUltimaRutaDeAviso: () => mockAviso.rutaEn }));

import { marcarCapaObligatoria, olvidarCapasObligatorias } from '../../../../navigation/capasObligatorias';
import { claveDelDia } from '../../../fenix/utils/hitosDelFenix';
import { CLAVE_DE_LA_BIENVENIDA, ESPERA_A_LOS_AVISOS_MS, useBienvenidaDelDia } from '../useBienvenidaDelDia';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: ReactTestRenderer | null = null;
let ultimo: ReturnType<typeof useBienvenidaDelDia>;
function Sonda() {
  ultimo = useBienvenidaDelDia('u1');
  return null;
}
async function abrirLaApp() {
  await act(async () => {
    raiz = TestRenderer.create(React.createElement(Sonda));
  });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ESPERA_A_LOS_AVISOS_MS + 50);
  });
}
const cerrarLaApp = () => act(() => raiz?.unmount());

beforeEach(async () => {
  jest.useFakeTimers();
  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  await AsyncStorage.clear();
});
afterEach(() => {
  cerrarLaApp();
  raiz = null;
  mockHoy.enfocada = true;
  mockAviso.respuesta = null;
  mockAviso.rutaEn = null;
  olvidarCapasObligatorias();
  jest.useRealTimers();
});

// spec 063 FR-004
describe('la Bienvenida, una vez al día por persona', () => {
  it('sale la primera vez, queda anotada con la fecha y no vuelve el mismo día', async () => {
    await abrirLaApp();
    expect(ultimo.visible).toBe(true);
    expect(await AsyncStorage.getItem(CLAVE_DE_LA_BIENVENIDA + 'u1')).toBe(claveDelDia(new Date()));
    act(() => ultimo.cerrar());
    expect(ultimo.visible).toBe(false);
    cerrarLaApp();
    await abrirLaApp();
    expect(ultimo.visible).toBe(false);
  });

  it('la espera de los avisos cuenta desde que arrancó la app: si ya pasó, no se ve Hoy antes de la Bienvenida', async () => {
    jest.setSystemTime(Date.now() + 60_000);
    const espera = jest.spyOn(globalThis, 'setTimeout');
    await abrirLaApp();
    expect(ultimo.visible).toBe(true);
    expect(espera.mock.calls.some(([, ms]) => typeof ms === 'number' && ms > 0 && ms <= 700)).toBe(false);
    espera.mockRestore();
  });

  it('se puede volver a ver a mano desde «Bienvenida»', async () => {
    await AsyncStorage.setItem(CLAVE_DE_LA_BIENVENIDA + 'u1', claveDelDia(new Date()));
    await abrirLaApp();
    act(() => ultimo.abrir());
    expect(ultimo.visible).toBe(true);
  });

  it('no sale si la app la abrió un aviso o una alarma', async () => {
    mockAviso.respuesta = { notification: {} };
    await abrirLaApp();
    expect(ultimo.visible).toBe(false);
  });

  it('no sale si ya se anotó la ruta de un aviso o del widget', async () => {
    mockAviso.rutaEn = Date.now();
    await abrirLaApp();
    expect(ultimo.visible).toBe(false);
  });

  it('no sale si la abrió un enlace', async () => {
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue('renaser://objetivos/2026-12-14');
    await abrirLaApp();
    expect(ultimo.visible).toBe(false);
  });

  it('nunca se dibuja encima del Código Renaser, del arranque guiado ni del recorrido', async () => {
    marcarCapaObligatoria('codigoRenaser', true);
    await abrirLaApp();
    expect(ultimo.visible).toBe(false);
    act(() => marcarCapaObligatoria('codigoRenaser', false));
    cerrarLaApp();
    await abrirLaApp();
    expect(ultimo.visible).toBe(true);
    act(() => marcarCapaObligatoria('recorridoDeBienvenida', true));
    expect(ultimo.visible).toBe(false);
  });

  it('no sale si la persona ya no está en Hoy', async () => {
    mockHoy.enfocada = false;
    await abrirLaApp();
    expect(ultimo.visible).toBe(false);
  });
});
