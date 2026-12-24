/**
 * La marca de la pestaña abierta (rediseño del 2026-12-14): una línea dorada arriba y un resplandor, por fuera del flujo. Reemplaza a la pastilla
 * `goldWash` del 2026-10-05. Sigue sin depender solo del color (claro y oscuro tienen el dorado y el gris a brillo parecido).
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

import { TabBar } from '../TabBar';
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

  it('la línea es dorada y el ícono sigue de línea, sin relleno', () => {
    const raiz = dibujar(0);
    const linea = pastillas(raiz.root)[0].findAll(n => typeof n.type === 'string' && estilo(n)?.height === 3);
    expect(linea.map(n => estilo(n).backgroundColor)).toEqual([light.gold]);
    const [icono] = pestana(raiz, 'Hoy').findAll(n => n.type === Icon);
    for (const tipo of [Path, Circle, Rect]) for (const trazo of icono.findAll(n => n.type === tipo)) expect(trazo.props.fill).toBe('none');
  });

  it('aparece sin animación (se cambia de pestaña decenas de veces al día)', () => {
    expect(Object.keys(estilo(pastillas(dibujar(3).root)[0])).filter(k => /^(transition|animation)/.test(k))).toEqual([]);
  });
});
