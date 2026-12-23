/**
 * Spec 063: Yo y Tu semáforo con el mockup «Pasos». Las filas, la franja de fase y El Método tienen sus pruebas junto a cada componente
 * (`features/yo/components/__tests__`); aquí van la cabecera de la persona, las cifras, el semáforo y que no se pierda ninguna entrada.
 */
import { describe, expect, it, jest } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../theme/tokens')>('../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space }) };
});
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('../../features/renasia/components/RenasiaLauncher', () => ({ ESPACIO_PARA_LANZADOR: 0 }));
jest.mock('../../hooks/useSystemBackHandler', () => ({ useSystemBackHandler: () => undefined }));
jest.mock('../../navigation/barraAlDesplazar/BarraInferior', () => ({ useOcultarBarraAlDesplazar: () => ({}) }));
jest.mock('../../features/formaciones/hooks/usePlazoDeLaSesion', () => ({ usePlazoDeLaSesion: () => ({ plazo: '90 días', duracionDias: 90 }) }));
jest.mock('../../components/Aparicion', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { Aparicion: View };
});

import { light } from '../../theme/tokens';
import { QuienSoy } from '../../features/yo/components/QuienSoy';
import { TresCifras } from '../../features/yo/components/TresCifras';
import { TarjetaSemaforoHoy } from '../../features/semaforo/components/TarjetaSemaforoHoy';
import { GESTO_DEL_COLOR, rangoCorto, SemaforoScreen } from '../../features/semaforo/screens/SemaforoScreen';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function crear(elemento: React.ReactElement): ReactTestRenderer {
  let r!: ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(elemento);
  });
  return r;
}
const textos = (r: ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => React.Children.toArray(n.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''));

const DIAS = [16, 17, 18, 19, 20, 21, 22].map((d, i) => ({
  fecha: `2026-12-${d}`,
  estado: 'MEDIDO' as const,
  porcentaje: 70 + i * 5,
  color: (i === 2 ? 'AMARILLO' : 'VERDE') as 'AMARILLO' | 'VERDE',
  habitos: { programados: 8, cumplidos: i + 1 },
  objetivos: { programados: 2, cumplidos: 2 },
}));

const DETALLE = {
  aplica: true,
  obligatorio: true,
  zona: 'America/Lima',
  pausa: null,
  vigente: { desde: '2026-12-16', hasta: '2026-12-22', porcentaje: 85.7, color: 'VERDE', etiqueta: null, diasConDatos: 7, cerrada: false, dias: DIAS },
  semanas: [
    { desde: '2026-12-05', hasta: '2026-12-11', porcentaje: 81.4, color: 'VERDE', etiqueta: null, diasConDatos: 7, cerradaEn: null },
    { desde: '2026-12-12', hasta: '2026-12-18', porcentaje: 64.3, color: 'AMARILLO', etiqueta: null, diasConDatos: 6, cerradaEn: null },
  ],
  calculadoEn: null,
};

function detalle(extra: object = {}): ReactTestRenderer {
  const semaforo = {
    detalle: { ...DETALLE, ...extra },
    cargando: false,
    fallo: null,
    detalleDelFallo: null,
    guardando: false,
    errorDeAccion: null,
    recargar: () => undefined,
    pausar: async () => true,
    reanudar: async () => true,
  };
  return crear(
    React.createElement(SemaforoScreen, {
      semaforo: semaforo as never,
      mensaje: { id: 'm1', texto: 'Camila, hoy vas bien.', sticker: null },
      onVolver: () => undefined,
    }),
  );
}

describe('la persona y sus cifras', () => {
  // spec 063 FR-012
  it('sin foto, las iniciales dentro del aro dorado; nombre, formación · rol y el lápiz', () => {
    const alEditar = jest.fn();
    const r = crear(React.createElement(QuienSoy, { foto: null, iniciales: 'CT', nombre: 'Camila Torres', detalle: 'Escuela Renaser · Aprendiz', onEditar: alEditar }));
    expect(textos(r)).toEqual(['CT', 'Camila Torres', 'Escuela Renaser · Aprendiz']);
    const aro = r.root.findAll(n => (n.type as unknown) === 'View' && [n.props.style].flat(3).some((e: any) => e?.borderColor === light.gold));
    expect(aro.length).toBeGreaterThan(0);
    const lapiz = r.root.findAll(n => n.props.accessibilityLabel === 'Editar perfil' && typeof n.props.onPress === 'function')[0];
    act(() => lapiz.props.onPress());
    expect(alEditar).toHaveBeenCalledTimes(1);
  });

  // spec 063 FR-012
  it('la cifra que no existe no se dibuja ni deja hueco', () => {
    const r = crear(React.createElement(TresCifras, { cifras: [{ rotulo: 'Puntos de liga', cifra: '268' }] }));
    expect(textos(r)).toEqual(['268', 'Puntos de liga']);
    expect(crear(React.createElement(TresCifras, { cifras: [] })).toJSON()).toBeNull();
    const yo = fs.readFileSync(path.join(__dirname, '..', 'YoScreen.tsx'), 'utf-8');
    expect(yo).toMatch(/\.filter\(x => x\.existe \|\| !resumen \|\| evolucion\.tipo === 'en-curso'\)/);
  });
});

