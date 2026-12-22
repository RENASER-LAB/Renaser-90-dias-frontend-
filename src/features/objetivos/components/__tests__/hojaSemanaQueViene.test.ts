/** «La semana que viene» (mockup del 2026-12-22): las fechas salen del día del programa y los plazos son la ventana semanal. */
import { describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }) };
});
jest.mock('../../../../hooks/useSystemBackHandler', () => ({ useSystemBackHandler: () => undefined }));
type PropsDeHoja = { visible?: boolean; alTerminarDeCerrar?: () => void; children?: React.ReactNode; pie?: React.ReactNode };
let mockHoja: PropsDeHoja | null = null;
jest.mock('../../../../components/hojaDesdeAbajo/HojaDesdeAbajo', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return {
    HojaDesdeAbajo: (p: PropsDeHoja) => {
      mockHoja = p;
      return p.visible ? R.createElement(View, null, p.children, p.pie) : null;
    },
  };
});

import { HojaSemanaQueViene } from '../HojaSemanaQueViene';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Miércoles 23/12/2026, día 17: empezó el lunes 7/12; la semana 4 va del 28/12 al 3/01. */
const HOY = new Date(2026, 11, 23, 12);

function dibujar(extra: Partial<React.ComponentProps<typeof HojaSemanaQueViene>> = {}): ReactTestRenderer {
  let r!: ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      React.createElement(HojaSemanaQueViene, {
        visible: true, alCerrar: jest.fn(), numeroSemana: 4, diaPrograma: 17, eje: 'CUERPO', meta: 'Bajar a 78 kg', alVerMiMes: jest.fn(), hoy: HOY, ...extra,
      }),
    );
  });
  return r;
}
const textos = (r: ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => React.Children.toArray(n.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''))
    .join(' | ');
const boton = (r: ReactTestRenderer, label: string) => r.root.findAll(n => n.props.label === label)[0];

describe('HojaSemanaQueViene', () => {
  it('dice las fechas de la semana y cuándo se planifica: domingo 12:00 y lunes 09:00', () => {
    const t = textos(dibujar());
    expect(t).toContain('28 dic al 3 ene');
    expect(t).toContain('Domingo 27');
    expect(t).toContain('12:00');
    expect(t).toContain('Lunes 28');
    expect(t).toContain('09:00');
    expect(t).toContain('Bajar a 78 kg');
  });

  it('sin programa arrancado no inventa fechas ni plazos', () => {
    const t = textos(dibujar({ diaPrograma: 0, meta: null }));
    expect(t).not.toContain('Cuándo planificar');
    expect(t).not.toContain('Tu meta');
  });

  it('«Ver mi mes» cierra y recién cuando la hoja se fue abre el mes', () => {
    const alCerrar = jest.fn();
    const alVerMiMes = jest.fn();
    const r = dibujar({ alCerrar, alVerMiMes });
    act(() => boton(r, 'Ver mi mes').props.onPress());
    expect(alCerrar).toHaveBeenCalledTimes(1);
    expect(alVerMiMes).not.toHaveBeenCalled();
    act(() => mockHoja!.alTerminarDeCerrar!());
    expect(alVerMiMes).toHaveBeenCalledTimes(1);
  });

  it('el domingo sin armar el botón arma la semana', () => {
    const r = dibujar({ alArmar: jest.fn() });
    expect(boton(r, 'Armar mi semana')).toBeDefined();
    expect(boton(r, 'Ver mi mes')).toBeUndefined();
  });
});
