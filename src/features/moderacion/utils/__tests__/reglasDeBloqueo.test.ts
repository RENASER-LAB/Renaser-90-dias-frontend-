import { describe, expect, it, jest } from '@jest/globals';

jest.mock('../../../../services/http/apiClient', () => {
  const real = jest.requireActual<typeof import('../../../../services/http/apiClient')>('../../../../services/http/apiClient');
  return { ...real };
});

import { ApiError } from '../../../../services/http/apiClient';
import type { DestinoDeModeracion } from '../../types/moderacion.types';
import { TEXTOS_DE_BLOQUEO, clasificarFalloDeModeracion, detalleDeLaPersonaBloqueada, opcionesDelMenu, textoDelFallo, veMasOpciones } from '../reglasDeBloqueo';

const destino: DestinoDeModeracion = { tipo: 'PUBLICACION', objetivoId: 'p1', autorId: 'u2', autorNombre: 'Luis' };
const base = { destino, esMio: false, denunciasDisponibles: true, bloqueosDisponibles: true, yaDenunciada: false };

// spec 061 FR-001 FR-021
describe('las filas del «…»', () => {
  it('en lo de otra persona: denunciar y bloquear, con su nombre', () => {
    expect(opcionesDelMenu(base)).toEqual([
      { clave: 'denunciar', etiqueta: 'Denunciar publicación', yaDenunciada: false },
      { clave: 'bloquear', etiqueta: 'Bloquear a Luis' },
    ]);
  });

  it('en lo propio no hay nada', () => {
    expect(opcionesDelMenu({ ...base, esMio: true })).toEqual([]);
  });

  it('sin saber quién lo escribió no se ofrece bloquear, pero sí denunciar', () => {
    const filas = opcionesDelMenu({ ...base, destino: { ...destino, autorId: null } });
    expect(filas.map(f => f.clave)).toEqual(['denunciar']);
  });

  it('con cada funcionalidad apagada, esa fila no sale', () => {
    expect(opcionesDelMenu({ ...base, denunciasDisponibles: false }).map(f => f.clave)).toEqual(['bloquear']);
    expect(opcionesDelMenu({ ...base, bloqueosDisponibles: false }).map(f => f.clave)).toEqual(['denunciar']);
  });

  it('si ya la denunció, la fila lo marca', () => {
    const [fila] = opcionesDelMenu({ ...base, yaDenunciada: true });
    expect(fila).toMatchObject({ clave: 'denunciar', yaDenunciada: true });
  });
});

describe('quién ve el «…» de «Más opciones»', () => {
  const ok = { ofrecida: true, puedeModerar: false, miId: 'u1', autorId: 'u2' };
  it('lo de otra persona sí', () => expect(veMasOpciones(ok)).toBe(true));
  it('lo propio, no', () => expect(veMasOpciones({ ...ok, autorId: 'u1' })).toBe(false));
  it('quien modera conserva su «…» de siempre', () => expect(veMasOpciones({ ...ok, puedeModerar: true })).toBe(false));
  it('sin la funcionalidad, lo que está subiéndose o sin autor, no', () => {
    expect(veMasOpciones({ ...ok, ofrecida: false })).toBe(false);
    expect(veMasOpciones({ ...ok, pendiente: true })).toBe(false);
    expect(veMasOpciones({ ...ok, autorId: null })).toBe(false);
    expect(veMasOpciones({ ...ok, miId: null })).toBe(false);
  });
});

// spec 061 FR-024
describe('qué hace la app con lo que contesta el servidor', () => {
  it('409 es la relación protegida: se ofrece silenciar o denunciar', () => {
    expect(clasificarFalloDeModeracion(new ApiError(409, 'Te acompaña', { codigo: 'RELACION_PROTEGIDA' }))).toBe('protegida');
  });
  it('sin señal, tope y no existe se distinguen', () => {
    expect(clasificarFalloDeModeracion(new ApiError(0, 'sin red'))).toBe('sin_red');
    expect(clasificarFalloDeModeracion(new ApiError(429, 'tope', { codigo: 'TOPE_DE_DENUNCIAS' }))).toBe('tope');
    expect(clasificarFalloDeModeracion(new ApiError(404, 'no'))).toBe('no_existe');
    expect(clasificarFalloDeModeracion(new Error('x'))).toBe('otro');
  });
  it('el motivo del servidor se muestra cuando no es un caso con texto propio', () => {
    expect(textoDelFallo('otro', { sinConexion: 'sin red' }, 'Tu cuenta no puede hacer esto.')).toBe('Tu cuenta no puede hacer esto.');
    expect(textoDelFallo('sin_red', { sinConexion: 'sin red' }, 'x')).toBe('sin red');
  });
  it('el diálogo del bloqueo dice lo aprobado', () => {
    expect(TEXTOS_DE_BLOQUEO.titulo('Luis')).toBe('¿Bloquear a Luis?');
    expect(TEXTOS_DE_BLOQUEO.protegidaTitulo).toBe('Esta persona te acompaña');
  });
  it('la fila de una persona en pausa dice por qué', () => {
    expect(detalleDeLaPersonaBloqueada('EN_PAUSA')).toBe('En pausa: te acompaña en el programa');
  });
});
