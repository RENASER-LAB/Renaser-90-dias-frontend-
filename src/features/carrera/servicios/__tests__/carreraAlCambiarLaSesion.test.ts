/**
 * Issue #241: por TODOS los caminos por los que una cuenta deja de ser la activa (cerrar sesión, sesión vencida con la app abierta,
 * entrar con otra cuenta sin cerrar, el arranque que descubre la sesión muerta), la carrera con GPS de esa cuenta se detiene y sale
 * de la memoria. Usa el `AuthProvider` de verdad (la red, simulada). Y por el otro lado: nada de eso pasa mientras la sesión sigue
 * valiendo (abrir la app, ni siquiera sin señal; #304) ni con la misma cuenta que vuelve a entrar.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Platform } from 'react-native';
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
const mockUbicacion = {
  hasStartedLocationUpdatesAsync: jest.fn(async () => true),
  stopLocationUpdatesAsync: jest.fn(async () => undefined),
  startLocationUpdatesAsync: jest.fn(async () => undefined),
  Accuracy: { BestForNavigation: 6 },
  ActivityType: { Fitness: 3 },
};
jest.mock('../notificacionDeCarrera', () => ({
  mostrarNotificacionDeCarrera: jest.fn(async () => undefined),
  quitarNotificacionDeCarrera: jest.fn(async () => undefined),
}));

const mockSesion = { id: 'u-ana', token: 'token-de-ana-0001' as string | null, perfilFalla: 0, vencida: null as (() => void) | null };
jest.mock('../../../../services/http/apiClient', () => {
  class ApiError extends Error {
    status: number;
    constructor(status: number, m: string) {
      super(m);
      this.status = status;
    }
    get esProhibido() {
      return this.status === 403;
    }
  }
  return {
    ApiError,
    cargarTokenPersistido: jest.fn(async () => mockSesion.token),
    setTokenSesion: jest.fn((t: string | null) => {
      mockSesion.token = t;
    }),
    suscribirSesionVencida: jest.fn((escucha: () => void) => {
      mockSesion.vencida = escucha;
      return () => undefined;
    }),
    apiFetch: jest.fn(async () => ({})),
    getTokenSesion: jest.fn(() => mockSesion.token),
    ponerModoSoloLectura: jest.fn(),
  };
});
const perfil = () => ({ id: mockSesion.id, email: `${mockSesion.id}@x.test`, fullName: 'X', role: 'TRAINEE', status: 'ACTIVE' });
jest.mock('../../../auth/api/authApi', () => ({
  iniciarSesion: jest.fn(async () => perfil()),
  cerrarSesion: jest.fn(async () => undefined),
  perfilActual: jest.fn(async () => {
    if (mockSesion.perfilFalla !== 0) {
      const { ApiError } = jest.requireMock('../../../../services/http/apiClient') as { ApiError: new (s: number, m: string) => Error };
      throw new ApiError(mockSesion.perfilFalla, 'falla');
    }
    return perfil();
  }),
}));
jest.mock('../../../onboarding/api/onboardingApi', () => ({ obtenerEstado: jest.fn(async () => ({ completed: true })) }));
jest.mock('../../../mentor/api/mentorApi', () => ({ capacidadesDePrograma: jest.fn(async () => ({})) }));
jest.mock('../../../chat/tiempoReal/conexionStomp', () => ({ conexionChat: { cerrarTodo: jest.fn() } }));
jest.mock('../../../mentor/notificaciones/pushNativo', () => ({
  registrarTokenPushNativo: jest.fn(async () => undefined),
  escucharRotacionDeToken: jest.fn(() => () => undefined),
  olvidarTokenPushRegistrado: jest.fn(async () => undefined),
}));
jest.mock('../../../mentor/notificaciones/rutaDeAviso', () => ({
  escucharAperturaDeAviso: jest.fn(() => () => undefined),
  olvidarRutaPendiente: jest.fn(),
}));
jest.mock('../../../auth/api/googleAuth', () => ({ loginConGoogle: jest.fn() }));

import { AuthProvider, useAuth } from '../../../auth/context/AuthContext';
import { leerCarreraEnCurso } from '../almacenCarrera';
import { cargarCarrera, carreraActual, empezarCarrera, recibirPasos, reiniciarParaPruebas } from '../carreraEnVivo';
import { usarModulosDelGpsParaPruebas } from '../tareaDeUbicacion';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Sesion = ReturnType<typeof useAuth>;
const T0 = 1_800_000_000_000;

let montada: ReturnType<typeof TestRenderer.create> | null = null;

async function montar(): Promise<() => Sesion> {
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

async function entrarComo(sesion: () => Sesion, id: string): Promise<void> {
  mockSesion.id = id;
  await act(async () => {
    await sesion().login(`${id}@x.test`, 'clave');
  });
}

/** Ana corriendo con un paso ya contado. */
function anaCorriendo() {
  empezarCarrera({ carreraId: 'c-1', cuentaId: 'u-ana', pesoKg: 70, conPasos: true }, T0);
  recibirPasos(5, T0 + 1_000);
}

/** Deja correr lo que el cierre hace por detrás (apagar el GPS, guardar lo último). */
const vaciar = () => act(async () => new Promise<void>(r => setTimeout(r, 0)));

