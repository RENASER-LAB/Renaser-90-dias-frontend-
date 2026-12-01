jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../../../habits/eventos/habitoCumplido', () => ({ avisarHabitoCumplido: jest.fn() }));
jest.mock('../../../../services/http/apiClient', () => {
  class ApiError extends Error {
    status: number;
    body: unknown;
    constructor(status: number, message: string, body?: unknown) {
      super(message);
      this.status = status;
      this.body = body;
    }
    get codigo() {
      const b = this.body as { codigo?: string } | undefined;
      return b?.codigo ?? null;
    }
  }
  return { ApiError, apiFetch: jest.fn() };
});
const mockUbicacion = {
  hasStartedLocationUpdatesAsync: jest.fn(async () => true),
  stopLocationUpdatesAsync: jest.fn(async () => undefined),
  startLocationUpdatesAsync: jest.fn(async () => undefined),
  Accuracy: { BestForNavigation: 6 },
  ActivityType: { Fitness: 3 },
};
const mockTareas: { fn: ((x: unknown) => Promise<void>) | null } = { fn: null };
jest.mock('../notificacionDeCarrera', () => ({ mostrarNotificacionDeCarrera: jest.fn(async () => undefined), quitarNotificacionDeCarrera: jest.fn(async () => undefined) }));

import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { apiFetch } from '../../../../services/http/apiClient';
import { _reiniciarCola, ponerCuentaActual } from '../../../sinRed/colaSinRed';
import { cuerpoDeLaCarrera } from '../../utils/cuerpoDeLaCarrera';
import { leerCarreraEnCurso } from '../almacenCarrera';
import { cargarCarrera, carreraActual, empezarCarrera, recibirPasos, reiniciarParaPruebas } from '../carreraEnVivo';
import { encolar, hayCarrerasSinEnviar, procesarCola } from '../colaDeCarreras';
import { apagarLaCarreraAlSalir, definirTareaDeLaCarrera, usarModulosDelGpsParaPruebas } from '../tareaDeUbicacion';

/**
 * Issue #241: la carrera con GPS es de UNA cuenta. Al cerrar sesión, cambiar de cuenta o vencerse la sesión, el contador (el reloj,
 * los pasos del teléfono, el GPS) no sigue corriendo en memoria ni se le muestra a quien entra después, y lo que quedó pendiente de
 * enviar no sale con la sesión de otra persona. La misma cuenta, al volver, recupera lo suyo.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fetchFalso = apiFetch as unknown as jest.Mock<(...a: any[]) => Promise<any>>;
const T0 = 1_800_000_000_000;

const RESPUESTA = (carreraId: string) => ({
  carreraId,
  repetida: false,
  fecha: '2026-11-05',
  kilometros: 0.1,
  cuentaParaElHabito: true,
  porRevisar: false,
  habito: null,
});

function empezarComo(cuentaId: string, carreraId = 'c-1') {
  return empezarCarrera({ carreraId, cuentaId, pesoKg: 70, conPasos: true }, T0);
}

/** Una carrera ya terminada de esa cuenta, lista para la cola (el cuerpo que arma el anfitrión al terminar). */
function cuerpoDeUnaCarreraTerminada(cuentaId: string, carreraId: string) {
  const e = empezarComo(cuentaId, carreraId);
  return cuerpoDeLaCarrera(e, T0 + 5_000, { guardarRuta: false });
}

const lote = (segundos: number) => ({
  data: { locations: [{ timestamp: T0 + segundos * 1000, coords: { latitude: -12.13, longitude: -77.04, accuracy: 5, altitude: null, speed: 3 } }] },
  error: null,
});

beforeAll(() => {
  Object.defineProperty(Platform, 'OS', { get: () => 'android', configurable: true });
  // Los módulos del GPS se inyectan (y no con `jest.mock`): no dependen de qué corrió antes en el mismo proceso de Jest (#237).
  usarModulosDelGpsParaPruebas({
    Location: mockUbicacion as never,
    TaskManager: { defineTask: (_: string, fn: (x: unknown) => Promise<void>) => (mockTareas.fn = fn) } as never,
  });
  definirTareaDeLaCarrera();
});
afterAll(() => usarModulosDelGpsParaPruebas(null));

beforeEach(async () => {
  reiniciarParaPruebas();
  _reiniciarCola();
  fetchFalso.mockReset();
  mockUbicacion.stopLocationUpdatesAsync.mockClear();
  await AsyncStorage.clear();
});

