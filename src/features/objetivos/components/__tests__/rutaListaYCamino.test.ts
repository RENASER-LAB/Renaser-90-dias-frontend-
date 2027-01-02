import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

/** La semana de Plan en lista y en camino, con la piel del mockup (spec 058, 2026-12-22). */

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }) };
});
jest.mock('@react-navigation/native', () => ({ NavigationContext: jest.requireActual<typeof import('react')>('react').createContext(undefined), useIsFocused: () => true, useFocusEffect: () => undefined }));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useVistaDeLaSemana } from '../../preferencias/vistaDeLaSemana';
import type { RocaDiariaApi } from '../../types/objetivos.types';
import { motivoDelCandado, MOTIVO_COFRE_SIN_SEMANA, MOTIVO_SIN_SEMANA } from '../../utils/rutaDelPlan';
import { ContenidoDeLaRuta } from '../ContenidoDeLaRuta';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const HOY = '2026-12-23';
const accion = (id: string, extra: Partial<RocaDiariaApi> = {}): RocaDiariaApi => ({
  id, fecha: HOY, posicion: 1, titulo: `Acción ${id}`, descripcion: null, color: 'VERDE', puntajeImpacto: 5, esDelegable: false, eje: 'CUERPO',
  rocaSemanalId: 's1', horaInicio: '07:00:00', horaFin: null, completada: false, completadaEn: null, puntosOtorgados: 0, bloqueada: false, acciones: [], ...extra,
});

const alTocarNivel = jest.fn<(nivel: { clave: string; alTocar: string | null; motivo?: string }) => void>();
const alCambiarDeVista = jest.fn();
const base = {
  eje: 'CUERPO' as const,
  acciones: [accion('1', { completada: true }), accion('2'), accion('3', { bloqueada: true, posicion: 2 })],
  hoyIso: HOY, estadoDeLaSemana: 'planificada' as const, tituloDeLaSemana: 'Moverme tres días', revisada: null, puedeAgendar: true, sinLectura: false,
  error: null, plazo: '90 días', avance: { cumplidas: 1, total: 3 }, numeroSemana: 3, rangoDeLaSemana: '21 al 27 dic', loQueViene: [], alTocarNivel,
  alAbrirOchentaVeinte: jest.fn(), alTocarProximo: jest.fn(), alTocarLaFranja: jest.fn(), alCambiarDeVista,
};

let raiz: ReactTestRenderer | null = null;
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  alTocarNivel.mockReset();
  alCambiarDeVista.mockReset();
});
function montar(extra: Record<string, unknown> = {}) {
  act(() => {
    raiz = TestRenderer.create(React.createElement(ContenidoDeLaRuta, { ...base, ...extra } as never));
  });
  // El camino dibuja sus piedras recién cuando mide su ancho.
  act(() => {
    for (const x of raiz!.root.findAll(n => typeof n.type === 'string' && typeof n.props.onLayout === 'function')) {
      x.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 354, height: 600 } } });
    }
  });
}
const textos = () =>
  raiz!.root
    .findAll(x => (x.type as unknown) === 'Text')
    .map(x => React.Children.toArray(x.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''))
    .join(' | ');
/** El primer nodo tocable con ese nombre (empieza así). */
const boton = (nombre: string) =>
  raiz!.root.findAll(x => typeof x.props.onPress === 'function' && String(x.props.accessibilityLabel ?? '').startsWith(nombre))[0];
const tocar = (nombre: string) => act(() => boton(nombre).props.onPress());

