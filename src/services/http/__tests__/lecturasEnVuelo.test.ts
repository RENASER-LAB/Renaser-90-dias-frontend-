/**
 * Velocidad del aprendiz (2026-12-23): al abrir una pestaña, `/home` salía dos veces (dos piezas lo piden a la vez). Dos lecturas iguales
 * que coinciden viajan como un pedido; y nada leído antes de guardar se devuelve a quien pregunta después de guardar.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('../../storage/almacenamientoSeguro', () => ({
  almacenamientoSeguro: { guardarToken: async () => undefined, borrarToken: async () => undefined, leerToken: async () => null },
}));

import { apiFetch, setTokenSesion } from '../apiClient';

type Respuesta = { status?: number; cuerpo: unknown };
let pendientes: Array<{ url: string; metodo: string; responder: (r: Respuesta) => void }> = [];
const original = globalThis.fetch;

beforeEach(() => {
  pendientes = [];
  setTokenSesion('sesion-a');
  globalThis.fetch = ((url: string, o?: RequestInit) =>
    new Promise(resolver => {
      pendientes.push({
        url,
        metodo: o?.method ?? 'GET',
        responder: ({ status = 200, cuerpo }) =>
          resolver({ ok: status < 300, status, headers: { get: () => null }, text: async () => JSON.stringify(cuerpo) } as unknown as Response),
      });
    })) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = original;
});

const vueltas = () => new Promise(r => setTimeout(r, 0));
const pedidas = () => pendientes.map(p => `${p.metodo} ${p.url.slice(p.url.indexOf('/api/'))}`);

describe('lecturas en vuelo', () => {
  it('dos lecturas iguales a la vez salen como un solo pedido y las dos reciben lo mismo', async () => {
    const una = apiFetch('/api/v1/home', { timeoutMs: 15_000 });
    const otra = apiFetch('/api/v1/home', { timeoutMs: 15_000 });
    await vueltas();
    expect(pedidas()).toEqual(['GET /api/v1/home']);
    pendientes[0].responder({ cuerpo: { dia: 3 } });
    await expect(una).resolves.toEqual({ dia: 3 });
    await expect(otra).resolves.toEqual({ dia: 3 });
  });

  it('no es una caché: respondida la primera, la siguiente vuelve a preguntar', async () => {
    const primera = apiFetch('/api/v1/home');
    await vueltas();
    pendientes[0].responder({ cuerpo: { dia: 3 } });
    await primera;
    const segunda = apiFetch('/api/v1/home');
    await vueltas();
    expect(pendientes).toHaveLength(2);
    pendientes[1].responder({ cuerpo: { dia: 4 } });
    await expect(segunda).resolves.toEqual({ dia: 4 });
  });

  it('lo que se lee después de guardar no se suma a una lectura que ya iba de camino', async () => {
    const vieja = apiFetch('/api/v1/habit-tracks/today');
    await vueltas();
    const guardado = apiFetch('/api/v1/habit-tracks/x/complete', { method: 'POST', body: {} });
    await vueltas();
    const durante = apiFetch('/api/v1/habit-tracks/today');
    await vueltas();
    pendientes[1].responder({ cuerpo: {} });
    await guardado;
    const nueva = apiFetch('/api/v1/habit-tracks/today');
    await vueltas();
    expect(pedidas()).toEqual([
      'GET /api/v1/habit-tracks/today',
      'POST /api/v1/habit-tracks/x/complete',
      'GET /api/v1/habit-tracks/today',
      'GET /api/v1/habit-tracks/today',
    ]);
    pendientes[0].responder({ cuerpo: ['antes'] });
    pendientes[2].responder({ cuerpo: ['mientras'] });
    pendientes[3].responder({ cuerpo: ['despues'] });
    await expect(vieja).resolves.toEqual(['antes']);
    await expect(durante).resolves.toEqual(['mientras']);
    await expect(nueva).resolves.toEqual(['despues']);
  });

  it('otra sesión no recibe la lectura de la anterior', async () => {
    void apiFetch('/api/v1/home').catch(() => undefined);
    setTokenSesion('sesion-b');
    void apiFetch('/api/v1/home').catch(() => undefined);
    await vueltas();
    expect(pendientes).toHaveLength(2);
    pendientes.forEach(p => p.responder({ cuerpo: {} }));
  });

  it('un fallo llega a las dos y la próxima vuelve a intentar', async () => {
    const una = apiFetch('/api/v1/radar/mi-radar').catch(e => e.status);
    const otra = apiFetch('/api/v1/radar/mi-radar').catch(e => e.status);
    await vueltas();
    pendientes[0].responder({ status: 500, cuerpo: { message: 'x' } });
    await expect(una).resolves.toBe(500);
    await expect(otra).resolves.toBe(500);
    void apiFetch('/api/v1/radar/mi-radar').catch(() => undefined);
    await vueltas();
    expect(pendientes).toHaveLength(2);
    pendientes[1].responder({ cuerpo: {} });
  });
});