describe('al dejar de ser la cuenta activa, su carrera deja de contar', () => {
  // spec 042 FR-006, FR-011
  it('al cerrar sesión la carrera sale de la memoria (nada sigue contando) y queda guardada, con lo último, para la misma cuenta', async () => {
    empezarComo('ana');
    recibirPasos(5, T0 + 1_000);

    await apagarLaCarreraAlSalir();

    expect(carreraActual()).toBeNull();
    expect(mockUbicacion.stopLocationUpdatesAsync).toHaveBeenCalled();
    // Lo que llega después ya no suma: ni los pasos del teléfono ni los latidos.
    recibirPasos(7, T0 + 2_000);
    expect(carreraActual()).toBeNull();
    const guardada = await leerCarreraEnCurso();
    expect(guardada?.cuentaId).toBe('ana');
    expect(guardada?.pasos).toBe(5);
  });

  // spec 042 FR-006
  it('la misma cuenta, al volver a entrar, recupera su carrera con lo que llevaba', async () => {
    empezarComo('ana');
    recibirPasos(5, T0 + 1_000);
    await apagarLaCarreraAlSalir();

    const vuelta = await cargarCarrera('ana', T0 + 60_000);

    expect(vuelta?.carreraId).toBe('c-1');
    expect(vuelta?.pasos).toBe(5);
    expect(carreraActual()?.cuentaId).toBe('ana');
  });

  // spec 042 FR-006
  it('quien entra después no hereda la carrera de la anterior, ni en memoria ni en la pantalla', async () => {
    empezarComo('ana');
    await apagarLaCarreraAlSalir();

    expect(await cargarCarrera('beto', T0 + 60_000)).toBeNull();

    expect(carreraActual()).toBeNull();
  });

  // spec 042 FR-006
  it('aunque nadie la soltara antes, la carrera de otra cuenta no se queda en memoria al entrar con otra', async () => {
    empezarComo('ana');

    expect(await cargarCarrera('beto', T0 + 60_000)).toBeNull();

    expect(carreraActual()).toBeNull();
  });

  // spec 042 FR-011, FR-030
  it('un lote del GPS que llega tarde, después de soltarla, no la vuelve a levantar de lo guardado', async () => {
    empezarComo('ana');
    await apagarLaCarreraAlSalir();

    await mockTareas.fn!(lote(10));

    expect(carreraActual()).toBeNull();
  });

  // spec 042 FR-006, #172
  it('pero un lote del GPS en un proceso nuevo (nadie la soltó, sigue siendo la sesión de Ana) la levanta como siempre', async () => {
    empezarComo('ana');
    reiniciarParaPruebas(); // el proceso murió: queda lo guardado

    await mockTareas.fn!(lote(10));

    expect(carreraActual()?.cuentaId).toBe('ana');
  });
});

describe('lo que espera enviarse es de su cuenta', () => {
  // spec 042 FR-017
  it('cerrar sesión no borra la carrera terminada que esperaba enviarse: sigue en la cola de su cuenta', async () => {
    await encolar('ana', cuerpoDeUnaCarreraTerminada('ana', 'c-fin'));
    await apagarLaCarreraAlSalir();

    expect(await hayCarrerasSinEnviar('ana')).toBe(true);
  });

  // spec 042 FR-017
  it('con otra cuenta con sesión, la cola de Ana no sale con el token de Beto', async () => {
    await encolar('ana', cuerpoDeUnaCarreraTerminada('ana', 'c-fin'));
    ponerCuentaActual('beto');

    await procesarCola('ana', true);

    expect(fetchFalso).not.toHaveBeenCalled();
    expect(await hayCarrerasSinEnviar('ana')).toBe(true);
  });

  // spec 042 FR-017
  it('si la sesión cambia a mitad de la cola, las que siguen no salen con la sesión nueva y esperan a su cuenta', async () => {
    ponerCuentaActual('ana');
    await encolar('ana', cuerpoDeUnaCarreraTerminada('ana', 'c-1'));
    await encolar('ana', cuerpoDeUnaCarreraTerminada('ana', 'c-2'));
    fetchFalso.mockImplementationOnce(async () => {
      ponerCuentaActual('beto'); // Ana cerró sesión y Beto entró mientras el primer envío estaba en el aire
      return RESPUESTA('c-1');
    });

    await procesarCola('ana', true);

    expect(fetchFalso).toHaveBeenCalledTimes(1);
    expect((fetchFalso.mock.calls[0][1] as { body: { carreraId: string } }).body.carreraId).toBe('c-1');
    expect(await hayCarrerasSinEnviar('ana')).toBe(true);
  });

  // spec 042 FR-017
  it('con la sesión de su cuenta (o sin que la app haya anotado ninguna todavía) sale todo, como siempre', async () => {
    await encolar('ana', cuerpoDeUnaCarreraTerminada('ana', 'c-1'));
    fetchFalso.mockResolvedValue(RESPUESTA('c-1'));

    await procesarCola('ana', true);
    expect(fetchFalso).toHaveBeenCalledTimes(1);

    ponerCuentaActual('ana');
    await encolar('ana', cuerpoDeUnaCarreraTerminada('ana', 'c-2'));
    fetchFalso.mockResolvedValue(RESPUESTA('c-2'));
    await procesarCola('ana', true);
    expect(fetchFalso).toHaveBeenCalledTimes(2);
    expect(await hayCarrerasSinEnviar('ana')).toBe(false);
  });
});