beforeEach(async () => {
  Object.defineProperty(Platform, 'OS', { get: () => 'android', configurable: true });
  reiniciarParaPruebas();
  mockUbicacion.stopLocationUpdatesAsync.mockClear();
  mockSesion.id = 'u-ana';
  mockSesion.token = 'token-de-ana-0001';
  mockSesion.perfilFalla = 0;
  mockSesion.vencida = null;
  await act(async () => montada?.unmount());
  montada = null;
  await AsyncStorage.clear();
});

// Los módulos del GPS se inyectan (y no con `jest.mock`): no dependen de qué corrió antes en el mismo proceso de Jest (#237).
beforeAll(() => usarModulosDelGpsParaPruebas({ Location: mockUbicacion as never, TaskManager: { defineTask: jest.fn() } as never }));
afterAll(() => usarModulosDelGpsParaPruebas(null));

// Desmontar apaga el reloj de revalidación sin señal (20 s): si no, se dispara cuando la prueba ya terminó.
afterEach(async () => {
  await act(async () => montada?.unmount());
  montada = null;
});

describe('cada camino por el que una cuenta deja de ser la activa suelta su carrera', () => {
  // spec 042 FR-011, FR-006
  it('cerrar sesión: el GPS se apaga y la carrera sale de la memoria, guardada con lo último para Ana', async () => {
    const sesion = await montar();
    await entrarComo(sesion, 'u-ana');
    anaCorriendo();

    await act(async () => {
      sesion().logout();
    });
    await vaciar();

    expect(carreraActual()).toBeNull();
    expect(mockUbicacion.stopLocationUpdatesAsync).toHaveBeenCalled();
    expect((await leerCarreraEnCurso())?.pasos).toBe(5);
  });

  // spec 042 FR-011
  it('la sesión que vence con la app abierta (401) también: antes el GPS y el contador seguían detrás del login', async () => {
    const sesion = await montar();
    await entrarComo(sesion, 'u-ana');
    anaCorriendo();

    await act(async () => {
      mockSesion.vencida?.();
    });
    await vaciar();

    expect(sesion().user).toBeNull();
    expect(carreraActual()).toBeNull();
    expect(mockUbicacion.stopLocationUpdatesAsync).toHaveBeenCalled();
  });

  // spec 042 FR-006
  it('entrar con otra cuenta sin haber cerrado sesión: la carrera de la anterior no queda corriendo ni se le muestra a la nueva', async () => {
    const sesion = await montar();
    await entrarComo(sesion, 'u-ana');
    anaCorriendo();

    await entrarComo(sesion, 'u-beto');
    await vaciar();

    expect(carreraActual()).toBeNull();
    expect(await cargarCarrera('u-beto', T0 + 60_000)).toBeNull();
    expect(carreraActual()).toBeNull();
  });

  // spec 042 FR-011, FR-006
  it('el arranque que descubre la sesión muerta (token vencido) apaga lo que el GPS levantó en un proceso sin pantalla', async () => {
    empezarCarrera({ carreraId: 'c-1', cuentaId: 'u-ana', pesoKg: 70, conPasos: true }, T0); // la levantó la tarea del GPS
    mockSesion.perfilFalla = 401;

    const sesion = await montar();
    await vaciar();

    expect(sesion().user).toBeNull();
    expect(carreraActual()).toBeNull();
    expect(mockUbicacion.stopLocationUpdatesAsync).toHaveBeenCalled();
  });

  // spec 042 FR-006
  it('con la misma cuenta que vuelve a entrar, recupera su carrera con lo que llevaba', async () => {
    const sesion = await montar();
    await entrarComo(sesion, 'u-ana');
    anaCorriendo();
    await act(async () => {
      sesion().logout();
    });
    await vaciar();

    await entrarComo(sesion, 'u-ana');
    const vuelta = await cargarCarrera('u-ana', T0 + 60_000);

    expect(vuelta?.carreraId).toBe('c-1');
    expect(vuelta?.pasos).toBe(5);
  });
});

describe('mientras la sesión sigue valiendo, la carrera no se toca', () => {
  // spec 042 FR-006, #172, #304
  it('abrir la app con la sesión buena y una carrera que levantó el GPS: sigue corriendo y el GPS no se apaga', async () => {
    empezarCarrera({ carreraId: 'c-1', cuentaId: 'u-ana', pesoKg: 70, conPasos: true }, T0);

    const sesion = await montar();
    await vaciar();

    expect(sesion().user?.id).toBe('u-ana');
    expect(carreraActual()?.cuentaId).toBe('u-ana');
    expect(mockUbicacion.stopLocationUpdatesAsync).not.toHaveBeenCalled();
  });

  // spec 042 FR-006, spec 048 FR-001, #304
  it.each([0, 500, 503])('abrir la app sin señal o con el servidor caído (%s): la sesión y la carrera siguen', async status => {
    empezarCarrera({ carreraId: 'c-1', cuentaId: 'u-ana', pesoKg: 70, conPasos: true }, T0);
    mockSesion.perfilFalla = status;

    await montar();
    await vaciar();

    expect(carreraActual()?.cuentaId).toBe('u-ana');
    expect(mockUbicacion.stopLocationUpdatesAsync).not.toHaveBeenCalled();
  });
});
