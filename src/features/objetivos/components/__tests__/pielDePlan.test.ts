import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { Modal } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import fs from 'node:fs';
import path from 'node:path';

/** La piel de Plan (spec 058, 2026-12-22): la franja de la fase, «Mi recorrido», el modo, la Navidad y lo que no cambia fuera de Plan. */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockAnimales = jest.fn<() => Promise<unknown[]>>();
jest.mock('../../../yo/api/animalesDeFaseApi', () => ({ leerAnimalesDeFase: () => mockAnimales() }));
jest.mock('@react-navigation/native', () => ({ NavigationContext: jest.requireActual<typeof import('react')>('react').createContext(undefined), useIsFocused: () => true, useFocusEffect: () => undefined }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }), SafeAreaView: 'SafeAreaView' }));

import { TabBar } from '../../../../components/TabBar';
import { ConPaleta, ThemeProvider, useTheme } from '../../../../theme/ThemeContext';
import { dark, light, type Palette } from '../../../../theme/tokens';
import { CierresAnterioresDeLaSemana } from '../../../cierre/components/CierresAnterioresDeLaSemana';
import { diasDeLaTarjeta } from '../../../cierre/utils/semanaDelCierre';
import { coloresPropiosDePlan, NOCHE_DE_NAVIDAD } from '../../arte/paletaDePlan';
import { fondoDelCamino } from '../../arte/fondoDelCamino';
import { CabeceraDePlan } from '../plan/CabeceraDePlan';
import { olvidarAnimalesDeFase } from '../../../yo/hooks/useAnimalesDeFase';
import { dibujoDeLaFase, fondoDeLaFase } from '../../arte/dibujosDePlan';
import { medidasDeLaTarjetaDeRecorrido } from '../../utils/medidasDeLaTarjetaDeRecorrido';
import { VistaDeHoy } from '../../../ochenta-veinte/components/VistasDelOchentaVeinte';
import { LoQueViene } from '../RutaDelPlan';
import { FranjaDeLaFase } from '../plan/FranjaDeLaFase';
import { MiRecorrido } from '../plan/MiRecorrido';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NAVIDAD = new Date('2026-12-23T12:00:00-05:00');
const JULIO = new Date('2026-07-23T12:00:00-05:00');

let raiz: ReactTestRenderer | null = null;
beforeEach(() => {
  jest.useFakeTimers({ now: NAVIDAD });
  olvidarAnimalesDeFase();
  mockAnimales.mockReset();
  mockAnimales.mockResolvedValue([]);
});
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  jest.useRealTimers();
});

const montar = (hijo: React.ReactElement, modo: 'light' | 'dark' = 'light') =>
  act(() => {
    raiz = TestRenderer.create(React.createElement(ThemeProvider, { initial: modo, children: hijo }));
  });
const textos = () =>
  raiz!.root
    .findAll(x => (x.type as unknown) === 'Text')
    .map(x => React.Children.toArray(x.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''))
    .join(' | ');
const rotulos = () => raiz!.root.findAll(x => typeof x.type === 'string' && x.props.accessibilityLabel).map(x => String(x.props.accessibilityLabel));
const imagenes = () => raiz!.root.findAll(x => (x.type as unknown) === 'Image').length;
const PLAN = fs.readFileSync(path.resolve(__dirname, '../../../../screens/PlanScreen.tsx'), 'utf8');

