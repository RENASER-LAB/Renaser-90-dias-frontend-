import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../../../services/http/apiClient', () => {
  const real = jest.requireActual<typeof import('../../../../services/http/apiClient')>('../../../../services/http/apiClient');
  return { ...real };
});
jest.mock('../../../../utils/tacto', () => ({ tacto: { logro: jest.fn(), error: jest.fn(), seleccion: jest.fn() } }));
const mockEnviar = jest.fn<(p: unknown) => Promise<{ yaDenunciada: boolean }>>();
jest.mock('../../api/moderacionApi', () => ({ enviarDenuncia: (p: unknown) => mockEnviar(p) }));

import { ApiError } from '../../../../services/http/apiClient';
import type { DestinoDeModeracion } from '../../types/moderacion.types';
import { useDenunciar } from '../useDenunciar';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const D: DestinoDeModeracion = { tipo: 'COMENTARIO', objetivoId: 'c1', autorId: 'u2', autorNombre: 'Luis' };
let raiz: ReactTestRenderer | null = null;
let h!: ReturnType<typeof useDenunciar>;
const mockEnviada = jest.fn<(d: DestinoDeModeracion) => void>();

async function montar() {
  function Sonda() {
    h = useDenunciar({ alEnviada: mockEnviada });
    return null;
  }
  await act(async () => {
    raiz = TestRenderer.create(React.createElement(Sonda));
  });
}

beforeEach(async () => {
  act(() => raiz?.unmount());
  mockEnviar.mockReset();
  mockEnviada.mockReset();
  await montar();
});

// spec 061 FR-002
describe('la hoja de denuncia', () => {
  it('va del motivo al detalle y de ahí a «Gracias por avisarnos»', async () => {
    mockEnviar.mockResolvedValue({ yaDenunciada: false });
    act(() => h.abrir(D));
    expect(h.paso).toBe('motivo');
    act(() => h.elegirMotivo('ACOSO'));
    expect(h.paso).toBe('detalle');
    act(() => h.setDetalle('  me insultó  '));
    await act(async () => {
      await h.enviar();
    });
    expect(mockEnviar).toHaveBeenCalledWith({ destino: D, motivo: 'ACOSO', detalle: 'me insultó' });
    expect(h.paso).toBe('listo');
  });

  it('un toque, un pedido: dos «Enviar» seguidos mandan una sola denuncia', async () => {
    let resolver!: (v: { yaDenunciada: boolean }) => void;
    mockEnviar.mockReturnValue(new Promise(r => (resolver = r)));
    act(() => h.abrir(D));
    act(() => h.elegirMotivo('SPAM'));
    await act(async () => {
      void h.enviar();
      void h.enviar();
    });
    expect(mockEnviar).toHaveBeenCalledTimes(1);
    expect(h.enviando).toBe(true);
    await act(async () => resolver({ yaDenunciada: false }));
    expect(h.enviando).toBe(false);
  });
});

// spec 061 FR-008
describe('cuando falla', () => {
  it('sin señal la hoja no se cierra, dice que necesita conexión y el texto se queda', async () => {
    mockEnviar.mockRejectedValue(new ApiError(0, 'No se pudo conectar'));
    act(() => h.abrir(D));
    act(() => h.elegirMotivo('OTRO'));
    act(() => h.setDetalle('mi texto'));
    await act(async () => {
      await h.enviar();
    });
    expect(h.error).toBe('Necesitas conexión para enviar la denuncia. Tu texto se guarda.');
    expect(h.paso).toBe('detalle');
    expect(h.detalle).toBe('mi texto');
    expect(h.destino).not.toBeNull();
  });

  it('el motivo del servidor se muestra tal cual', async () => {
    mockEnviar.mockRejectedValue(new ApiError(403, 'Tu cuenta está suspendida.'));
    act(() => h.abrir(D));
    act(() => h.elegirMotivo('OTRO'));
    await act(async () => {
      await h.enviar();
    });
    expect(h.error).toBe('Tu cuenta está suspendida.');
  });

  it('el tope diario dice cómo escribir al soporte', async () => {
    mockEnviar.mockRejectedValue(new ApiError(429, 'tope', { codigo: 'TOPE_DE_DENUNCIAS' }));
    act(() => h.abrir(D));
    act(() => h.elegirMotivo('OTRO'));
    await act(async () => {
      await h.enviar();
    });
    expect(h.error).toContain('renaserlab@gmail.com');
  });
});

describe('repetirla', () => {
  it('«yaDenunciada» llega como respuesta normal, no como error', async () => {
    mockEnviar.mockResolvedValue({ yaDenunciada: true });
    act(() => h.abrir(D));
    act(() => h.elegirMotivo('OTRO'));
    await act(async () => {
      await h.enviar();
    });
    expect(h.yaDenunciada).toBe(true);
    expect(h.error).toBeNull();
  });
});

// spec 061 (decisión del dueño, 30/11): quien denuncia deja de ver lo denunciado al instante.
describe('lo denunciado sale de la vista de quien denunció', () => {
  it('al enviar bien avisa a la pantalla con lo denunciado', async () => {
    mockEnviar.mockResolvedValue({ yaDenunciada: false });
    act(() => h.abrir(D));
    act(() => h.elegirMotivo('ACOSO'));
    await act(async () => {
      await h.enviar();
    });
    expect(mockEnviada).toHaveBeenCalledWith(D);
  });

  it('si falla no avisa: sigue a la vista', async () => {
    mockEnviar.mockRejectedValue(new ApiError(0, 'sin red'));
    act(() => h.abrir(D));
    act(() => h.elegirMotivo('ACOSO'));
    await act(async () => {
      await h.enviar();
    });
    expect(mockEnviada).not.toHaveBeenCalled();
  });
});
