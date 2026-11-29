import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

/**
 * Lo que se dibuja de Plan como ruta mientras faltan las metas (2026-11-28) y mientras la lectura no termina (spec 058, #269, #271).
 */

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }) };
});
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true, useFocusEffect: () => undefined }));

import { ContenidoDeLaRuta } from '../ContenidoDeLaRuta';
import { LineaDeLaMeta } from '../RutaDelPlan';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: ReactTestRenderer | null = null;
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
});
const textos = () =>
  raiz!.root
    .findAll(x => (x.type as unknown) === 'Text')
    .map(x => React.Children.toArray(x.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''))
    .join(' | ');

const base = {
  eje: 'CUERPO' as const, acciones: [], hoyIso: '2026-11-28', tituloDeLaSemana: null, revisada: null, puedeAgendar: false, sinLectura: false, error: null,
  plazo: '90 días', avance: { cumplidas: 0, total: 0 }, numeroSemana: 1, rangoDeLaSemana: null, loQueViene: [], alTocarNivel: jest.fn(), alAbrirOchentaVeinte: jest.fn(),
  alTocarProximo: jest.fn(),
};
function montar(extra: Record<string, unknown>) {
  act(() => { raiz = TestRenderer.create(React.createElement(ContenidoDeLaRuta, { ...base, ...extra } as never)); });
  // La ruta dibuja los niveles recién cuando mide su ancho: sin esto, lo que «no se ve» tampoco se dibujó nunca y la prueba no probaría nada.
  act(() => {
    for (const x of raiz!.root.findAll(n => typeof n.type === 'string' && typeof n.props.onLayout === 'function')) {
      x.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 600 } } });
    }
  });
}

describe('Plan como ruta sin las metas de 90 días', () => {
  // spec 058 FR-006
  it('muestra UN solo nivel, «Escribe tus metas»; sin la franja «Primero escribe tus metas», sin candados ni cofre', () => {
    montar({ estadoDeLaSemana: 'bloqueada' });
    const t = textos();
    expect(t).toContain('Escribe tus metas');
    expect(t).not.toContain('Primero escribe tus metas');
    expect(t).not.toContain('Cierra tu semana');
    expect(t).not.toContain('Tus acciones');
    expect(t).not.toContain('Semana 1');
  });

  // spec 058 FR-009 (2026-11-28): una sola entrada para agendar, el «+» (ya no hay botón «Organizar mi semana» debajo de la ruta)
  it('la ruta no trae el botón «Organizar mi semana»', () => {
    montar({ estadoDeLaSemana: 'planificada', tituloDeLaSemana: 'Caminar 5 días', puedeAgendar: true });
    expect(textos()).not.toContain('Organizar mi semana');
    expect(textos()).toContain('Agendar');
  });

  // spec 058 FR-006
  it('la línea de la meta se esconde mientras falta la meta, y sale cuando la lectura va en curso o falla', () => {
    act(() => { raiz = TestRenderer.create(React.createElement(LineaDeLaMeta, { roca: null, cargando: false, error: null, })); });
    expect(raiz!.toJSON()).toBeNull();
    expect(textos()).not.toContain('Escribe tu meta de');
    act(() => raiz!.update(React.createElement(LineaDeLaMeta, { roca: null, cargando: true, error: null, })));
    expect(textos()).toContain('Cargando tu objetivo');
  });

  // spec 058 FR-003 (#269): en frío, mientras la lectura no termina, no se inventa ningún nivel
  it('mientras la semana se lee (en frío) no se dibuja ningún nivel de metas ni de acciones', () => {
    montar({ estadoDeLaSemana: 'cargando' });
    const t = textos();
    expect(t).not.toContain('Escribe tus metas');
    expect(t).not.toContain('Arma tu semana');
  });
});