describe('la semana en lista o en camino', () => {
  // spec 058 FR-018
  it('las dos vistas salen de los mismos niveles: mismos rótulos, mismo orden y mismos destinos', () => {
    const recorrido = (vista: 'lista' | 'camino') => {
      montar({ vista });
      const nombres = ['Acción 1', 'Acción 2', 'Acción 3', 'Agendar', 'Cierra tu semana'];
      const t = textos();
      const posiciones = nombres.map(n => t.indexOf(n));
      expect(posiciones.every((p, i) => p >= 0 && (i === 0 || p > posiciones[i - 1]))).toBe(true);
      for (const nombre of ['Acción 2', 'Agendar', 'Cierra tu semana']) tocar(nombre);
      const destinos = alTocarNivel.mock.calls.map(c => [c[0].clave, c[0].alTocar]);
      alTocarNivel.mockReset();
      act(() => raiz!.unmount());
      raiz = null;
      return destinos;
    };
    const enLista = recorrido('lista');
    expect(enLista).toEqual([['2', 'accion'], ['mas', 'mas'], ['cofre', 'cofre']]);
    expect(recorrido('camino')).toEqual(enLista);
  });

  // spec 058 FR-018
  it('arranca en lista y el botón pide la otra vista', () => {
    montar();
    expect(boton('Ver tu semana como camino')).toBeDefined();
    tocar('Ver tu semana como camino');
    expect(alCambiarDeVista).toHaveBeenCalledTimes(1);
    expect(textos()).toContain('Semana 3 · 21 al 27 dic');
    expect(textos()).toContain('1/3');
    expect(textos()).toContain('Hecho · Hoy · 07:00');
  });

  // spec 058 FR-018
  it('abre en el camino y la elección se recuerda por cuenta', async () => {
    await AsyncStorage.clear();
    const vistas: Record<string, string> = {};
    let alternar: () => void = () => undefined;
    const Sonda = ({ cuenta }: { cuenta: string }) => {
      const [vista, cambiar] = useVistaDeLaSemana(cuenta);
      vistas[cuenta] = vista;
      alternar = cambiar;
      return null;
    };
    await act(async () => {
      raiz = TestRenderer.create(React.createElement(Sonda, { cuenta: 'ana', key: 'ana' }));
    });
    expect(vistas.ana).toBe('camino');
    await act(async () => alternar());
    expect(await AsyncStorage.getItem('renaser.plan.vistaDeLaSemana.ana')).toBe('lista');
    await act(async () => raiz!.update(React.createElement(Sonda, { cuenta: 'beto', key: 'beto' })));
    expect(vistas.beto).toBe('camino');
    await act(async () => raiz!.update(React.createElement(Sonda, { cuenta: 'ana', key: 'ana2' })));
    expect(vistas.ana).toBe('lista');
  });
});

describe('los candados en las dos vistas', () => {
  // spec 058 FR-019
  it.each(['lista', 'camino'] as const)('en %s: la Ley IV se ve y al tocarla dice por qué', vista => {
    montar({ vista });
    expect(boton('Acción 3').props.accessibilityLabel).toContain('con candado');
    expect(textos()).toContain('después de la 1.ª');
    tocar('Acción 3');
    expect(alTocarNivel.mock.calls[0][0].motivo).toBe(motivoDelCandado('CUERPO'));
  });

  // spec 058 FR-019
  it.each(['lista', 'camino'] as const)('en %s: con la semana sin armar, lo que espera lleva candado y motivo', vista => {
    montar({ vista, acciones: [], tituloDeLaSemana: null, estadoDeLaSemana: 'sin_planificar', puedeAgendar: false });
    expect(textos()).toContain('Arma tu semana');
    expect(boton('Tus acciones').props.accessibilityLabel).toContain('con candado');
    tocar('Tus acciones');
    expect(alTocarNivel.mock.calls[0][0].motivo).toBe(MOTIVO_SIN_SEMANA);
    expect(textos()).toContain(MOTIVO_COFRE_SIN_SEMANA);
  });

  // spec 058 FR-019
  it.each(['lista', 'camino'] as const)('en %s: sin las metas, el nivel que las pide', vista => {
    montar({ vista, acciones: [], tituloDeLaSemana: null, estadoDeLaSemana: 'bloqueada', puedeAgendar: false });
    tocar('Escribe tus metas');
    expect(alTocarNivel.mock.calls[0][0].alTocar).toBe('metas');
  });
});