describe('el semáforo en Yo', () => {
  // spec 063 FR-012
  it('el porcentaje con la palabra del color y un aro por día, tan cerrado como lo cumplido', () => {
    const r = crear(
      React.createElement(TarjetaSemaforoHoy, {
        semaforo: { color: 'VERDE', etiqueta: null, porcentaje: 85.7, diasConDatos: 7, pausado: false, dias: null, mensaje: null },
        dias: DIAS,
        onAbrir: () => undefined,
      }),
    );
    expect(textos(r)).toEqual(expect.arrayContaining(['Tu semáforo', 'Al día', '16', '22', 'Mié', 'Mar']));
    expect(r.root.findAll(n => n.props.testID === 'avance-del-aro' && typeof n.type === 'string')).toHaveLength(7);
  });
});

describe('Tu semáforo', () => {
  // spec 063 FR-014
  it('rango, porcentaje, color con su palabra, Áureo y el mensaje del día', () => {
    const t = textos(detalle());
    expect(t).toEqual(expect.arrayContaining(['16 – 22 de diciembre', 'Al día', 'Camila, hoy vas bien.', 'Últimos siete días', 'Semanas cerradas']));
    expect(detalle().root.findAll(n => n.props.testID === 'aureo-del-semaforo').length).toBeGreaterThan(0);
  });

  // spec 063 FR-014
  it('las siete barras se tocan y muestran el detalle del día elegido; arranca en el último', () => {
    const r = detalle();
    expect(textos(r)).toEqual(expect.arrayContaining(['Martes 22', '7 de 8 hábitos · 2 de 2 objetivos']));
    const barras = r.root.findAll(n => n.props.accessibilityState?.selected !== undefined && typeof n.props.onPress === 'function' && n.props.pressRetentionOffset !== undefined);
    expect(barras).toHaveLength(7);
    act(() => barras[2].props.onPress());
    expect(textos(r)).toEqual(expect.arrayContaining(['Viernes 18', '3 de 8 hábitos · 2 de 2 objetivos']));
  });

  // spec 063 FR-014
  it('las semanas cerradas van en una línea, de la más nueva a la más vieja; su palabra la oye el lector de pantalla', () => {
    const r = detalle();
    const t = textos(r);
    expect(t.indexOf('12 – 18 de diciembre')).toBeGreaterThan(-1);
    expect(t.indexOf('12 – 18 de diciembre')).toBeLessThan(t.indexOf('5 – 11 de diciembre'));
    expect(t).not.toContain('Requiere atención');
    expect(r.root.findAll(n => /Requiere atención/.test(String(n.props.accessibilityLabel ?? ''))).length).toBeGreaterThan(0);
  });

  // spec 063 FR-014
  it('«¿Cómo se calcula?» es una línea y los tres colores, sin párrafos (pedido del dueño, 2026-12-23)', () => {
    const r = detalle();
    const antes = textos(r).length;
    const plegable = r.root.findAll(n => n.props.accessibilityLabel === 'Ver cómo se calcula tu semáforo' && typeof n.props.onPress === 'function')[0];
    act(() => plegable.props.onPress());
    expect(textos(r).length - antes).toBe(4);
  });

  // spec 063 FR-014
  it('el gesto de Áureo acompaña al color sin burlarse', () => {
    expect(GESTO_DEL_COLOR).toEqual({ VERDE: 'celebra', AMARILLO: 'escucha', ROJO: 'reposo', SIN_DATOS: 'reposo' });
  });

  it('el rango que cruza de mes dice los dos meses', () => {
    expect(rangoCorto('2026-11-29', '2026-12-05')).toBe('29 de noviembre – 5 de diciembre');
  });
});

describe('no se pierde ninguna entrada (SC-001)', () => {
  const yo = fs.readFileSync(path.join(__dirname, '..', 'YoScreen.tsx'), 'utf-8');

  // spec 063 FR-013
  it('«Mi proceso» conserva todas sus filas', () => {
    for (const titulo of ['Mi Radar', 'Mi ingreso', 'Tu Caja Renaser', 'Tuve una emergencia', 'Mis mentores', 'Cambiar de formación', 'Administración', 'Soporte TI', 'Ajustes']) {
      expect(yo).toContain(`titulo="${titulo}"`);
    }
    expect(yo).toContain("'Mis grupos' : 'Mi grupo'");
    expect(yo).toContain('titulo={filaDelDiagnostico.titulo}');
  });

  // spec 063 FR-013
  it('Ajustes conserva todas sus entradas', () => {
    for (const titulo of ['Editar perfil', 'Mis documentos', 'Mis evidencias', 'El Método Renaser', 'Ver el recorrido', 'Notificaciones', 'Alarmas', 'Modo oscuro', 'Política de privacidad', 'Eliminar mi cuenta', 'Cerrar sesión']) {
      expect(yo).toContain(`titulo="${titulo}"`);
    }
    for (const otra of ['titulo={TEXTOS_DEL_SOBRENOMBRE.filaDeYo}', 'titulo={TEXTOS_DEL_WHATSAPP.fila}', '<FilaSaludDeApple', 'recuerda de ti']) {
      expect(yo).toContain(otra);
    }
  });
});
