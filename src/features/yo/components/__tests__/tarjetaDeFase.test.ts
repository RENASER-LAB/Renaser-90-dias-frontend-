/** La tarjeta de fase de Yo (diseño B): qué dice, y que no inventa la barra si no hay días. */
import { describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space }) };
});
jest.mock('../../../../utils/tacto', () => ({ tacto: { logro: jest.fn(), seleccion: jest.fn() } }));

import { dark } from '../../../../theme/tokens';
import { TarjetaDeFase } from '../TarjetaDeFase';

const ANIMAL = { nombre: 'Gorila', imagen: 1, imagenDeRespaldo: 2 };
const BASE = { numero: 2, totalDeFases: 4, nombreDeLaFase: 'El Ciclo Alquímico', rango: 'Días 8–34', animal: ANIMAL, diasDelPrograma: 90 };

function textos(props: Partial<React.ComponentProps<typeof TarjetaDeFase>>): string {
  let raiz!: ReactTestRenderer;
  act(() => { raiz = TestRenderer.create(React.createElement(TarjetaDeFase, { ...BASE, ...props })); });
  return raiz.root.findAll((n: ReactTestInstance) => n.type === 'Text')
    .map((n: ReactTestInstance) => [n.props.children].flat(Infinity).map((h: unknown) => (typeof h === 'string' || typeof h === 'number' ? String(h) : '')).join('')).join('|');
}

/** Lo que oye el lector de pantalla: ahí sigue lo que el rediseño del 2026-12-14 dejó de dibujar. */
function etiqueta(props: Partial<React.ComponentProps<typeof TarjetaDeFase>>): string {
  let raiz!: ReactTestRenderer;
  act(() => { raiz = TestRenderer.create(React.createElement(TarjetaDeFase, { ...BASE, ...props })); });
  return String(raiz.root.findAll(n => typeof n.props.accessibilityLabel === 'string')[0].props.accessibilityLabel);
}

describe('TarjetaDeFase', () => {
  // spec 063 FR-012
  it('dice la fase, su nombre, «El Método» y «Día N de M» con el plazo de la formación', () => {
    const t = textos({ diasDeLaFase: { dia: 8, total: 27 }, diaDelPrograma: 15 });
    expect(t).toContain('Fase 2 de 4|El Ciclo Alquímico|El Método|Día 15 |de 90');
    expect(textos({ diaDelPrograma: 15, diasDelPrograma: 365 })).toContain('de 365');
  });

  it('el número es el MISMO día que Plan (Día 30 de 90), no el día dentro de la fase', () => {
    // Pedido del dueño, 2026-10-06 («ajusta el texto, no coincide»).
    const t = textos({ diasDeLaFase: { dia: 23, total: 27 }, diaDelPrograma: 30 });
    expect(t).toContain('Día 30 |de 90');
    expect(t).not.toContain('Día 23 de 27');
  });

  it('el animal y lo que queda de la fase los sigue diciendo la etiqueta, sin «te quedan 0»', () => {
    expect(etiqueta({ diasDeLaFase: { dia: 8, total: 27 }, diaDelPrograma: 15 })).toBe(
      'Fase 2 de 4, El Ciclo Alquímico, días 8–34. Tu animal: Gorila. Día 15 de 90. Te quedan 19 días en esta fase.',
    );
    expect(etiqueta({ diasDeLaFase: { dia: 27, total: 27 }, diaDelPrograma: 34 })).toContain('Último día de esta fase');
    expect(etiqueta({ diasDeLaFase: { dia: 26, total: 27 }, diaDelPrograma: 33 })).toContain('Te queda 1 día en esta fase');
    expect(etiqueta({ diasDeLaFase: null, diaDelPrograma: 15 })).not.toContain('en esta fase');
  });

  // spec 063 FR-012
  it('cada fase tiene su tramo, lleno hasta donde se llegó', () => {
    let raiz!: ReactTestRenderer;
    act(() => { raiz = TestRenderer.create(React.createElement(TarjetaDeFase, { ...BASE, diaDelPrograma: 16 })); });
    const anchos = raiz.root.findAll(n => n.type === 'View' && n.props.testID === 'relleno-de-tramo')
      .map(n => Object.assign({}, ...[n.props.style].flat(3)).width);
    expect(anchos).toEqual(['100%', '33%', '0%', '0%']);
  });

  it('sin saber el día no dibuja los tramos: no se inventa un avance', () => {
    expect(textos({ diasDeLaFase: null, diaDelPrograma: null })).not.toContain('de 90');
  });

  it('con `onAbrir` es un botón (Yo abre El Método); sin él, la vista previa de Administración no lo es', () => {
    const botones = (props: object) => {
      let raiz!: ReactTestRenderer;
      act(() => { raiz = TestRenderer.create(React.createElement(TarjetaDeFase, { ...BASE, ...props })); });
      return raiz.root.findAll(n => n.props.accessibilityRole === 'button').length;
    };
    expect(botones({ onAbrir: () => undefined })).toBeGreaterThan(0);
    expect(botones({})).toBe(0);
  });

  it('«¡Entraste en la Fase N!» solo cuando toca celebrar', () => {
    expect(textos({ celebrar: false })).not.toContain('Entraste');
    expect(textos({ celebrar: true })).toContain('¡Entraste en la Fase 2!');
  });

  it('se dibuja con la paleta que se le pase (la vista previa del administrador en oscuro)', () => {
    expect(() => textos({ paleta: dark, diasDeLaFase: { dia: 1, total: 7 } })).not.toThrow();
  });
});
