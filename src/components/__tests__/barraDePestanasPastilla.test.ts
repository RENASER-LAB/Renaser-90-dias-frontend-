/**
 * La pestaña abierta y la píldora (dueño, 2026-12-28: «quita el punto debajo, deja solo la figura como se viene manejando y hazlo como Uber, que lo
 * tiene un poco arriba»). No depende solo del color: el nombre va en negrita.
 */
import { describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Circle, Path, Rect } from 'react-native-svg';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

const mockModo: { mode: 'light' | 'dark' } = { mode: 'light' };
jest.mock('../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../theme/tokens')>('../../theme/tokens');
  return {
    useTheme: () => ({ mode: mockModo.mode, c: tokens[mockModo.mode], t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 24, left: 0, right: 0 }),
}));

import { aireDebajoDeLaBarra, FILO_DE_NOCHE, SOLAPE, SUBE_DE_NOCHE, TabBar, VELO, VELO_DE_NOCHE } from '../TabBar';
import { useEspacioDeLaBarra } from '../../navigation/barraAlDesplazar/espacioDeLaBarra';
import { Icon } from '../Icon';
import { fuentes } from '../../theme/fuentes';
import { dark, light } from '../../theme/tokens';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const RUTAS = ['Hoy', 'Plan', 'Training', 'Comunidad', 'Yo'];
const NOMBRES = ['Hoy', 'Plan', 'Entrenar', 'Comunidad', 'Yo'];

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

/** Lo que la barra dejó reservado, leído como lo lee una pantalla. */
function leerEspacioDeLaBarra(): number {
  let espacio = -1;
  const Lector = () => {
    espacio = useEspacioDeLaBarra();
    return null;
  };
  act(() => {
    TestRenderer.create(React.createElement(Lector));
  });
  return espacio;
}

const pestana = (raiz: ReactTestRenderer, nombre: string): ReactTestInstance =>
  raiz.root.findAll(n => n.props.accessibilityRole === 'tab' && n.props.accessibilityLabel === nombre)[0];

const estilo = (n: ReactTestInstance) => StyleSheet.flatten(n.props.style) as Record<string, unknown>;

