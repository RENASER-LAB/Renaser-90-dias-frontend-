import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { Image, StyleSheet } from 'react-native';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

/**
 * «Cierra tu día» y «Tu 80/20» con el diseño del 2026-12-22 (spec 058): siguen el modo de Yo con contraste suficiente, los adornos salen
 * solo en Navidad y las fichas de quien acompaña no heredan nada de esto.
 */

let mockModo: 'light' | 'dark' = 'light';
let mockNavidad = true;
jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => {
      const arte = jest.requireActual<typeof import('../../arte/paletaDePlan')>('../../arte/paletaDePlan');
      const c = mockModo === 'light' ? tokens.light : mockNavidad ? arte.NOCHE_DE_NAVIDAD : tokens.dark;
      return { mode: mockModo, c, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined };
    },
  };
});
jest.mock('../../arte/paletaDePlan', () => ({
  ...(jest.requireActual('../../arte/paletaDePlan') as object),
  esNavidadEnPlan: () => mockNavidad,
}));
/* Jest convierte todo dibujo en `1`: para saber cuál se pide, la escena y Áureo de Navidad llevan aquí un nombre. */
jest.mock('../../arte/dibujosDePlan', () => {
  const real = jest.requireActual<typeof import('../../arte/dibujosDePlan')>('../../arte/dibujosDePlan');
  return {
    ...real,
    PIEZAS_DE_NAVIDAD: { ...real.PIEZAS_DE_NAVIDAD, aureo: { uri: 'aureo-con-gorro' } },
    escenaDePlan: (escena: string, navidad: boolean) => ({ uri: `${escena}-${navidad ? 'navidad' : 'sin-adornos'}` }),
  };
});
jest.mock('../../../../components/hojaDesdeAbajo/HojaDesdeAbajo', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return {
    HojaDesdeAbajo: (p: { visible?: boolean; children?: React.ReactNode; pie?: React.ReactNode }) =>
      p.visible ? R.createElement(View, null, p.children, p.pie) : null,
  };
});
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('../../../../utils/tacto', () => ({ tacto: { seleccion: () => undefined, error: () => undefined, logro: () => undefined } }));
jest.mock('../../../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
jest.mock('@react-navigation/native', () => ({ NavigationContext: jest.requireActual<typeof import('react')>('react').createContext(undefined), useNavigation: () => ({ navigate: jest.fn() }), useFocusEffect: () => undefined }));
jest.mock('../../../ochenta-veinte/api/ochentaVeinteApi', () => ({ obtenerOchentaVeinteDeLaPersona: () => new Promise(() => undefined) }));
jest.mock('../../../cierre/api/cierreApi', () => ({
  obtenerCierreDelDia: async () => ({
    fecha: '2026-12-23',
    estado: 'ABIERTO',
    puedeCerrar: true,
    cerradoEn: null,
    nota: null,
    semana: { cumplidas: 4, planificadas: 6 },
    acciones: [
      { id: 'a-1', titulo: 'Desayunar fruta', horaInicio: '07:00', cumplida: true, cumplidaEn: null, cierre: null },
      { id: 'a-2', titulo: 'Preparar la cena', horaInicio: '18:30', cumplida: false, cumplidaEn: null, cierre: null },
    ],
  }),
  guardarCierreDelDia: jest.fn(),
}));

import { HojaDelCierre } from '../../../cierre/components/HojaDelCierre';
import type { RocaDiariaApi } from '../../types/objetivos.types';
import { HojaOchentaVeinte } from '../TarjetasDelPlan';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: ReactTestRenderer;
const vaciar = () => new Promise<void>(res => setImmediate(res));
const montar = (elemento: React.ReactElement) => act(async () => { raiz = TestRenderer.create(elemento); await vaciar(); });
afterEach(() => act(() => raiz?.unmount()));
beforeEach(() => {
  mockModo = 'light';
  mockNavidad = true;
});

const cierre = () =>
  React.createElement(HojaDelCierre, {
    visible: true, fecha: '2026-12-23', hoyIso: '2026-12-23', diaPrograma: 16, habitosHechos: 4, habitosTotal: 12,
    puedeVerManana: true, onCerrar: jest.fn(), alSalirPorDiaCerrado: jest.fn(), onVerManana: jest.fn(),
  });
const accion = (id: string, completada: boolean): RocaDiariaApi => ({
  id, fecha: '2026-12-23', posicion: 1, titulo: 'Caminar', descripcion: null, color: 'VERDE', puntajeImpacto: 5, esDelegable: false,
  eje: 'CUERPO', rocaSemanalId: 's1', horaInicio: '09:00:00', horaFin: null, completada, completadaEn: null, puntosOtorgados: 0,
  bloqueada: false, acciones: [],
});
const ochentaVeinte = () =>
  React.createElement(HojaOchentaVeinte, { visible: true, alCerrar: jest.fn(), eje: 'CUERPO', deHoy: [accion('a', true), accion('b', false)], hoyIso: '2026-12-23' });

const luminancia = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** El fondo sólido (o el degradado del botón) más cercano por encima del texto; sin ninguno, el de la hoja (`cardBg`). */
function fondoDe(nodo: ReactTestInstance, hoja: string): string {
  for (let n: ReactTestInstance | null = nodo; n; n = n.parent) {
    const estilo = StyleSheet.flatten(n.props.style as never) as { backgroundColor?: string } | undefined;
    const degradado = (n.props.colors as unknown[] | undefined)?.[0];
    for (const fondo of [estilo?.backgroundColor, degradado]) {
      if (typeof fondo === 'string' && /^#[0-9a-f]{6}$/i.test(fondo)) return fondo;
    }
  }
  return hoja;
}
function textosConPocoContraste(hoja: string): string[] {
  return raiz.root
    .findAll(n => (n.type as unknown) === 'Text')
    .flatMap(n => {
      const color = (StyleSheet.flatten(n.props.style) as { color?: string }).color;
      if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return [];
      const fondo = fondoDe(n, hoja);
      return contraste(color, fondo) >= 4.5 ? [] : [`${String(n.props.children)}: ${color} sobre ${fondo}`];
    });
}

describe.each([
  ['«Cierra tu día»', cierre],
  ['«Tu 80/20»', ochentaVeinte],
])('%s sigue el modo de Yo', (_nombre, hoja) => {
  // spec 058 FR-021 — las hojas siguen el modo elegido en Yo y sus textos se leen (4,5 : 1 o más), de día y de noche.
  it.each<[string, 'light' | 'dark', boolean]>([
    ['claro', 'light', true],
    ['oscuro de Navidad', 'dark', true],
    ['oscuro del resto del año', 'dark', false],
  ])('en %s todos los textos tienen contraste suficiente', async (_caso, modo, navidad) => {
    mockModo = modo;
    mockNavidad = navidad;
    const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
    const arte = jest.requireActual<typeof import('../../arte/paletaDePlan')>('../../arte/paletaDePlan');
    const paleta = modo === 'light' ? tokens.light : navidad ? arte.NOCHE_DE_NAVIDAD : tokens.dark;
    await montar(hoja());
    expect(raiz.root.findAll(n => (n.type as unknown) === 'Text').length).toBeGreaterThan(5);
    expect(textosConPocoContraste(paleta.cardBg)).toEqual([]);
  });
});

describe('los adornos de Navidad', () => {
  const dibujos = () => raiz.root.findAll(n => (n.type as unknown) === Image).map(n => (n.props.source as { uri?: string }).uri);

  // spec 058 FR-022 — la escena del cierre y Áureo llevan adornos solo en Navidad.
  it.each([true, false])('navidad=%s: la escena del cierre es la que corresponde, y en «Tu 80/20» está Áureo', async navidad => {
    mockNavidad = navidad;
    await montar(cierre());
    expect(dibujos()).toContain(navidad ? 'cierre-navidad' : 'cierre-sin-adornos');
    expect(dibujos()).not.toContain(navidad ? 'cierre-sin-adornos' : 'cierre-navidad');
    act(() => raiz.unmount());
    await montar(ochentaVeinte());
    // Su gorro lo decide el propio `Aureo` (`aureo.test.ts`).
    expect(raiz.root.findAll(n => n.props.testID === 'aureo').length).toBeGreaterThan(0);
  });
});
