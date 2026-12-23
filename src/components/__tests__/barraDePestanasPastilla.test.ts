/**
 * La marca de la pestaña abierta (rediseño del 2026-12-23): un fondo dorado suave tras el ícono relleno y el nombre, dentro de una
 * píldora que flota. Reemplaza a la línea con resplandor del 2026-12-14. Sigue sin depender solo del color: también cambia la forma.
 */
import { describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { StyleSheet } from 'react-native';
import { Circle, Path, Rect } from 'react-native-svg';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../theme/tokens')>('../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 24, left: 0, right: 0 }),
}));

import { SOLAPE, TabBar } from '../TabBar';
import { Icon } from '../Icon';
import { light } from '../../theme/tokens';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const RUTAS = ['Hoy', 'Plan', 'Training', 'Comunidad', 'Yo'];
const NOMBRES = ['Hoy', 'Plan', 'Entrenar', 'Comunidad', 'Yo'];
const PASTILLA = 'marca-de-la-pestana-abierta';

function dibujar(indice: number): ReactTestRenderer {
  const routes = RUTAS.map(name => ({ key: `${name}-k`, name }));
  const props = {
    state: { index: indice, routes },
    descriptors: Object.fromEntries(routes.map(r => [r.key, { options: {} }])),
    navigation: { navigate: () => undefined },
  } as unknown as React.ComponentProps<typeof TabBar>;
  let raiz!: ReactTestRenderer;
  act(() => {
    raiz = TestRenderer.create(React.createElement(TabBar, props));
  });
  return raiz;
}

const pestana = (raiz: ReactTestRenderer, nombre: string): ReactTestInstance =>
  raiz.root.findAll(n => n.props.accessibilityRole === 'tab' && n.props.accessibilityLabel === nombre)[0];

/** Las pastillas dibujadas (solo el nodo nativo, no el componente que lo envuelve). */
const pastillas = (nodo: ReactTestInstance): ReactTestInstance[] =>
  nodo.findAll(n => n.props.testID === PASTILLA && typeof n.type === 'string');

const estilo = (n: ReactTestInstance) => StyleSheet.flatten(n.props.style) as Record<string, unknown>;

describe('la marca de la pestaña abierta', () => {
  it('hay una sola y está en la pestaña abierta, también en Entrenar', () => {
    for (let indice = 0; indice < RUTAS.length; indice++) {
      const raiz = dibujar(indice);
      expect(pastillas(raiz.root)).toHaveLength(1);
      expect(pastillas(pestana(raiz, NOMBRES[indice]))).toHaveLength(1);
    }
  });

  it('va fuera del flujo: no cambia el alto de la barra ni corre el nombre', () => {
    expect(estilo(pastillas(dibujar(0).root)[0]).position).toBe('absolute');
    expect(estilo(pestana(dibujar(0), 'Hoy'))).toEqual(estilo(pestana(dibujar(1), 'Hoy')));
  });

  // spec 063 FR-002
  it('es un fondo dorado suave que abraza ícono y nombre, con el ícono relleno; las demás siguen de línea', () => {
    const raiz = dibujar(0);
    expect(estilo(pastillas(raiz.root)[0]).backgroundColor).toBe(light.goldWash);
    const rellenos = (nombre: string) => pestana(raiz, nombre).findAll(n => n.props.testID === 'icono-relleno').length;
    expect(rellenos('Hoy')).toBeGreaterThan(0);
    for (const otra of ['Plan', 'Entrenar', 'Comunidad', 'Yo']) expect(rellenos(otra)).toBe(0);
    const [icono] = pestana(raiz, 'Plan').findAll(n => n.type === Icon);
    for (const tipo of [Path, Circle, Rect]) for (const trazo of icono.findAll(n => n.type === tipo)) expect(trazo.props.fill).toBe('none');
  });

  it('las cinco tienen su ícono relleno: ninguna abierta se queda de línea', () => {
    for (let i = 0; i < RUTAS.length; i++) expect(pestana(dibujar(i), NOMBRES[i]).findAll(n => n.props.testID === 'icono-relleno').length).toBeGreaterThan(0);
  });

  it('se monta sobre la pantalla menos que el relleno final de 36, para no tapar lo último', () => {
    expect(SOLAPE).toBeLessThan(36);
  });

  // spec 063 FR-001
  it('la barra es una píldora flotante, la misma en las cinco pestañas', () => {
    const pildora = (i: number) => estilo(dibujar(i).root.findAll(n => n.props.testID === 'pildora-de-la-barra' && typeof n.type === 'string')[0]);
    expect(pildora(0).borderRadius).toBeGreaterThanOrEqual(30);
    for (let i = 1; i < RUTAS.length; i++) expect(pildora(i)).toEqual(pildora(0));
  });

  it('aparece sin animación (se cambia de pestaña decenas de veces al día)', () => {
    expect(Object.keys(estilo(pastillas(dibujar(3).root)[0])).filter(k => /^(transition|animation)/.test(k))).toEqual([]);
  });
});