describe('la marca de la pestaña abierta', () => {
  // spec 063 FR-002
  it('se dice con el dorado del ícono y del nombre, y con la negrita: sin punto ni fondo detrás', () => {
    for (let indice = 0; indice < RUTAS.length; indice++) {
      const raiz = dibujar(indice);
      NOMBRES.forEach((nombre, i) => {
        const icono = pestana(raiz, nombre).findAll(n => n.type === Icon)[0];
        const rotulo = pestana(raiz, nombre).findAll(n => n.type === Text)[0];
        const abierta = i === indice;
        expect(icono.props.color).toBe(abierta ? light.goldInk : light.tabInactive);
        expect(estilo(rotulo)).toMatchObject({ color: abierta ? light.goldInk : light.tabInactive, fontFamily: abierta ? fuentes.seminegrita : fuentes.media });
        for (const tipo of [Path, Circle, Rect]) for (const trazo of icono.findAll(n => n.type === tipo)) expect(trazo.props.fill).toBe('none');
        // Nada más que el ícono y el nombre.
        expect(pestana(raiz, nombre).findAll(n => (n.type as unknown) === 'View' && Boolean(estilo(n)?.backgroundColor))).toHaveLength(0);
      });
    }
  });

  it('abrirla no cambia su tamaño ni corre a las demás', () => {
    expect(estilo(pestana(dibujar(0), 'Hoy'))).toEqual(estilo(pestana(dibujar(1), 'Hoy')));
  });

  // spec 063 FR-001
  it('flota 8 sobre los gestos o los botones de Android; en iPhone, el borde seguro ya la deja a esa altura', () => {
    expect(aireDebajoDeLaBarra(24, 'android')).toBe(32);
    expect(aireDebajoDeLaBarra(48, 'android')).toBe(56);
    expect(aireDebajoDeLaBarra(0, 'android')).toBe(18);
    expect(aireDebajoDeLaBarra(34, 'ios')).toBe(34);
    expect(aireDebajoDeLaBarra(0, 'ios')).toBe(18);
  });

  // Dueño, 2026-12-29: «el fondo que se transparente como Uber» y, al verlo sin nada, «no tanto transparente».
  it('detrás de la píldora hay un velo que suaviza y nunca tapa: arranca en nada y no llega a opaco', () => {
    const fuerza = VELO.map(([, f]) => parseInt(f, 16) / 255);
    expect(fuerza[0]).toBe(0);
    expect([...fuerza].sort((a, b) => a - b)).toEqual(fuerza);
    expect(fuerza[fuerza.length - 1]).toBeGreaterThan(0.7);
    expect(fuerza[fuerza.length - 1]).toBeLessThan(0.95);
    const [velo] = dibujar(0).root.findAll(n => n.props.testID === 'velo-de-la-barra');
    expect(velo.props.colors).toEqual(VELO.map(([, f]) => `${light.bg}${f}`));
    expect(velo.props.pointerEvents).toBe('none');
  });

  // Dueño, 2026-12-29: «tener cuidado con esta parte», sobre el modo oscuro.
  it('de noche el velo es más fuerte en todo el recorrido, y tampoco llega a tapar', () => {
    const en = (velo: typeof VELO, x: number) => {
      const i = velo.findIndex(([d]) => d >= x);
      const [[d0, f0], [d1, f1]] = [velo[Math.max(0, i - 1)], velo[i]];
      const [a, b] = [parseInt(f0, 16), parseInt(f1, 16)];
      return d1 === d0 ? b : a + ((b - a) * (x - d0)) / (d1 - d0);
    };
    for (const x of [0.2, 0.4, 0.6, 0.8, 1]) expect(en(VELO_DE_NOCHE, x)).toBeGreaterThan(en(VELO, x));
    expect(en(VELO_DE_NOCHE, 1)).toBeLessThan(255);
  });

  // Dueño, 2026-12-29: «la navegación de acuerdo al negro que tenemos». El gris de antes desentonaba.
  it('de noche la píldora es del mismo negro que la pantalla y se nota por su filo claro', () => {
    mockModo.mode = 'dark';
    try {
      const [pildora] = dibujar(0).root.findAll(n => n.props.testID === 'pildora-de-la-barra' && typeof n.type === 'string');
      const lisos = pildora.findAll(n => typeof n.type === 'string' && Boolean(estilo(n)?.backgroundColor)).map(n => estilo(n).backgroundColor).filter(color => color !== 'transparent');
      expect(new Set(lisos)).toEqual(new Set([dark.bg]));
      expect(estilo(pildora)).toMatchObject({ borderColor: FILO_DE_NOCHE, borderWidth: 1 });
      // Se distingue del negro bastante más que el borde de una tarjeta.
      const claridad = 255 * Number(/([\d.]+)\)$/.exec(FILO_DE_NOCHE)?.[1]);
      expect(claridad).toBeGreaterThan(1.5 * parseInt(dark.border.slice(1, 3), 16));
    } finally {
      mockModo.mode = 'light';
    }
  });

  // Dueño, 2026-12-29: «no corregiste el borde». El velo arrancaba en la barra y cortaba la tarjeta de atrás en una raya.
  it('de noche el velo empieza antes que la barra, sube de a poco, y ese alto se reserva', () => {
    const velo = () => estilo(dibujar(0).root.findAll(n => n.props.testID === 'velo-de-la-barra')[0]).top;
    const reservado = () => {
      const raiz = dibujar(0);
      const caja = raiz.root.findAll(n => typeof n.props.onLayout === 'function' && n.props.accessibilityRole !== 'tab')[0];
      act(() => caja.props.onLayout({ nativeEvent: { layout: { height: 100 } } }));
      return leerEspacioDeLaBarra();
    };
    expect(velo()).toBeCloseTo(0);
    const deDia = reservado();
    mockModo.mode = 'dark';
    try {
      expect(velo()).toBe(-SUBE_DE_NOCHE);
      expect(reservado()).toBe(deDia + SUBE_DE_NOCHE);
    } finally {
      mockModo.mode = 'light';
    }
    // Ningún salto: en cada tramo de la subida, menos de la mitad de la fuerza.
    const subida = VELO_DE_NOCHE.filter(([x]) => x <= 0.24).map(([, f]) => parseInt(f, 16) / 255);
    subida.slice(1).forEach((f, i) => expect(f - subida[i]).toBeLessThan(0.5));
  });

  it('fuera de la píldora no hay ningún color liso, en ninguna pestaña', () => {
    for (let i = 0; i < RUTAS.length; i++) {
      const raiz = dibujar(i);
      const pintadas = raiz.root.findAll(n => typeof n.type === 'string' && Boolean(estilo(n)?.backgroundColor));
      const [pildora] = raiz.root.findAll(n => n.props.testID === 'pildora-de-la-barra' && typeof n.type === 'string');
      const dentro = pildora.findAll(() => true);
      expect(pintadas.length).toBeGreaterThan(0);
      for (const p of pintadas) expect(dentro).toContain(p);
      // Y flota por encima de la pantalla: en Android, sin subir de capa, se dibujaba debajo.
      const [caja] = raiz.root.findAll(n => n.props.testID === 'caja-de-la-barra');
      expect(estilo(caja)).toMatchObject({ position: 'absolute', zIndex: 1, elevation: 1, shadowColor: 'transparent' });
    }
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
});
