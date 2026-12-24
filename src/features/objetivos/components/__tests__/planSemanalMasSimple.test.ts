import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

/**
 * «Plan de la semana» más simple (issue #282, decisión del dueño del 28/11): a la vista solo el objetivo de la semana y el botón;
 * «Qué podría impedirlo» (con su plan B) y «¿Qué tan capaz te ves…?» se abren solo si se piden; «Viene calculado…» sale solo si el
 * campo abre lleno; la escala 1–10 va en dos filas parejas de cinco. Lo que viaja al servidor no cambia.
 */

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
type PropsDeHoja = { visible?: boolean; subtitulo?: string; children?: React.ReactNode; pie?: React.ReactNode };
jest.mock('../../../../components/hojaDesdeAbajo/HojaDesdeAbajo', () => {
  const { View, Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return {
    HojaDesdeAbajo: (p: PropsDeHoja) => (p.visible ? R.createElement(View, null, R.createElement(Text, null, p.subtitulo), p.children, p.pie) : null),
  };
});
jest.mock('../../../../components/Alerta', () => ({ Alert: { alert: jest.fn() } }));
jest.mock('../../../../utils/tacto', () => ({ tacto: { seleccion: jest.fn(), logro: jest.fn(), error: jest.fn() } }));

import { PlanSemanalModal } from '../PlanSemanalModal';
import type { EjeObjetivo } from '../../types/objetivos.types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const onGuardar = jest.fn();
let raiz: ReactTestRenderer | null = null;

function montar(sugerido: Partial<Record<EjeObjetivo, string>> = {}, extra: { ejePrincipal?: EjeObjetivo } = {}) {
  const deEje = (eje: EjeObjetivo) => sugerido[eje] ?? '';
  act(() => {
    raiz = TestRenderer.create(
      React.createElement(PlanSemanalModal, {
        visible: true,
        numeroSemana: 1,
        maestras: [{ eje: 'CUERPO', objetivo: 'Bajar a 80 kg' }] as never,
        ejePrincipal: extra.ejePrincipal ?? 'CUERPO',
        objetivoSugeridoDe: deEje,
        guardando: false,
        onGuardar,
        onCerrar: jest.fn(),
      }),
    );
  });
}
const textoDe = (n: ReactTestInstance): string =>
  React.Children.toArray(n.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join('');
const textos = (): string[] => raiz!.root.findAll(x => (x.type as unknown) === 'Text').map(textoDe);
const campos = (): ReactTestInstance[] => raiz!.root.findAll(x => (x.type as unknown) === 'TextInput');
const filaCon = (texto: string | RegExp): ReactTestInstance | undefined =>
  raiz!
    .root.findAll(
      x =>
        typeof x.props.onPress === 'function' &&
        x.findAll(h => (h.type as unknown) === 'Text' && (typeof texto === 'string' ? textoDe(h) === texto : texto.test(textoDe(h)))).length > 0,
    )
    .sort((a, b) => a.findAll(() => true).length - b.findAll(() => true).length)[0];
const tocar = (texto: string | RegExp) => {
  const fila = filaCon(texto);
  if (!fila) throw new Error(`No hay nada tocable con «${String(texto)}». Hay: ${textos().join(' | ')}`);
  act(() => fila.props.onPress());
};
const escribir = (i: number, texto: string) => act(() => campos()[i].props.onChangeText(texto));
const hay = (re: RegExp) => textos().some(t => re.test(t));
const elegirNivel = (n: number) => act(() => raiz!.root.findAll(x => x.props.accessibilityRole === 'radio' && x.props.accessibilityLabel === `${n}`)[0].props.onPress());

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  onGuardar.mockReset();
});

