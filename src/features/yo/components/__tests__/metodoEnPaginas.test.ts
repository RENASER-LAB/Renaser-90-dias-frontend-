/**
 * «El Método Renaser» en páginas que se deslizan con el dedo (rediseño de Yo, 2026-10-05). Antes:
 * una tarjeta que «giraba» con el `Animated` de React Native, flechas, y puntos de 8 px tocables.
 */
import { describe, expect, it, jest } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space }) };
});

import { MetodoEnPaginas, paginaEn, type FaseDelMetodo } from '../MetodoEnPaginas';
import { DIAMETRO, MARGEN_DERECHO, SEPARACION } from '../../../renasia/components/lugarDelLanzador';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const FASES: FaseDelMetodo[] = [1, 2, 3, 4].map(numero => ({
  numero,
  titulo: `Fase de prueba ${numero}`,
  rango: `Días ${numero}–${numero + 1}`,
  animal: { nombre: `Animal ${numero}`, imagen: numero, imagenDeRespaldo: numero },
  frase: 'Una frase.',
  resumen: 'Un resumen.',
  puntos: ['Un punto'],
}));

function dibujar(anchoDePantalla = 412, margenLateral = 24, faseActual?: number): ReactTestRenderer {
  let raiz!: ReactTestRenderer;
  act(() => {
    raiz = TestRenderer.create(React.createElement(MetodoEnPaginas, { fases: FASES, margenLateral, faseActual }));
  });
  // El ancho llega con el primer `onLayout`: por defecto, un teléfono de 412.
  const [medidor] = raiz.root.findAll((n: ReactTestInstance) => typeof n.props.onLayout === 'function');
  act(() => medidor.props.onLayout({ nativeEvent: { layout: { width: anchoDePantalla, height: 600, x: 0, y: 0 } } }));
  return raiz;
}

describe('el método en páginas', () => {
  it('engancha página por página y redondea a la más cercana', () => {
    expect(paginaEn(0, 376, 4)).toBe(0);
    expect(paginaEn(187, 376, 4)).toBe(0);
    expect(paginaEn(189, 376, 4)).toBe(1);
    expect(paginaEn(376 * 3, 376, 4)).toBe(3);
    expect(paginaEn(99999, 376, 4)).toBe(3);
    expect(paginaEn(-50, 376, 4)).toBe(0);
    expect(paginaEn(10, 0, 4)).toBe(0);
  });

  it('muestra las cuatro fases en una lista horizontal que engancha, sin que la vecina se asome por el borde', () => {
    const raiz = dibujar();
    const [lista] = raiz.root.findAll(n => n.props.horizontal === true && n.props.snapToInterval !== undefined);
    // 412 − 2 × 24 = 364 de página, más los dos márgenes de separación: la fase vecina empieza justo fuera de la pantalla.
    expect(lista.props.snapToInterval).toBe(412);
    expect(lista.props.decelerationRate).toBe('fast');
    const titulos = raiz.root.findAll(n => n.type === Text && n.props.accessibilityRole === 'header').map(n => n.props.children);
    expect(titulos).toEqual(FASES.map(f => f.titulo));
  });

  // spec 063 FR-015
  it('un mosaico por fase, como pestañas, con la fase en curso elegida y dicha', () => {
    const raiz = dibujar(412, 24, 2);
    const pestanas = raiz.root.findAll(n => n.props.accessibilityRole === 'tab' && typeof n.props.onPress === 'function' && n.props.pressRetentionOffset !== undefined);
    expect(pestanas.map(p => p.props.accessibilityLabel)).toEqual(FASES.map(f => `Fase ${f.numero}, ${f.titulo}`));
    expect(pestanas.map(p => p.props.accessibilityState.selected)).toEqual([false, true, false, false]);
    const textos = raiz.root.findAll(n => n.type === Text).map(n => String(n.props.children));
    expect(textos).toContain('Fase 2 · Actual');
    expect(textos).toContain('Días 2 al 3');
  });

  // spec 063 FR-015
  it('cada fase conserva su frase, su resumen y sus puntos', () => {
    const textos = dibujar().root.findAll(n => n.type === Text).map(n => String(n.props.children));
    expect(textos.filter(t => t === 'Un resumen.')).toHaveLength(4);
    expect(textos.filter(t => t === 'Un punto')).toHaveLength(4);
    expect(textos.filter(t => t === '“Una frase.”')).toHaveLength(4);
  });

  it('una sola acción escrita para quien no desliza: «Siguiente fase»', () => {
    const textos = dibujar().root.findAll(n => n.type === Text).map(n => n.props.children);
    expect(textos).toContain('Siguiente fase');
  });
});

/**
 * Prueba en Android (2026-10-05): el orbe de SER tapaba el borde derecho de «Siguiente fase». La
 * vista ya dejaba `ESPACIO_PARA_LANZADOR` al final, pero eso solo sirve para lo último de la lista;
 * en reposo, el botón quedaba justo a la altura del orbe y ocupando todo el ancho.
 */
describe('«Siguiente fase» deja libre el lugar del botón de SER', () => {
  /** El envoltorio del botón: sus márgenes. */
  function margenDelBoton(raiz: ReactTestRenderer): number {
    const envoltorio = raiz.root.findAll(
      n => n.type === 'View' && typeof (StyleSheet.flatten(n.props.style) as { marginHorizontal?: number } | undefined)?.marginHorizontal === 'number'
        && n.findAll(h => h.type === Text && h.props.children === 'Siguiente fase').length > 0,
    );
    return (StyleSheet.flatten(envoltorio[envoltorio.length - 1].props.style) as { marginHorizontal: number }).marginHorizontal;
  }

  it.each([
    [412, 24],
    [360, 20],
  ])('en un teléfono de %i con margen %i, el botón termina antes que el orbe y queda centrado', (ancho, margen) => {
    const derecha = margenDelBoton(dibujar(ancho, margen));
    expect(ancho - MARGEN_DERECHO - DIAMETRO - (ancho - margen - derecha)).toBeGreaterThanOrEqual(SEPARACION);
  });

  it('con márgenes anchos (tableta) no hace falta entrar nada', () => {
    expect(margenDelBoton(dibujar(900, 120))).toBe(0);
  });

  it('la frase de abajo de El Método también corta antes de esa franja', () => {
    const yo = readFileSync(join(__dirname, '..', '..', '..', '..', 'screens', 'YoScreen.tsx'), 'utf8');
    expect(yo).toMatch(/paddingRight: entradaParaElLanzador\(horizontalPadding\) \}\]\}>\{`\$\{metodoFases\.length\} fases en \$\{duracionDelPrograma\} días/);
  });
});
