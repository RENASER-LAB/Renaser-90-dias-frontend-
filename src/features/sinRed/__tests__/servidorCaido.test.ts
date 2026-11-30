/**
 * Issue #297 (spec 048): con el servidor caído, lo que está delante (CloudFront, nginx) contesta 502, 503 o 504 sin JSON. Para la app eso es
 * lo mismo que no tener señal: muestra lo guardado, guarda lo que se escribe y avisa que no hay conexión. Un 503 en JSON es del propio
 * servidor y sigue siendo un error con su motivo.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { apiFetch, setTokenSesion } from '../../../services/http/apiClient';
import { leerCola, ponerCuentaActual } from '../colaSinRed';
import { escribirOEncolar } from '../escrituraSinRed';
import { _reiniciarConexion, sinConexionDesdeMs } from '../estadoDeConexion';
import { guardarLectura } from '../lecturasGuardadas';

const TOKEN = 'token-de-la-sesion-de-ana-0001';
const RUTA = '/api/v1/rocks/mine';
const JSON_DEL_SERVIDOR = JSON.stringify({ message: 'Estamos ocupados.', timestamp: 'x' });

function responde(status: number, cuerpo: string, retryAfter: string | null = null) {
  global.fetch = jest.fn(async () => ({
    ok: false,
    status,
    headers: { get: (h: string) => (h === 'Retry-After' ? retryAfter : null) },
    text: async () => cuerpo,
  })) as never;
}

const escribir = () =>
  escribirOEncolar(
    { area: 'plan', etiqueta: 'Una acción', metodo: 'POST', ruta: '/api/v1/rocks/daily', cuerpo: { a: 1 } },
    { validar: () => 'del servidor', optimista: () => 'en espera' },
  );

const fetchOriginal = global.fetch;
beforeEach(async () => {
  await AsyncStorage.clear();
  _reiniciarConexion();
  setTokenSesion(TOKEN);
  ponerCuentaActual('u-ana');
});
afterEach(() => {
  global.fetch = fetchOriginal;
  ponerCuentaActual(null);
  jest.useRealTimers();
});

describe.each([
  [502, '<html>Bad Gateway</html>'],
  [503, '<html>Service Unavailable</html>'],
  [504, '<html>Gateway Timeout</html>'],
  [503, ''],
])('servidor caído: %s «%s»', (status, cuerpo) => {
  beforeEach(() => responde(status, cuerpo));

  it('muestra lo guardado', async () => { // spec 048 FR-004
    await guardarLectura(TOKEN, RUTA, { a: 1 });
    await expect(apiFetch(RUTA)).resolves.toEqual({ a: 1 });
  });

  it('lo que se escribe espera en la cola', async () => { // spec 048 FR-007
    await expect(escribir()).resolves.toBe('en espera');
    expect(await leerCola('u-ana')).toHaveLength(1);
  });

  it('marca sin conexión y, sin nada guardado, falla como sin señal y sin mostrar el HTML', async () => { // spec 048 FR-006
    await expect(apiFetch('/api/v1/x')).rejects.toMatchObject({ status: 0, esDeRed: true, message: 'El servidor no responde en este momento. Intenta de nuevo en unos segundos.' });
    expect(sinConexionDesdeMs()).not.toBeNull();
  });
});

it('un 503 en JSON es del servidor: hay conexión, se dice su motivo y nada se encola', async () => {
  responde(503, JSON_DEL_SERVIDOR);
  await guardarLectura(TOKEN, RUTA, { a: 1 });
  await expect(apiFetch(RUTA)).rejects.toMatchObject({ status: 503, message: 'Estamos ocupados.' });
  await expect(escribir()).rejects.toMatchObject({ status: 503 });
  expect(await leerCola('u-ana')).toHaveLength(0);
  expect(sinConexionDesdeMs()).toBeNull();
});

it('un 500 no se encola a ciegas: el servidor sí recibió el pedido', async () => {
  responde(500, '<html>Error</html>');
  await expect(escribir()).rejects.toMatchObject({ status: 500 });
  expect(await leerCola('u-ana')).toHaveLength(0);
});

it('respeta lo que pidió esperar', async () => {
  responde(503, '', '30');
  await expect(apiFetch('/api/v1/x')).rejects.toMatchObject({ status: 0, reintentarEnMs: 30_000 });
});

it('un servidor que acepta el pedido y no contesta no deja esperando para siempre: a los 30 s sale lo guardado', async () => { // spec 048 FR-004
  await guardarLectura(TOKEN, RUTA, { a: 1 });
  jest.useFakeTimers();
  global.fetch = jest.fn((_u: unknown, o: { signal?: AbortSignal }) =>
    new Promise((_si, no) => o.signal?.addEventListener('abort', () => no(new Error('Aborted')))),
  ) as never;
  const lectura = apiFetch(RUTA);
  await jest.advanceTimersByTimeAsync(30_000);
  await expect(lectura).resolves.toEqual({ a: 1 });
  expect(sinConexionDesdeMs()).not.toBeNull();
});
