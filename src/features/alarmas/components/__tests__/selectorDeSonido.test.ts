/**
 * Yo → Alarmas → Tono: una línea por tono (2026-12-24; antes iban en grupos con su explicación); cada uno se elige tocándolo y se escucha con su ▶ sin
 * elegirlo.
 *
 * Contra el código anterior falla: la lista eran cuatro filas sin grupos y sin «Escuchar».
 */
import { describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
jest.mock('../../../../components/Icon', () => ({ Icon: () => null }));

import { SONIDOS, type SonidoDeAlarma } from '../../sonidoDeAlarma';
import { SelectorDeSonido } from '../SelectorDeSonido';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/* Fecha fija: qué se ofrece depende de la temporada (`temporadas.test.ts`). */
const MARZO = new Date(2027, 2, 15, 10, 0);
const DICIEMBRE = new Date(2026, 11, 15, 10, 0);

function dibujar(elegido: SonidoDeAlarma, ocupado = false, ahora = MARZO) {
  const elegir = jest.fn<(s: SonidoDeAlarma) => void>();
  const escuchar = jest.fn<(s: SonidoDeAlarma) => void>();
  let raiz!: ReactTestRenderer;
  act(() => {
    raiz = TestRenderer.create(React.createElement(SelectorDeSonido, { elegido, ocupado, onElegir: elegir, onEscuchar: escuchar, ahora }));
  });
  return { raiz, elegir, escuchar };
}

/** Todo el texto visible, en orden. */
function textos(raiz: ReactTestRenderer): string[] {
  return raiz.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => React.Children.toArray(n.props.children).filter(h => typeof h === 'string').join(''))
    .filter(Boolean);
}

function etiquetasDeEscuchar(raiz: ReactTestRenderer): string[] {
  return raiz.root
    .findAll(n => n.props.accessibilityRole === 'button' && typeof n.props.onPress === 'function')
    .map(b => b.props.accessibilityLabel as string);
}

/** Lo que se toca: el elemento con esa etiqueta de accesibilidad y un `onPress`. */
function tocable(raiz: ReactTestRenderer, etiqueta: string): ReactTestInstance {
  const [nodo] = raiz.root.findAll(n => n.props.accessibilityLabel === etiqueta && typeof n.props.onPress === 'function');
  if (!nodo) throw new Error(`No hay nada que tocar con la etiqueta «${etiqueta}»`);
  return nodo;
}

describe('el selector de sonido', () => {
  it('un tono por línea, sin títulos ni explicaciones: primero los que despiertan y al final los de siempre', () => {
    expect(textos(dibujar('sistema').raiz)).toEqual(['Arranque', 'Nuevo día', 'Imparable', 'El del teléfono', 'Campana Renaser', 'Voz', 'Solo vibrar']);
  });

  it('en temporada, los de Navidad van arriba', () => {
    expect(textos(dibujar('sistema', false, DICIEMBRE).raiz).slice(0, 3)).toEqual(['Cascabeles', 'Noche de paz', 'Arranque']);
  });

  it('quien tenía uno que ya no se ofrece lo ve marcado, y es el único de esos', () => {
    const { raiz } = dibujar('alertar-amanecer');
    expect(textos(raiz)).toContain('Amanecer');
    for (const otro of ['Marimba', 'Campanas', 'Kalimba', 'Cuenco', 'Lluvia']) expect(textos(raiz)).not.toContain(otro);
  });

  it('quien eligió uno de temporada lo sigue viendo elegido fuera de fecha, y solo ese', () => {
    const { raiz, elegir } = dibujar('navidad-noche-de-paz');
    const t = textos(raiz);
    expect(t).toContain('Noche de paz');
    expect(t).not.toContain('Cascabeles');
    const radios = raiz.root.findAll(n => n.props.accessibilityRole === 'radio' && typeof n.props.onPress === 'function');
    expect(radios.filter(r => r.props.accessibilityState.checked).map(r => r.props.accessibilityLabel)).toEqual([
      'Noche de paz. El villancico, con campanas suaves',
    ]);
    expect(elegir).not.toHaveBeenCalled();
  });

  it('tocar una opción la elige; su ▶ la hace sonar sin elegirla', () => {
    const { raiz, elegir, escuchar } = dibujar('sistema');
    act(() => tocable(raiz, 'Arranque. Piano con ritmo de baile').props.onPress());
    expect(elegir).toHaveBeenCalledWith('alertar-arranque');
    act(() => tocable(raiz, 'Escuchar Imparable').props.onPress());
    expect(escuchar).toHaveBeenCalledWith('alertar-imparable');
    expect(elegir).toHaveBeenCalledTimes(1);
  });

  it('cada opción tiene su ▶ («Solo vibrar» se prueba, no se escucha)', () => {
    const { raiz } = dibujar('sistema', false, DICIEMBRE);
    expect(etiquetasDeEscuchar(raiz).sort()).toEqual(
      SONIDOS.filter(s => !s.retirado).map(s => `${s.clave === 'vibrar' ? 'Probar' : 'Escuchar'} ${s.nombre}`).sort(),
    );
  });

  it('marca la elegida, y mientras guarda no deja elegir otra (pero sí escuchar)', () => {
    const { raiz } = dibujar('alertar-imparable', true);
    const radios = raiz.root.findAll(n => n.props.accessibilityRole === 'radio' && typeof n.props.onPress === 'function');
    expect(radios).toHaveLength(SONIDOS.filter(s => !s.temporada && !s.retirado).length);
    expect(radios.filter(r => r.props.accessibilityState.checked).map(r => r.props.accessibilityLabel)).toEqual([
      'Imparable. Sintetizadores con ritmo marcado',
    ]);
    expect(radios.every(r => r.props.disabled === true)).toBe(true);
    expect(tocable(raiz, 'Escuchar Imparable').props.disabled).toBeFalsy();
  });
});