describe('la franja de la fase y «Mi recorrido»', () => {
  // spec 058 FR-020
  it('la franja dice la fase, el día y el plazo de SU formación, y se abre', () => {
    const alTocar = jest.fn();
    montar(React.createElement(FranjaDeLaFase, { numero: 2, nombre: 'El Ciclo Alquímico', dia: 40, duracionDias: 365, alTocar }));
    expect(textos()).toContain('Fase 2 · Día 40 de 365');
    expect(textos()).toContain('El Ciclo Alquímico');
    act(() => raiz!.root.findAll(x => typeof x.props.onPress === 'function')[0].props.onPress());
    expect(alTocar).toHaveBeenCalled();
  });

  // spec 058 FR-020
  it('sin fase conocida o antes del día 1 Plan no dibuja la franja; mientras /home viaja, solo su hueco', () => {
    expect(PLAN).toMatch(/\{faseActual && diaPrograma > 0 \? \(\s*<FranjaDeLaFase/);
    expect(PLAN).toMatch(/\) : !resumen && cargandoElResumen \? \(\s*<HuecoDeLaFranja \/>\s*\) : null\}/);
  });

  // spec 058 FR-020
  it('cada fase dice completada, en curso o desde qué día, con los rangos de su plazo', () => {
    montar(React.createElement(MiRecorrido, { fase: 'PHASE_2_DEVELOPMENT', dia: 40, duracionDias: 365, numeroSemana: 6, alVolver: jest.fn() }));
    const t = textos();
    expect(t).toContain('Completada');
    expect(t).toContain('Estás aquí');
    // «de 365» va en su propio `Text`, dentro del día.
    expect(t).toMatch(/Día 40 +\| de 365/);
    expect(t).not.toContain('Días 8–34');
    expect(t.match(/Desde el día \d+/g)).toHaveLength(2);
  });
});

describe('el animal lo manda Administración', () => {
  const OPCIONES = { navidad: true, oscuro: false };
  const configurado = { fase: 2, nombre: 'Delfín', imagenUrl: 'https://imagenes.test/delfin.png', imagenRuta: 'fases/2/delfin', personalizada: true };
  const fuentesDibujadas = () => raiz!.root.findAll(x => x.props.source !== undefined).map(x => x.props.source as unknown);
  const animalRemoto = () => raiz!.root.findAll(x => (x.props.source as { uri?: string } | undefined)?.uri === configurado.imagenUrl);
  const franja = () => React.createElement(FranjaDeLaFase, { numero: 2 as const, nombre: 'El Ciclo Alquímico', dia: 16, duracionDias: 90, alTocar: jest.fn() });
  const recorrido = () => React.createElement(MiRecorrido, { fase: 'PHASE_2_DEVELOPMENT', dia: 16, duracionDias: 90, numeroSemana: 3, alVolver: jest.fn() });

  // spec 058 FR-020
  const casos: [string, () => React.ReactElement, 'franja-fase' | 'recorrido'][] = [
    ['franja', franja, 'franja-fase'],
    ['Mi recorrido', recorrido, 'recorrido'],
  ];
  it.each(casos)('en %s: con imagen configurada sale esa sobre el fondo; si no carga, el dibujo del mockup', async (_donde, dibujar, tipo) => {
    mockAnimales.mockResolvedValue([configurado]);
    montar(dibujar());
    await act(async () => undefined);
    expect(animalRemoto().length).toBeGreaterThan(0);
    expect(fuentesDibujadas()).toContain(fondoDeLaFase(tipo, 2, OPCIONES));
    expect(fuentesDibujadas()).not.toContain(dibujoDeLaFase(tipo, 2, OPCIONES));
    act(() => animalRemoto().find(x => typeof x.props.onError === 'function')!.props.onError({ error: 'sin red' }));
    expect(animalRemoto()).toHaveLength(0);
    expect(fuentesDibujadas()).toContain(dibujoDeLaFase(tipo, 2, OPCIONES));
  });

  // spec 058 FR-020
  it('sin nada configurado sale el dibujo del mockup, y lo ya leído no se vuelve a pedir', async () => {
    montar(franja());
    await act(async () => undefined);
    expect(fuentesDibujadas()).toContain(dibujoDeLaFase('franja-fase', 2, OPCIONES));
    act(() => raiz!.unmount());
    montar(recorrido());
    await act(async () => undefined);
    expect(mockAnimales).toHaveBeenCalledTimes(1);
  });

  // spec 058 FR-020
  it('a 320 dp con letra 1,2 el nombre largo no llega al animal ni se sale de la tarjeta', () => {
    for (const [ancho, letra] of [[292, 1.2], [292, 2], [354, 1.2], [354, 1]] as const) {
      const m = medidasDeLaTarjetaDeRecorrido(ancho, letra, 'Sistema de Alto Rendimiento');
      // El animal empieza en el 64 % de la tarjeta; el texto, a 16 del borde (margen 14 + borde 2).
      expect(16 + m.anchoDelTexto).toBeLessThanOrEqual(ancho * 0.64);
      expect(m.altoNecesario).toBeLessThanOrEqual(m.altoDeLaTarjeta);
    }
    expect(medidasDeLaTarjetaDeRecorrido(354, 1, 'El Espejo').tamanoDelNombre).toBe(20);
  });
});

