import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

/**
 * «Agendar mis acciones» siempre abre en la lista de acciones (#261). Si la persona elegía una acción, tocaba «Hora» y cerraba la hoja con la
 * ✕ (sin «Listo» ni «Cancelar»), la lista de elegidas se reiniciaba pero `eligiendoHoraDe` sobrevivía: al volver a abrir la hoja salía
 * «Elegir hora · <acción descartada>» con la rueda de la vez anterior. Contra el código anterior falla: la hoja reabre en «Elegir hora».
 */

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
type PropsDeHoja = { visible?: boolean; titulo?: string; children?: React.ReactNode; pie?: React.ReactNode };
// La hoja de verdad pinta el título: acá también, para poder ver si abre en «Elegir hora» o en «Agendar mis acciones».
jest.mock('../../../../components/hojaDesdeAbajo/HojaDesdeAbajo', () => {
  const { View, Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return {
    HojaDesdeAbajo: (p: PropsDeHoja) =>
      p.visible ? R.createElement(View, null, R.createElement(Text, null, p.titulo), p.children, p.pie) : null,
  };
});
// La rueda guarda su `onCambiar` para poder «moverla» desde la prueba (la persona la mueve a 09:00 en el caso del issue).
const mockRueda: { onCambiar: ((hora: number, minuto: number) => void) | null } = { onCambiar: null };
jest.mock('../../../habits/components/RuedaHoraPicker', () => ({
  RuedaHoraPicker: (p: { onCambiar: (hora: number, minuto: number) => void }) => {
    mockRueda.onCambiar = p.onCambiar;
    return null;
  },
}));
jest.mock('../../../habits/components/FilaDeDiasDelPlan', () => ({ FilaDeDiasDelPlan: () => null }));
jest.mock('../../../../utils/tacto', () => ({ tacto: { seleccion: jest.fn(), logro: jest.fn(), error: jest.fn() } }));
jest.mock('../../../habits/utils/semanaDelPlan', () => ({
  ...jest.requireActual<typeof import('../../../habits/utils/semanaDelPlan')>('../../../habits/utils/semanaDelPlan'),
  fechasIsoDeLaSemana: () => ({ LUN: '2026-11-09', MAR: '2026-11-10', 'MIÉ': '2026-11-11', JUE: '2026-11-12', VIE: '2026-11-13', 'SÁB': '2026-11-14', DOM: '2026-11-15' }),
}));

import { AgendarAccionesModal } from '../AgendarAccionesModal';
import type { EjeObjetivo } from '../../types/objetivos.types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const semanalCon = (...ejes: EjeObjetivo[]) => ({ deEje: (eje: EjeObjetivo) => (ejes.includes(eje) ? { id: `s-${eje}`, titulo: `Objetivo de ${eje}` } : null) });
const TEXTO_SUGERIDO = 'Trotar veinte minutos';

let raiz: ReactTestRenderer | null = null;
const hoja = (visible: boolean) =>
  React.createElement(AgendarAccionesModal, {
    visible,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    semanal: semanalCon('CUERPO', 'TRABAJO') as any,
    fecha: '2026-11-11',
    sugerida: { eje: 'CUERPO', texto: TEXTO_SUGERIDO },
    guardando: false,
    onGuardar: jest.fn(),
    onCerrar: jest.fn(),
  });
const abrirLaHoja = () => act(() => raiz!.update(hoja(true)));
const cerrarConLaX = () => act(() => raiz!.update(hoja(false)));
const textos = (): string[] =>
  raiz!.root
    .findAll(x => (x.type as unknown) === 'Text')
    .map(x => React.Children.toArray(x.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''));
const filaCon = (texto: string): ReactTestInstance | undefined =>
  raiz!.root
    .findAll(x => typeof x.props.onPress === 'function' && x.findAll(h => (h.type as unknown) === 'Text' && h.props.children === texto).length > 0)
    .sort((a, b) => a.findAll(() => true).length - b.findAll(() => true).length)[0];
const chipHora = () => raiz!.root.findAll(x => typeof x.props.onPress === 'function' && x.props.accessibilityLabel === 'Hora')[0];

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  mockRueda.onCambiar = null;
});

describe('«Agendar mis acciones» al volver a abrirla (#261)', () => {
  it('abre en la lista, sin la rueda de la vez anterior, si se cerró con la ✕ estando en «Elegir hora»', () => {
    act(() => {
      raiz = TestRenderer.create(hoja(true));
    });
    // La persona elige la acción, toca «Hora» y mueve la rueda a las 09:00.
    act(() => filaCon(TEXTO_SUGERIDO)!.props.onPress());
    act(() => chipHora()!.props.onPress());
    act(() => mockRueda.onCambiar!(9, 0));
    expect(textos()).toContain('Elegir hora');
    expect(textos()).toContain('09:00');

    // Cierra con la ✕ (ni «Listo» ni «Cancelar») y vuelve a tocar «Agendar mis acciones».
    cerrarConLaX();
    abrirLaHoja();

    expect(textos()).toContain('Agendar mis acciones');
    expect(textos()).not.toContain('Elegir hora');
    expect(textos()).not.toContain('Dejarla sin hora');
    expect(textos()).not.toContain('09:00');
    // Y la acción descartada tampoco quedó elegida.
    expect(textos().some(t => t.startsWith('Agendar ('))).toBe(false);
  });

  it('al elegir la hora de otra acción después de reabrir, la rueda arranca limpia (no en la hora que se había movido)', () => {
    act(() => {
      raiz = TestRenderer.create(hoja(true));
    });
    act(() => filaCon(TEXTO_SUGERIDO)!.props.onPress());
    act(() => chipHora()!.props.onPress());
    act(() => mockRueda.onCambiar!(9, 0));
    cerrarConLaX();
    abrirLaHoja();

    act(() => filaCon(TEXTO_SUGERIDO)!.props.onPress());
    act(() => chipHora()!.props.onPress());
    expect(textos()).toContain('Elegir hora');
    expect(textos()).toContain('06:00');
    expect(textos()).not.toContain('09:00');
  });

  it('con «Cancelar» o «Listo» el comportamiento de siempre sigue: vuelve a la lista de la misma hoja abierta', () => {
    act(() => {
      raiz = TestRenderer.create(hoja(true));
    });
    act(() => filaCon(TEXTO_SUGERIDO)!.props.onPress());
    act(() => chipHora()!.props.onPress());
    act(() => filaCon('Cancelar')!.props.onPress());
    expect(textos()).toContain('Agendar mis acciones');
    expect(textos()).toContain('Agendar (1)');
  });
});
