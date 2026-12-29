/** Las hojas de Plan siguen el modo elegido en Yo (con contraste) y los adornos de Navidad solo salen en sus fechas. */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { dark, light, type Palette } from '../../../../theme/tokens';

let mockPaleta: Palette;
jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'dark', c: mockPaleta, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }) };
});
jest.mock('../../../../hooks/useSystemBackHandler', () => ({ useSystemBackHandler: () => undefined }));
jest.mock('../../../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
// La fila de recordatorios tiene su prueba; arrastra módulos nativos.
jest.mock('../RecordatoriosDeLasAcciones', () => ({ RecordatoriosDeLasAcciones: () => null }));
jest.mock('../../../ochenta-veinte/components/TarjetaDeAureo', () => ({ TarjetaDeAureo: () => null }));
jest.mock('../../../../utils/tacto', () => ({ tacto: { seleccion: jest.fn(), logro: jest.fn(), error: jest.fn() } }));
type PropsDeHoja = { visible?: boolean; children?: React.ReactNode; pie?: React.ReactNode };
jest.mock('../../../../components/hojaDesdeAbajo/HojaDesdeAbajo', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return { HojaDesdeAbajo: (p: PropsDeHoja) => (p.visible ? R.createElement(View, null, p.children, p.pie) : null) };
});

import { escenaDePlan, PIEZAS_DE_NAVIDAD, PIEZAS_DE_PLAN } from '../../arte/dibujosDePlan';
import { NOCHE_DE_NAVIDAD } from '../../arte/paletaDePlan';
import { TINTA_DE_LA_FRANJA } from '../hojas/estiloDeHoja';
import { FranjaDeHoja } from '../hojas/PiezasDeHoja';
import { HojaDelObjetivo } from '../HojaDelObjetivo';
import { HojaPlanificaTusObjetivos } from '../HojaPlanificaTusObjetivos';
import { HojaSemanaQueViene } from '../HojaSemanaQueViene';
import { RevisionSemanalModal } from '../RevisionSemanalModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: ReactTestRenderer | null = null;
function montar(elemento: React.ReactElement): ReactTestRenderer {
  act(() => {
    raiz = TestRenderer.create(elemento);
  });
  return raiz!;
}
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  jest.useRealTimers();
});

const nada = () => undefined;
const ROCA = { id: 's1', titulo: 'Moverme tres días', autoevaluacionInicio: 6, autoevaluacionFin: null, bloqueoPrincipal: null, correccion: null };
const HOJAS: Record<string, () => React.ReactElement> = {
  Planificar: () =>
    React.createElement(HojaPlanificaTusObjetivos, {
      visible: true, alCerrar: nada, tituloDeLaSemanaDe: eje => (eje === 'CUERPO' ? 'Moverme' : null), acciones: [], hoy: new Date(2026, 11, 23, 12),
      ejeAbierto: 'Cuerpo', alEditarLaSemana: nada, alAgendar: nada, alPlanificarElMes: nada, hayPlanSemanal: false,
    }),
  'Mi meta': () =>
    React.createElement(HojaDelObjetivo, {
      visible: true, alCerrar: nada, eje: 'CUERPO', plazo: '90 días', guardando: false, alGuardar: async () => true,
      roca: { id: 'm1', eje: 'CUERPO', objetivo: 'Bajar a 78 kg', meta: 78, avance: 82, unidad: 'kg', lineaBase: 84 } as never,
    }),
  'Cierre de semana': () =>
    React.createElement(RevisionSemanalModal, { visible: true, eje: 'CUERPO', roca: ROCA as never, guardando: false, onGuardar: nada, onCerrar: nada }),
  'Semana que viene': () =>
    React.createElement(HojaSemanaQueViene, { visible: true, alCerrar: nada, numeroSemana: 4, diaPrograma: 17, eje: 'CUERPO', meta: 'Bajar', alVerMiMes: nada, hoy: new Date(2026, 11, 23, 12) }),
};

function luminancia(hex: string): number {
  const canal = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(0) + 0.7152 * canal(1) + 0.0722 * canal(2);
}
const contraste = (a: string, b: string) => {
  const [alto, bajo] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (alto + 0.05) / (bajo + 0.05);
};

// spec 058 FR-021
const PALETAS: [string, Palette][] = [['oscuro', dark], ['noche de Navidad', NOCHE_DE_NAVIDAD], ['claro', light]];
describe.each(PALETAS)('las hojas de Plan en %s', (_nombre, paleta) => {
  it.each(Object.keys(HOJAS))('«%s» escribe con los colores del tema y 4,5 : 1 o más sobre la hoja', nombre => {
    mockPaleta = paleta;
    const r = montar(HOJAS[nombre]());
    /* Van sobre el dorado (botón, elegido) o sobre el dibujo de la franja, no sobre el fondo de la hoja. */
    /* La franja también escribe en blanco: si es el mismo del texto (el oscuro es blanco puro desde el 2026-12-29), ese se mide igual. */
    const aparte: string[] = [paleta.onGold, ...Object.values(TINTA_DE_LA_FRANJA)].filter(tinta => tinta.toUpperCase() !== paleta.text.toUpperCase());
    const colores = r.root
      .findAll(n => (n.type as unknown) === 'Text' || (n.type as unknown) === 'TextInput')
      .map(n => (StyleSheet.flatten(n.props.style) as { color?: string } | undefined)?.color)
      .filter((color): color is string => typeof color === 'string' && !aparte.includes(color));
    expect(colores.length).toBeGreaterThan(3);
    for (const color of colores) expect({ color, llega: contraste(color, paleta.cardBg) >= 4.5 }).toEqual({ color, llega: true });
  });
});

// spec 058 FR-022
describe('los adornos de Navidad en las hojas', () => {
  it.each([
    [new Date(2026, 10, 30, 12), false],
    [new Date(2026, 11, 1, 12), true],
    [new Date(2027, 0, 6, 12), true],
    [new Date(2027, 0, 7, 12), false],
  ])('el %s: franja y dibujo del cierre de Navidad = %s', (fecha, navidad) => {
    jest.useFakeTimers({ now: fecha });
    mockPaleta = light;
    const franja = montar(React.createElement(FranjaDeHoja, { escena: 'meta', rotulo: 'Cuerpo', titulo: 'Día 90' }));
    expect(franja.root.findAll(n => n.props.source !== undefined)[0].props.source).toEqual(escenaDePlan('meta', navidad));
    act(() => franja.unmount());
    const cierre = montar(HOJAS['Cierre de semana']());
    const fuentes = cierre.root.findAll(n => n.props.source !== undefined).map(n => n.props.source);
    expect(fuentes).toContainEqual(navidad ? PIEZAS_DE_NAVIDAD.regalo : PIEZAS_DE_PLAN.trofeo);
  });
});