describe('el modo lo manda Yo', () => {
  // spec 058 FR-021
  it('ni la cabecera ni la pantalla de Plan cambian el modo', () => {
    const cabecera = fs.readFileSync(path.resolve(__dirname, '../plan/CabeceraDePlan.tsx'), 'utf8');
    for (const codigo of [PLAN, cabecera]) expect(codigo).not.toMatch(/\btoggle\b|setMode/);
    expect(PLAN).toContain('<ConPaleta paleta={paleta}>');
  });

  // spec 058 FR-021
  it('la paleta de la noche llega también a lo que se abre en una hoja', () => {
    let visto: Palette | null = null;
    const Sonda = () => {
      visto = useTheme().c;
      return null;
    };
    montar(
      React.createElement(ConPaleta, { paleta: NOCHE_DE_NAVIDAD, children: React.createElement(Modal, { visible: true }, React.createElement(Sonda)) }),
      'dark',
    );
    expect(visto).toBe(NOCHE_DE_NAVIDAD);
  });

  // spec 058 FR-021
  it('el texto se lee a 4,5 : 1 o más en claro, en oscuro y en la noche de Navidad', () => {
    const luz = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contraste = (a: string, b: string) => (Math.max(luz(a), luz(b)) + 0.05) / (Math.min(luz(a), luz(b)) + 0.05);
    const casos = [
      { c: light, propios: coloresPropiosDePlan('light', true) },
      { c: dark, propios: coloresPropiosDePlan('dark', false) },
      { c: NOCHE_DE_NAVIDAD, propios: coloresPropiosDePlan('dark', true) },
    ];
    for (const { c, propios } of casos) {
      for (const tinta of [c.textStrong, c.textSoft, c.goldInk, propios.cumplido, propios.cuenta]) {
        expect({ tinta, fondo: c.bg, alcanza: contraste(tinta, c.bg) >= 4.5 }).toEqual({ tinta, fondo: c.bg, alcanza: true });
      }
      expect(contraste(propios.botonTinta, propios.botonFondo.startsWith('#') ? propios.botonFondo : c.bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('la Navidad de Plan', () => {
  // spec 058 FR-022
  it('el acebo y los pinos salen en diciembre; el resto del año, el mismo diseño sin adornos', () => {
    montar(React.createElement(CabeceraDePlan, { rotuloRight: 'Planificar', etiquetaRight: 'Planificar', onPressRight: jest.fn() }));
    expect(imagenes()).toBe(1);
    const deNavidad = fondoDelCamino(false, true).paisaje;
    act(() => raiz!.unmount());
    jest.setSystemTime(JULIO);
    montar(React.createElement(CabeceraDePlan, { rotuloRight: 'Planificar', etiquetaRight: 'Planificar', onPressRight: jest.fn() }));
    expect(imagenes()).toBe(0);
    expect(textos()).toContain('Planificar');
    expect(fondoDelCamino(false, false).paisaje).not.toBe(deNavidad);
    expect(fondoDelCamino(true, false)).toEqual({ paisaje: null, cielo: null });
  });
});

describe('«Tus cierres de la semana» con la piel nueva', () => {
  // spec 058 FR-023
  it('los días pasados se consultan; hoy y los que vienen no se tocan', () => {
    const onElegir = jest.fn<(iso: string) => void>();
    const dias = diasDeLaTarjeta('2026-12-23', 16);
    montar(React.createElement(CierresAnterioresDeLaSemana, { dias, elegido: null, lectura: undefined, onElegir, onReintentar: jest.fn(), comoRuta: true }));
    const celdas = raiz!.root.findAll(x => x.props.accessibilityRole === 'radio' && typeof x.props.onPress === 'function');
    const porNombre = new Map(celdas.map(x => [String(x.props.accessibilityLabel), x.props.disabled as boolean]));
    expect(porNombre.get('Lunes 21')).toBe(false);
    expect(porNombre.get('Martes 22')).toBe(false);
    expect(porNombre.get('Miércoles 23, hoy, no se puede ver')).toBe(true);
    expect(porNombre.get('Jueves 24, no se puede ver')).toBe(true);
    expect(textos()).toContain('Lun');
    expect(textos()).toContain('Un día que terminó no se puede cerrar.');
  });
});

describe('fuera de Plan nada cambia', () => {
  const barra = (indice: number) => {
    const routes = ['Hoy', 'Plan', 'Training', 'Comunidad', 'Yo'].map(name => ({ key: name, name }));
    const descriptors = Object.fromEntries(routes.map(r => [r.key, { options: {} }]));
    montar(React.createElement(TabBar, { state: { index: indice, routes }, descriptors, navigation: { navigate: jest.fn() } } as never), 'dark');
    return JSON.stringify(raiz!.toJSON());
  };

  // spec 058 FR-027
  it('la barra de abajo usa la noche de Plan solo mientras Plan está abierto', () => {
    expect(barra(1)).toContain(NOCHE_DE_NAVIDAD.bg);
    for (const otra of [0, 2, 3, 4]) {
      act(() => raiz!.unmount());
      expect(barra(otra)).not.toContain(NOCHE_DE_NAVIDAD.bg);
    }
    expect(rotulos()).toContain('Yo');
  });

  // spec 058 FR-027
  it('los cierres de siempre (Plan sin la ruta) siguen con su letra de un día', () => {
    montar(React.createElement(CierresAnterioresDeLaSemana, { dias: diasDeLaTarjeta('2026-12-23', 16), elegido: null, lectura: undefined, onElegir: jest.fn(), onReintentar: jest.fn() }));
    expect(textos()).not.toContain('Lun');
  });
});

describe('lo que se abre desde la ruta', () => {
  const dia = [{ id: 'a1', fecha: '2026-12-23', posicion: 1, titulo: 'Preparar la cena', color: 'VERDE', eje: 'CUERPO', puntajeImpacto: 5, horaInicio: '18:30:00', completada: false, bloqueada: false }];

  // spec 058 FR-003
  it('en «Lo que viene» la semana y los meses abren su hoja; el día final, solo si hay meta que abrir', () => {
    const items = [
      { clave: 'semana-4', tipo: 'semana' as const, titulo: 'Semana 4', detalle: 'se arma el domingo', alTocar: null },
      { clave: 'mes-2', tipo: 'mes' as const, titulo: 'Mes 2', detalle: 'semanas 5 a 8', alTocar: null },
      { clave: 'meta', tipo: 'meta' as const, titulo: 'Tu meta', detalle: 'día 90', alTocar: null },
    ];
    const tocables = () => raiz!.root.findAll(x => typeof x.type !== 'string' && x.props.accessibilityRole === 'button' && typeof x.props.onPress === 'function').map(x => String(x.props.accessibilityLabel));
    montar(React.createElement(LoQueViene, { items, eje: 'CUERPO', metaSeAbre: false, alTocar: jest.fn() }));
    expect(new Set(tocables())).toEqual(new Set(['Semana 4, se arma el domingo', 'Mes 2, semanas 5 a 8']));
    act(() => raiz!.unmount());
    montar(React.createElement(LoQueViene, { items, eje: 'CUERPO', metaSeAbre: true, alTocar: jest.fn() }));
    expect(tocables()).toContain('Tu meta, día 90');
  });

  // spec 058 FR-024
  it('«Ver acción» y la fila pendiente del 80/20 entregan esa acción; sin quien la abra no se tocan', () => {
    const alAbrirAccion = jest.fn();
    montar(React.createElement(VistaDeHoy, { eje: 'CUERPO', deHoy: dia as never, hoyIso: '2026-12-23', seFueron: [], alAbrirAccion }));
    const botones = () => raiz!.root.findAll(x => x.props.accessibilityRole === 'button' && typeof x.props.onPress === 'function');
    act(() => botones().find(b => b.props.accessibilityLabel === 'Ver acción')!.props.onPress());
    act(() => botones().find(b => String(b.props.accessibilityLabel).startsWith('Preparar la cena,'))!.props.onPress());
    expect(alAbrirAccion.mock.calls).toEqual([[dia[0]], [dia[0]]]);
    act(() => raiz!.unmount());
    montar(React.createElement(VistaDeHoy, { eje: 'CUERPO', deHoy: dia as never, hoyIso: '2026-12-23', seFueron: [] }));
    expect(botones()).toHaveLength(0);
  });
});
