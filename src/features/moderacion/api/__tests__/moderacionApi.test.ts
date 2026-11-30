import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockApiFetch = jest.fn<(ruta: string, opciones?: unknown) => Promise<unknown>>();
jest.mock('../../../../services/http/apiClient', () => {
  const real = jest.requireActual<typeof import('../../../../services/http/apiClient')>('../../../../services/http/apiClient');
  return { ...real, apiFetch: (ruta: string, opciones?: unknown) => mockApiFetch(ruta, opciones) };
});

import { ApiError } from '../../../../services/http/apiClient';
import {
  aceptarReglas,
  bloquearPersona,
  consultarReglas,
  desbloquearPersona,
  enviarDenuncia,
  esFuncionalidadAusente,
  leerDenuncia,
  listarBloqueadas,
  listarDenuncias,
  resolverDenuncia,
  yaLaDenuncie,
} from '../moderacionApi';

beforeEach(() => {
  mockApiFetch.mockReset();
});

// spec 061 FR-001 FR-004
describe('denunciar', () => {
  it('POST /reports con tipo, objetivo, motivo y detalle; con conversación en un mensaje', async () => {
    mockApiFetch.mockResolvedValue({ estado: 'enviada' });
    const r = await enviarDenuncia({
      destino: { tipo: 'MENSAJE', objetivoId: 'm1', conversacionId: 'c1', autorId: 'u2', autorNombre: 'Luis' },
      motivo: 'ACOSO',
      detalle: 'texto',
    });
    expect(r).toEqual({ yaDenunciada: false });
    expect(mockApiFetch).toHaveBeenCalledWith('/api/v1/reports', {
      method: 'POST',
      body: { tipo: 'MENSAJE', objetivoId: 'm1', conversacionId: 'c1', motivo: 'ACOSO', detalle: 'texto' },
    });
  });

  it('repetirla (200 con yaDenunciada) no es un error', async () => {
    mockApiFetch.mockResolvedValue({ yaDenunciada: true });
    const r = await enviarDenuncia({ destino: { tipo: 'PUBLICACION', objetivoId: 'p1', autorId: null, autorNombre: 'x' }, motivo: 'OTRO' });
    expect(r.yaDenunciada).toBe(true);
    expect((mockApiFetch.mock.calls[0][1] as { body: Record<string, unknown> }).body).not.toHaveProperty('detalle');
  });

  it('«Ya la denunciaste» sale de /reports/mine/status', async () => {
    mockApiFetch.mockResolvedValue({ denunciada: true });
    expect(await yaLaDenuncie('COMENTARIO', 'c 1')).toBe(true);
    expect(mockApiFetch).toHaveBeenCalledWith('/api/v1/reports/mine/status?tipo=COMENTARIO&objetivoId=c%201', undefined);
  });
});

// spec 061 FR-023
describe('bloquear', () => {
  it('PUT y DELETE sobre /me/blocks/{id} con el tipo', async () => {
    mockApiFetch.mockResolvedValue(undefined);
    await bloquearPersona('u2', 'BLOQUEO');
    await desbloquearPersona('u2', 'SILENCIO');
    expect(mockApiFetch).toHaveBeenNthCalledWith(1, '/api/v1/me/blocks/u2', { method: 'PUT', body: { tipo: 'BLOQUEO' } });
    expect(mockApiFetch).toHaveBeenNthCalledWith(2, '/api/v1/me/blocks/u2?tipo=SILENCIO', { method: 'DELETE' });
  });

  it('la lista aguanta una lista pelada, un objeto, nombres alternativos y una fila rota', async () => {
    mockApiFetch.mockResolvedValue({
      bloqueos: [
        { userId: 'u2', nombre: 'Luis', tipo: 'BLOQUEO', estado: 'EN_PAUSA' },
        { usuarioId: 'u3', tipo: 'SILENCIO' },
        { nombre: 'sin id' },
      ],
    });
    const lista = await listarBloqueadas();
    expect(lista).toEqual([
      { usuarioId: 'u2', nombre: 'Luis', avatarUrl: null, tipo: 'BLOQUEO', estado: 'EN_PAUSA' },
      { usuarioId: 'u3', nombre: 'Miembro Renaser', avatarUrl: null, tipo: 'SILENCIO', estado: 'SILENCIADA' },
    ]);
  });
});

// spec 061 FR-030
describe('las normas', () => {
  it('traen versión, correo y si esta cuenta ya aceptó; sin campos usan lo de siempre', async () => {
    mockApiFetch.mockResolvedValue({ version: 2, texto: 'x', aceptada: true });
    expect(await consultarReglas()).toMatchObject({ version: 2, aceptada: true, correo: 'renaserlab@gmail.com', plazoHoras: 24 });
    mockApiFetch.mockResolvedValue({});
    expect(await consultarReglas()).toMatchObject({ version: 1, aceptada: false });
  });
  it('aceptar es POST con la versión', async () => {
    mockApiFetch.mockResolvedValue(undefined);
    await aceptarReglas(2);
    expect(mockApiFetch).toHaveBeenCalledWith('/api/v1/community/rules/accept', { method: 'POST', body: { version: 2 } });
  });
});

// spec 061 FR-015 FR-016
describe('la bandeja de Administración', () => {
  it('lista con filtros y nunca lee quién denunció', async () => {
    mockApiFetch.mockResolvedValue({
      items: [{ id: 'd1', tipo: 'COMENTARIO', motivoPrincipal: 'SPAM', personas: 3, prioridad: 0, estado: 'ABIERTA', denunciantes: ['u9'] }],
      nextCursor: 'c2',
    });
    const r = await listarDenuncias({ estado: 'ABIERTA', formacion: 'ESCUELA' });
    expect(mockApiFetch.mock.calls[0][0]).toBe('/api/v1/admin/reports?estado=ABIERTA&formacion=ESCUELA');
    expect(r.siguiente).toBe('c2');
    expect(r.filas[0]).toMatchObject({ id: 'd1', personas: 3, prioridadAlta: true });
    expect(JSON.stringify(r)).not.toContain('u9');
  });

  it('el detalle y resolver usan las rutas del plan', async () => {
    mockApiFetch.mockResolvedValue({ id: 'd1', tipo: 'MENSAJE', copiaTexto: 'hola', motivos: [{ motivo: 'ACOSO', cantidad: 2 }], contexto: [{ autor: 'Ana', texto: 'x' }] });
    const d = await leerDenuncia('d1');
    expect(d.motivos).toEqual([{ motivo: 'ACOSO', cantidad: 2 }]);
    expect(d.contexto).toEqual([{ autor: 'Ana', texto: 'x' }]);
    mockApiFetch.mockResolvedValue(undefined);
    await resolverDenuncia('d1', 'DESESTIMAR');
    expect(mockApiFetch).toHaveBeenLastCalledWith('/api/v1/admin/reports/d1/resolve', { method: 'POST', body: { accion: 'DESESTIMAR' } });
  });
});

// spec 061 FR-038
describe('un servidor que todavía no lo ofrece', () => {
  it('404 y los interruptores apagados esconden la funcionalidad; un fallo de red no decide nada', () => {
    expect(esFuncionalidadAusente(new ApiError(404, 'no'))).toBe(true);
    expect(esFuncionalidadAusente(new ApiError(503, 'apagada', { codigo: 'FUNCIONALIDAD_APAGADA' }))).toBe(true);
    expect(esFuncionalidadAusente(new ApiError(0, 'sin red'))).toBe(false);
    expect(esFuncionalidadAusente(new ApiError(500, 'caído'))).toBe(false);
  });
});
