import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

/**
 * Plan → «Esta semana»: cada eje dice si ESE eje ya está revisado (#262). Antes la tarjeta decidía por el estado de toda la semana: el
 * servidor guardaba la revisión de Cuerpo, pero la tarjeta de Cuerpo seguía ofreciendo «Cerrar este objetivo con mi revisión» hasta que
 * los tres ejes estuvieran revisados, y la persona podía abrir la hoja y revisar otra vez el mismo eje. Ahora manda `revisada` (la nota
 * del eje abierto): con nota, «Revisada · te pusiste N de 10»; sin nota, el enlace, aunque la semana ya esté «cerrada» por otros ejes.
 */

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
// «Tu 80/20» tiene su propia prueba: acá solo se importa, no se dibuja.
jest.mock('../../../ochenta-veinte/api/ochentaVeinteApi', () => ({ obtenerOchentaVeinteDeLaPersona: () => new Promise(() => undefined) }));
jest.mock('../../../../components/hojaDesdeAbajo/HojaDesdeAbajo', () => ({ HojaDesdeAbajo: () => null }));

import { TarjetaEstaSemana, type EstadoDeLaSemana } from '../TarjetasDelPlan';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const alRevisar = jest.fn();
let raiz: ReactTestRenderer | null = null;
function montar(estado: EstadoDeLaSemana, revisada: number | null, titulo: string | null = 'Caminar cinco días') {
  act(() => {
    raiz = TestRenderer.create(
      React.createElement(TarjetaEstaSemana, {
        estado,
        numeroSemana: 3,
        titulo,
        revisada,
        avance: { cumplidas: 2, total: 6 },
        error: null,
        alArmar: jest.fn(),
        alRevisar,
        alArmarLaQueEmpieza: jest.fn(),
      }),
    );
  });
}
const textos = (): string[] =>
  raiz!.root
    .findAll(x => (x.type as unknown) === 'Text')
    .map(x => React.Children.toArray(x.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''));
const enlaceDeRevisar = (): ReactTestInstance | undefined =>
  raiz!.root.findAll(
    x => typeof x.props.onPress === 'function' && x.findAll(h => (h.type as unknown) === 'Text' && h.props.children === 'Cerrar este objetivo con mi revisión').length > 0,
  )[0];

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  alRevisar.mockReset();
});

describe('«Esta semana» decide por el eje, no por toda la semana (#262)', () => {
  it('con el eje revisado y la semana todavía en curso dice «Revisada · te pusiste 8 de 10» y no ofrece volver a cerrarlo', () => {
    montar('planificada', 8);
    expect(textos()).toContain('Revisada · te pusiste 8 de 10');
    expect(enlaceDeRevisar()).toBeUndefined();
  });

  it('con el eje sin revisar y la semana en curso ofrece «Cerrar este objetivo con mi revisión», que abre la revisión', () => {
    montar('planificada', null);
    expect(textos().some(t => t.startsWith('Revisada'))).toBe(false);
    expect(enlaceDeRevisar()).toBeDefined();
    act(() => enlaceDeRevisar()!.props.onPress());
    expect(alRevisar).toHaveBeenCalledTimes(1);
  });

  it('con la semana cerrada (los tres revisados) sigue diciendo «Revisada · te pusiste N de 10»', () => {
    montar('cerrada', 7);
    expect(textos()).toContain('Revisada · te pusiste 7 de 10');
    expect(enlaceDeRevisar()).toBeUndefined();
  });

  it('una nota de 0 también es una revisión hecha (no se confunde con «sin nota»)', () => {
    montar('planificada', 0);
    expect(textos()).toContain('Revisada · te pusiste 0 de 10');
    expect(enlaceDeRevisar()).toBeUndefined();
  });

  it('nunca dice «te pusiste null de 10»: una semana «cerrada» sin nota en este eje ofrece el enlace', () => {
    montar('cerrada', null);
    expect(textos().join(' | ')).not.toContain('null');
    expect(enlaceDeRevisar()).toBeDefined();
  });
});
