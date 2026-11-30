import { beforeEach, describe, expect, it, jest } from '@jest/globals';

let mockToken: string | null = 'sesion-1';
jest.mock('../../../../services/http/apiClient', () => {
  const real = jest.requireActual<typeof import('../../../../services/http/apiClient')>('../../../../services/http/apiClient');
  return { ...real, getTokenSesion: () => mockToken };
});
const mockListar = jest.fn<() => Promise<unknown[]>>();
jest.mock('../../api/moderacionApi', () => ({ listarBloqueadas: () => mockListar() }));

import {
  _reiniciarBloqueadosDelChat,
  bloqueadosDelChatAhora,
  cargarBloqueadosDelChat,
  marcarBloqueada,
  marcarDesbloqueada,
} from '../bloqueadosDelChat';

const fila = (usuarioId: string, tipo = 'BLOQUEO', estado = 'ACTIVO') => ({ usuarioId, tipo, estado, nombre: 'x', avatarUrl: null });

beforeEach(() => {
  _reiniciarBloqueadosDelChat();
  mockListar.mockReset();
  mockToken = 'sesion-1';
});

// spec 061 FR-021 FR-023
describe('las personas bloqueadas para el chat abierto', () => {
  it('antes de leerse la lista es null: no se inventa nada', () => {
    expect(bloqueadosDelChatAhora()).toBeNull();
  });

  it('solo cuentan los bloqueos activos (ni en pausa ni silencios del Muro)', async () => {
    mockListar.mockResolvedValue([fila('a'), fila('b', 'BLOQUEO', 'EN_PAUSA'), fila('c', 'SILENCIO', 'SILENCIADA')]);
    await cargarBloqueadosDelChat();
    expect([...(bloqueadosDelChatAhora() ?? [])]).toEqual(['a']);
  });

  it('bloquear con el chat abierto y desbloquear se notan en el acto', async () => {
    mockListar.mockResolvedValue([fila('a')]);
    await cargarBloqueadosDelChat();
    marcarBloqueada('z');
    expect(bloqueadosDelChatAhora()?.has('z')).toBe(true);
    marcarDesbloqueada('a');
    expect(bloqueadosDelChatAhora()?.has('a')).toBe(false);
    expect(mockListar).toHaveBeenCalledTimes(1);
  });

  it('si la lista no se había leído, bloquear la pide al servidor en vez de inventar una a medias', async () => {
    mockListar.mockResolvedValue([fila('z')]);
    marcarBloqueada('z');
    await Promise.resolve();
    await Promise.resolve();
    expect(mockListar).toHaveBeenCalledTimes(1);
    await cargarBloqueadosDelChat();
    expect(bloqueadosDelChatAhora()?.has('z')).toBe(true);
  });

  it('al cambiar de cuenta la lista de la otra no vale', async () => {
    mockListar.mockResolvedValue([fila('a')]);
    await cargarBloqueadosDelChat();
    expect(bloqueadosDelChatAhora()?.has('a')).toBe(true);
    mockToken = 'sesion-2';
    expect(bloqueadosDelChatAhora()).toBeNull();
    mockListar.mockResolvedValue([fila('q')]);
    await cargarBloqueadosDelChat();
    expect([...(bloqueadosDelChatAhora() ?? [])]).toEqual(['q']);
  });

  it('un fallo no deja una lista falsa: sigue null y se reintenta', async () => {
    mockListar.mockRejectedValueOnce(new Error('sin red'));
    await cargarBloqueadosDelChat();
    expect(bloqueadosDelChatAhora()).toBeNull();
    mockListar.mockResolvedValueOnce([fila('a')]);
    await cargarBloqueadosDelChat();
    expect(bloqueadosDelChatAhora()?.has('a')).toBe(true);
  });
});
