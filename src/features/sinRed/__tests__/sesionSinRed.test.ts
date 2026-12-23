/**
 * Spec 048 (FR-001, FR-002, FR-009): abrir la app sin señal no saca al login. Antes, el arranque trataba igual «sin red» que
 * «token vencido» y borraba la sesión. Usa el `AuthProvider` de verdad con la red simulada.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  setNotificationChannelAsync: jest.fn(async () => null),
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date' },
  scheduleNotificationAsync: jest.fn(async () => 'x'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: () => undefined })),
  addPushTokenListener: jest.fn(() => ({ remove: () => undefined })),
  getLastNotificationResponseAsync: jest.fn(async () => null),
}));

const mockRed = { hay: true, status: 0, onboardingCae: false, token: 'token-de-la-sesion-de-ana-0001' as string | null };
jest.mock('../../../services/http/apiClient', () => {
  class ApiError extends Error {
    status: number;
    constructor(status: number, m: string) {
      super(m);
      this.status = status;
    }
    get esDeRed() {
      return this.status === 0;
    }
  }
  return {
    ApiError,
    cargarTokenPersistido: jest.fn(async () => mockRed.token),
    setTokenSesion: jest.fn((t: string | null) => {
      mockRed.token = t;
    }),
    suscribirSesionVencida: jest.fn(() => () => undefined),
    apiFetch: jest.fn(async () => ({})),
    getTokenSesion: jest.fn(() => mockRed.token),
    ponerModoSoloLectura: jest.fn(),
  };
});
const ANA = { id: 'u-ana', email: 'ana@x.test', fullName: 'Ana', role: 'TRAINEE', status: 'ACTIVE' };
jest.mock('../../auth/api/authApi', () => ({
  iniciarSesion: jest.fn(async () => ANA),
  cerrarSesion: jest.fn(async () => undefined),
  perfilActual: jest.fn(async () => {
    if (!mockRed.hay) {
      const { ApiError } = jest.requireMock('../../../services/http/apiClient') as { ApiError: new (s: number, m: string) => Error };
      throw new ApiError(mockRed.status, 'No se pudo conectar con el servidor.');
    }
    return ANA;
  }),
}));
jest.mock('../../onboarding/api/onboardingApi', () => ({
  obtenerEstado: jest.fn(async () => {
    if (mockRed.onboardingCae) {
      const { ApiError } = jest.requireMock('../../../services/http/apiClient') as { ApiError: new (s: number, m: string) => Error };
      throw new ApiError(mockRed.status, 'caído');
    }
    return { completed: true };
  }),
}));
jest.mock('../../mentor/api/mentorApi', () => ({ capacidadesDePrograma: jest.fn(async () => ({})) }));
jest.mock('../../chat/tiempoReal/conexionStomp', () => ({ conexionChat: { cerrarTodo: jest.fn() } }));
jest.mock('../../mentor/notificaciones/pushNativo', () => ({
  registrarTokenPushNativo: jest.fn(async () => undefined),
  escucharRotacionDeToken: jest.fn(() => () => undefined),
  olvidarTokenPushRegistrado: jest.fn(async () => undefined),
}));
jest.mock('../../mentor/notificaciones/rutaDeAviso', () => ({
  escucharAperturaDeAviso: jest.fn(() => () => undefined),
  olvidarRutaPendiente: jest.fn(),
}));
jest.mock('../../auth/api/googleAuth', () => ({ loginConGoogle: jest.fn() }));

import { AuthProvider, useAuth } from '../../auth/context/AuthContext';
import { guardarPerfil, leerPerfilGuardado } from '../perfilGuardado';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Sesion = ReturnType<typeof useAuth>;

let montada: ReturnType<typeof TestRenderer.create> | null = null;

async function abrirLaApp(): Promise<() => Sesion> {
  let actual!: Sesion;
  function Sonda() {
    actual = useAuth();
    return null;
  }
  await act(async () => {
    montada = TestRenderer.create(React.createElement(AuthProvider, null, React.createElement(Sonda)));
  });
  return () => actual;
}

// Desmontar apaga el reloj de revalidación sin señal (20 s): si no, se dispara cuando la prueba ya terminó.
afterEach(async () => {
  await act(async () => {
    montada?.unmount();
  });
  montada = null;
});

beforeEach(async () => {
  await AsyncStorage.clear();
  mockRed.hay = true;
  mockRed.status = 0;
  mockRed.onboardingCae = false;
  mockRed.token = 'token-de-la-sesion-de-ana-0001';
});

describe('sesión sin señal (spec 048)', () => {
  it('abrir la app sin señal con la sesión guardada entra con el último perfil, sin pasar por el login', async () => { // spec 048 FR-001 FR-002
    await guardarPerfil('token-de-la-sesion-de-ana-0001', ANA as never, true);
    mockRed.hay = false;

    const sesion = await abrirLaApp();

    expect(sesion().user?.id).toBe('u-ana');
    expect(sesion().isAuthenticated).toBe(true);
    expect(mockRed.token).toBe('token-de-la-sesion-de-ana-0001');
  });

  it('sin señal y sin perfil guardado va al login, pero la sesión NO se borra y entra sola al volver la señal', async () => { // spec 048 FR-001
    jest.useFakeTimers();
    mockRed.hay = false;

    const sesion = await abrirLaApp();
    expect(sesion().user).toBeNull();
    expect(mockRed.token).toBe('token-de-la-sesion-de-ana-0001'); // antes se borraba (E2E 09/11)

    mockRed.hay = true;
    await act(async () => {
      jest.advanceTimersByTime(20_000);
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(sesion().user?.id).toBe('u-ana');
    jest.useRealTimers();
  });

  it('con señal, el arranque guarda el perfil para la próxima vez sin señal', async () => { // spec 048 FR-002
    await abrirLaApp();

    expect((await leerPerfilGuardado('token-de-la-sesion-de-ana-0001'))?.perfil.id).toBe('u-ana');
  });

  it('cerrar sesión borra lo guardado para entrar sin señal', async () => { // spec 048 FR-009
    const sesion = await abrirLaApp();
    await act(async () => {
      sesion().logout();
    });

    expect(await leerPerfilGuardado('token-de-la-sesion-de-ana-0001')).toBeNull();
  });

  // Issue #297: un servidor caído u ocupado no dice nada de la sesión.
  it.each([500, 503, 429, 408])('el servidor contesta %s al abrir: entra con el último perfil y la sesión NO se borra', async status => { // spec 048 FR-001
    await guardarPerfil('token-de-la-sesion-de-ana-0001', ANA as never, true);
    mockRed.hay = false;
    mockRed.status = status;

    const sesion = await abrirLaApp();

    expect(sesion().user?.id).toBe('u-ana');
    expect(mockRed.token).toBe('token-de-la-sesion-de-ana-0001');
  });

  it.each([401, 403])('un %s sí es una respuesta sobre la sesión: se borra y va al login', async status => { // spec 048 FR-001
    await guardarPerfil('token-de-la-sesion-de-ana-0001', ANA as never, true);
    mockRed.hay = false;
    mockRed.status = status;

    const sesion = await abrirLaApp();

    expect(sesion().user).toBeNull();
    expect(mockRed.token).toBeNull();
  });

  it('si cae a mitad del arranque, quien ya terminó su ingreso no vuelve a la Ficha, y quien no, sigue pendiente', async () => { // spec 048 FR-002
    mockRed.onboardingCae = true;
    mockRed.status = 503;
    await guardarPerfil('token-de-la-sesion-de-ana-0001', ANA as never, true);
    expect((await abrirLaApp())().isOnboardingCompleted).toBe(true);
    await act(async () => montada?.unmount());

    await guardarPerfil('token-de-la-sesion-de-ana-0001', ANA as never, false);
    expect((await abrirLaApp())().isOnboardingCompleted).toBe(false);
  });

  // Issue #303: al actualizar la app, la sesión se conserva aunque el perfil llegue raro o una red intercepte la respuesta.
  it.each([
    ['una forma que esta versión no reconoce', new Error('Respuesta inesperada de GET /api/v1/auth/me')],
    ['una respuesta que no es JSON', new SyntaxError('Unexpected token <')],
  ])('%s al abrir: entra con el último perfil y la sesión NO se borra', async (_n, error) => { // spec 048 FR-001
    await guardarPerfil('token-de-la-sesion-de-ana-0001', ANA as never, true);
    (jest.requireMock('../../auth/api/authApi') as { perfilActual: jest.Mock<() => Promise<unknown>> }).perfilActual.mockRejectedValueOnce(error);

    const sesion = await abrirLaApp();

    expect(sesion().user?.id).toBe('u-ana');
    expect(mockRed.token).toBe('token-de-la-sesion-de-ana-0001');
  });

  it('un 404 al abrir tampoco borra la sesión', async () => { // spec 048 FR-001
    await guardarPerfil('token-de-la-sesion-de-ana-0001', ANA as never, true);
    mockRed.hay = false;
    mockRed.status = 404;
    await abrirLaApp();
    expect(mockRed.token).toBe('token-de-la-sesion-de-ana-0001');
  });

  // Velocidad (2026-12-23): una ida y vuelta menos antes de ver la app.
  it('al abrir, el estado de ingreso se pide junto con el perfil, sin esperarlo, y una sola vez', async () => {
    const auth = jest.requireMock('../../auth/api/authApi') as { perfilActual: jest.Mock<() => Promise<unknown>> };
    const onboarding = jest.requireMock('../../onboarding/api/onboardingApi') as { obtenerEstado: jest.Mock<() => Promise<unknown>> };
    onboarding.obtenerEstado.mockClear();
    let llega!: (perfil: unknown) => void;
    auth.perfilActual.mockImplementationOnce(() => new Promise(r => { llega = r; }));

    const sesion = await abrirLaApp();
    expect(onboarding.obtenerEstado).toHaveBeenCalledTimes(1);
    expect(sesion().user).toBeNull();

    await act(async () => llega(ANA));
    expect(sesion().user?.id).toBe('u-ana');
    expect(sesion().onboardingResuelto).toBe(true);
    expect(onboarding.obtenerEstado).toHaveBeenCalledTimes(1);
  });
});
