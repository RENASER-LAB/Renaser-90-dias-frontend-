import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('../../../../services/http/apiClient', () => {
  const real = jest.requireActual<typeof import('../../../../services/http/apiClient')>('../../../../services/http/apiClient');
  return { ...real, getTokenSesion: () => 'sesion-1' };
});
jest.mock('../../../sinRed/almacen', () => ({
  almacen: () => ({ getItem: async () => null, setItem: async () => undefined }),
}));
const mockReglas = jest.fn<() => Promise<unknown>>();
jest.mock('../../api/moderacionApi', () => ({
  consultarReglas: () => mockReglas(),
  esFuncionalidadAusente: (e: { status?: number }) => e?.status === 404,
}));

import {
  _ponerEstadoDeModeracion,
  _reiniciarModeracion,
  cargarDisponibilidadDeModeracion,
  escucharHojasDeModeracion,
  leerEstadoDeModeracion,
  pedirNormas,
  terminarNormas,
  type EventoDeHoja,
} from '../moderacionUi';

const REGLAS = { version: 1, texto: '', correo: 'renaserlab@gmail.com', plazoHoras: 24, aceptada: false, borrador: false, exigidas: false };

beforeEach(() => {
  _reiniciarModeracion();
  mockReglas.mockReset();
});

// spec 061 FR-038
describe('si el servidor lo ofrece', () => {
  it('un 404 lo esconde para toda la sesión', async () => {
    mockReglas.mockRejectedValue({ status: 404 });
    await cargarDisponibilidadDeModeracion('u1');
    expect(leerEstadoDeModeracion().ofrecido).toBe('no');
    await cargarDisponibilidadDeModeracion('u1');
    expect(mockReglas).toHaveBeenCalledTimes(1);
  });

  it('un fallo de red no decide nada: se vuelve a preguntar', async () => {
    mockReglas.mockRejectedValueOnce({ status: 0 });
    await cargarDisponibilidadDeModeracion('u1');
    expect(leerEstadoDeModeracion().ofrecido).toBe('desconocido');
    mockReglas.mockResolvedValueOnce(REGLAS);
    await cargarDisponibilidadDeModeracion('u1');
    expect(leerEstadoDeModeracion().ofrecido).toBe('si');
  });

  it('dos pantallas que preguntan a la vez hacen una sola lectura', async () => {
    mockReglas.mockResolvedValue(REGLAS);
    await Promise.all([cargarDisponibilidadDeModeracion('u1'), cargarDisponibilidadDeModeracion('u1')]);
    expect(mockReglas).toHaveBeenCalledTimes(1);
  });
});

// spec 061 FR-030
describe('la compuerta de las normas', () => {
  it('si el servidor no lo ofrece, deja seguir sin abrir nada', async () => {
    const vistos: EventoDeHoja[] = [];
    escucharHojasDeModeracion(e => vistos.push(e));
    expect(await pedirNormas()).toBe(true);
    expect(vistos).toEqual([]);
  });

  it('si ya aceptó, deja seguir', async () => {
    _ponerEstadoDeModeracion({ ofrecido: 'si', reglas: { ...REGLAS, aceptada: true } });
    expect(await pedirNormas()).toBe(true);
  });

  it('si no aceptó, abre la hoja y espera: «Acepto» deja seguir y «Ahora no» no', async () => {
    _ponerEstadoDeModeracion({ ofrecido: 'si', reglas: REGLAS });
    const vistos: EventoDeHoja[] = [];
    escucharHojasDeModeracion(e => vistos.push(e));
    const espera = pedirNormas();
    expect(vistos).toEqual([{ tipo: 'normas' }]);
    terminarNormas(true);
    expect(await espera).toBe(true);

    const otra = pedirNormas();
    terminarNormas(false);
    expect(await otra).toBe(false);
  });

  it('un borrador que el servidor no exige no se pide aceptar', async () => {
    _ponerEstadoDeModeracion({ ofrecido: 'si', reglas: { ...REGLAS, borrador: true, exigidas: false } });
    const vistos: EventoDeHoja[] = [];
    escucharHojasDeModeracion(e => vistos.push(e));
    expect(await pedirNormas()).toBe(true);
    expect(vistos).toEqual([]);
  });

  it('un borrador que el servidor sí exige se pide', async () => {
    _ponerEstadoDeModeracion({ ofrecido: 'si', reglas: { ...REGLAS, borrador: true, exigidas: true } });
    const vistos: EventoDeHoja[] = [];
    escucharHojasDeModeracion(e => vistos.push(e));
    const espera = pedirNormas();
    expect(vistos).toEqual([{ tipo: 'normas' }]);
    terminarNormas(true);
    await espera;
  });

  it('un segundo toque mientras la hoja está abierta comparte la misma espera: una hoja', async () => {
    _ponerEstadoDeModeracion({ ofrecido: 'si', reglas: REGLAS });
    const vistos: EventoDeHoja[] = [];
    escucharHojasDeModeracion(e => vistos.push(e));
    const a = pedirNormas();
    const b = pedirNormas();
    expect(vistos).toHaveLength(1);
    terminarNormas(true);
    expect(await Promise.all([a, b])).toEqual([true, true]);
  });
});