// spec 058 FR-025
describe('Plan de la semana: lo que se ve de entrada', () => {
  it('sin objetivo sugerido NO dice «Viene calculado» y deja una pista corta', () => {
    montar({});
    expect(hay(/Viene calculado/)).toBe(false);
    expect(hay(/Escribe/)).toBe(true);
  });

  it('con objetivo sugerido sí lo dice, y el campo abre lleno', () => {
    montar({ CUERPO: 'Llegar a 83.5 kg' });
    expect(hay(/Viene calculado de tu objetivo del mes/)).toBe(true);
    expect(campos()[0].props.value).toBe('Llegar a 83.5 kg');
  });

  it('a la vista hay un solo campo y dos entradas plegadas; la escala y el obstáculo no se ven', () => {
    montar({});
    expect(campos()).toHaveLength(1);
    expect(filaCon('Qué podría impedirlo')).toBeDefined();
    expect(filaCon('¿Qué tan capaz te ves de cumplirla?')).toBeDefined();
    expect(hay(/Qué haces si pasa/)).toBe(false);
    expect(raiz!.root.findAll(x => x.props.accessibilityRole === 'radio')).toHaveLength(0);
  });

  it('el objetivo de 90 días va en una línea compacta y el rótulo ya no dice «el único obligatorio»', () => {
    montar({});
    expect(hay(/Tu objetivo de .*90 días/)).toBe(true);
    expect(hay(/Bajar a 80 kg/)).toBe(true);
    expect(textos().join(' ')).not.toMatch(/único obligatorio/);
    expect(textos().join(' ')).toMatch(/Cuerpo · con este eje alcanza/);
  });
});

describe('Plan de la semana: lo opcional se abre al pedirlo', () => {
  it('«Qué podría impedirlo» abre el obstáculo y el plan B juntos', () => {
    montar({});
    tocar('Qué podría impedirlo');
    expect(campos()).toHaveLength(3);
    expect(hay(/Qué haces si pasa/)).toBe(true);
  });

  it('la capacidad abre la escala en dos filas de cinco, con toques de 48', () => {
    montar({});
    tocar('¿Qué tan capaz te ves de cumplirla?');
    const niveles = (n: ReactTestInstance) =>
      new Set(n.findAll(x => x.props.accessibilityRole === 'radio' && typeof x.props.onPress === 'function').map(x => x.props.accessibilityLabel));
    expect(niveles(raiz!.root).size).toBe(10);
    const filas = raiz!.root.findAll(x => typeof x.type === 'string' && x.props.testID === 'escala-fila');
    expect(filas).toHaveLength(2);
    for (const f of filas) expect(niveles(f).size).toBe(5);
  });

  it('plegar de nuevo no pierde lo escrito, y la entrada lo muestra', () => {
    montar({});
    tocar('Qué podría impedirlo');
    escribir(1, 'Llueve');
    tocar('Qué podría impedirlo');
    expect(campos()).toHaveLength(1);
    expect(hay(/Llueve/)).toBe(true);
    tocar('Qué podría impedirlo');
    expect(campos()[1].props.value).toBe('Llueve');
  });

  it('lo escrito sobrevive a ir a otro eje y volver', () => {
    montar({});
    escribir(0, 'Caminar 30 min');
    tocar('Qué podría impedirlo');
    escribir(1, 'Llueve');
    tocar(/Agregar otro eje/);
    expect(hay(/opcional/)).toBe(true);
    tocar('Atrás');
    expect(campos()[0].props.value).toBe('Caminar 30 min');
    expect(campos()[1].props.value).toBe('Llueve');
  });
});

describe('Plan de la semana: lo que viaja no cambia', () => {
  it('sin opcionales: solo eje y título; lo demás ausente', () => {
    montar({});
    escribir(0, '  Caminar 30 min  ');
    tocar('Guardar mi semana');
    expect(onGuardar).toHaveBeenCalledTimes(1);
    expect(onGuardar).toHaveBeenCalledWith([
      { eje: 'CUERPO', titulo: 'Caminar 30 min', obstaculo: undefined, contingencia: undefined, autoevaluacionInicio: undefined },
    ]);
  });

  it('con opcionales: obstáculo, plan B y autoevaluación', () => {
    montar({});
    escribir(0, 'Caminar 30 min');
    tocar('Qué podría impedirlo');
    escribir(1, 'Llueve');
    escribir(2, 'Cinta en casa');
    tocar('¿Qué tan capaz te ves de cumplirla?');
    elegirNivel(7);
    tocar('Guardar mi semana');
    expect(onGuardar).toHaveBeenCalledWith([
      { eje: 'CUERPO', titulo: 'Caminar 30 min', obstaculo: 'Llueve', contingencia: 'Cinta en casa', autoevaluacionInicio: 7 },
    ]);
  });

  it('tocar «Guardar» dos veces seguidas guarda una sola vez', () => {
    montar({ CUERPO: 'Llegar a 83.5 kg' });
    const fila = filaCon('Guardar mi semana')!;
    act(() => {
      fila.props.onPress();
      fila.props.onPress();
    });
    expect(onGuardar).toHaveBeenCalledTimes(1);
  });
});
