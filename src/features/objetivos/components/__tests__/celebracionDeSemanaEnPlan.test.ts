import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

/**
 * La celebración del cierre de semana dentro de Plan. Mismo montaje que `planDelEje`.
 *
 * La pantalla principal de Plan (2026-10-31, «en Plan replica este formato»): «Esta semana», «Acciones que mueven la meta»,
 * «Tu 80/20» y «Organizar mi semana ›», en sus estados: sin semana, sin acciones, con todo, el domingo y sin los tres objetivos de 90 días. Los hooks de
 * lectura se reemplazan; lo que se prueba es qué se dibuja y qué abre cada toque. El objetivo de 90 días y el selector de eje
 * son de `PlanScreen` (probados con `planRediseno` y `planSinMapa`).
 */

/* PlanDelEje recuerda en el teléfono si la semana se ve en lista o en camino (spec 058 FR-018). */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
jest.mock('../../../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate }), useFocusEffect: () => undefined, useIsFocused: () => true }));
// «Recordatorios de tus acciones ›» (fila + hoja) tiene su propia prueba; acá solo importa dónde y cuándo se dibuja.
const mockRecordatorios: { userId: string; rocas?: unknown }[] = [];
let mockSincronizadores = 0;
jest.mock('../RecordatoriosDeLasAcciones', () => ({
  RecordatoriosDeLasAcciones: (p: { userId: string; rocas?: unknown }) => {
    mockRecordatorios.push(p);
    return null;
  },
  SincronizadorDeAlarmasDeLaRuta: () => {
    const R = jest.requireActual<typeof import('react')>('react');
    R.useEffect(() => {
      mockSincronizadores += 1;
      return () => {
        mockSincronizadores -= 1;
      };
    }, []);
    return null;
  },
}));
jest.mock('../../../../components/Alerta', () => ({ Alert: { alert: jest.fn() } }));
// Las vistas «Semana» y «Mes» de la hoja «Tu 80/20» (spec 031) tienen su propia prueba (`hojaOchentaVeinte`): acá la lectura nunca llega y la hoja es la de siempre.
jest.mock('../../../ochenta-veinte/api/ochentaVeinteApi', () => ({
  obtenerOchentaVeinteDeLaPersona: async () => ({
    numero: 3,
    cifras: { porEje: [{ eje: 'CUERPO', cumplidas: 3, planificadas: 3 }, { eje: 'TRABAJO', cumplidas: 2, planificadas: 3 }] },
  }),
}));

type PropsDeHoja = { visible?: boolean; titulo?: string; children?: React.ReactNode };
jest.mock('../../../../components/hojaDesdeAbajo/HojaDesdeAbajo', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return { HojaDesdeAbajo: (p: PropsDeHoja) => (p.visible ? R.createElement(View, { accessibilityLabel: `hoja ${p.titulo}` }, p.children) : null) };
});
const mockModalesAbiertos: string[] = [];
jest.mock('../PlanSemanalModal', () => ({ PlanSemanalModal: (p: { visible: boolean }) => { if (p.visible) mockModalesAbiertos.push('asistente'); return null; } }));
let mockPropsDeAgendar: { delServidor?: Array<{ id: string }>; enEspera?: Array<{ id: string }>; sinLeerLaSemana?: boolean; onVolverALeer?: () => void } = {};
jest.mock('../AgendarAccionesModal', () => ({ AgendarAccionesModal: (p: { visible: boolean }) => { mockPropsDeAgendar = p as typeof mockPropsDeAgendar; if (p.visible) mockModalesAbiertos.push('agendar'); return null; } }));
type PropsDeRevision = { visible: boolean; onGuardar: (c: object) => Promise<void>; alTerminarDeCerrar: () => void };
let mockRevision: PropsDeRevision;
jest.mock('../RevisionSemanalModal', () => ({ RevisionSemanalModal: (p: PropsDeRevision) => { mockRevision = p; return null; } }));
jest.mock('../../celebracion/PantallaDeCelebracion', () => {
  const R = jest.requireActual<typeof import('react')>('react');
  return { PantallaDeCelebracion: (p: object) => R.createElement('Celebracion', p) };
});

type Semanal = {
  estado: 'cargando' | 'bloqueada' | 'sin_planificar' | 'planificada' | 'cerrada';
  error: string | null;
  guardando: boolean;
  deEje: (eje: string) => { id: string; titulo: string; autoevaluacionFin: number | null } | null;
  porEje?: { eje: string; roca: { id: string; autoevaluacionFin: number | null } }[];
  planificar: jest.Mock;
  cerrar: jest.Mock;
};
let mockSemanal: Semanal;
let mockQueEmpieza: Semanal;
let mockLlamadas = 0;
jest.mock('../../hooks/useRocasSemanales', () => ({
  useRocasSemanales: () => (mockLlamadas++ % 2 === 0 ? mockSemanal : mockQueEmpieza),
}));
// La hoja de evidencia tiene su propia prueba (`useCumplirUnaAccion`): acá solo importa QUÉ se le pide y qué hace Plan al terminar (#270).
const mockCumplir = jest.fn();
let mockAlCumplida: ((accion: { id: string }, puntos: number) => void | Promise<void>) | null = null;
jest.mock('../../hooks/useCumplirUnaAccion', () => ({
  useCumplirUnaAccion: (o: { alCumplida: (accion: { id: string }, puntos: number) => void | Promise<void> }) => {
    mockAlCumplida = o.alCumplida;
    return { cumplir: mockCumplir, hoja: null };
  },
}));
let mockDiaria: Record<string, unknown>;
jest.mock('../../hooks/useRocasDiarias', () => ({ useRocasDiarias: () => mockDiaria }));
let mockDiaDePrograma = 20;
jest.mock('../../utils/periodoDelPrograma', () => {
  const real = jest.requireActual<typeof import('../../utils/periodoDelPrograma')>('../../utils/periodoDelPrograma');
  return { ...real, semanaAPlanificar: () => (mockDiaDePrograma === -1 ? 4 : 3) };
});

import type { RocaDiariaApi } from '../../types/objetivos.types';
import { PlanDelEje } from '../PlanDelEje';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let n = 0;
const accion = (extra: Partial<RocaDiariaApi> = {}): RocaDiariaApi => {
  n += 1;
  return {
    id: `a${n}`, fecha: '2026-10-27', posicion: 1, titulo: `Acción ${n}`, descripcion: null, color: 'VERDE', puntajeImpacto: 5, esDelegable: false,
    eje: 'CUERPO', rocaSemanalId: 's1', horaInicio: '09:00:00', horaFin: null, completada: false, completadaEn: null, puntosOtorgados: 0,
    bloqueada: false, acciones: [], ...extra,
  };
};
const semanal = (estado: Semanal['estado'], titulo: string | null = null, extra: Partial<Semanal> = {}): Semanal => ({
  estado, error: null, guardando: false, planificar: jest.fn(), cerrar: jest.fn(),
  deEje: () => (titulo === null ? null : { id: 's1', titulo, autoevaluacionFin: null }),
  ...extra,
});
const diaria = (extra: Record<string, unknown> = {}) => ({
  hoy: [], manana: [], agendadas: [], hoyDelServidor: '2026-10-27', objetivo: { fecha: '2026-10-28', esManana: true, yaPlanificado: false },
  cargando: false, error: null, guardando: false, planificar: jest.fn(), recargar: jest.fn(), ...extra,
});

const alDefinirObjetivos = jest.fn();
let raiz: ReactTestRenderer | null = null;
function montar(extra: Record<string, unknown> = {}) {
  mockLlamadas = 0;
  act(() => {
    raiz = TestRenderer.create(
      React.createElement(PlanDelEje, { maestras: [], numeroSemana: 3, diaPrograma: mockDiaDePrograma, ejeAbierto: 'CUERPO', objetivoSugeridoDe: () => '', onDefinirObjetivos: alDefinirObjetivos, ...extra }),
    );
  });
}
const textos = () =>
  raiz!.root
    .findAll(x => (x.type as unknown) === 'Text')
    .map(x => React.Children.toArray(x.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''));
const todo = () => textos().join(' | ');
const botones = (): ReactTestInstance[] =>
  raiz!.root.findAll(x => x.props.accessibilityRole === 'button' && typeof x.props.onPress === 'function' && (x.type as unknown) !== 'View');
const botonCon = (texto: string) => botones().find(b => String(b.props.accessibilityLabel ?? '').includes(texto) || b.findAll(x => (x.type as unknown) === 'Text' && React.Children.toArray(x.props.children).join('').includes(texto)).length > 0);
const pulsar = (b: ReactTestInstance | undefined) => { if (!b) throw new Error('no hay ese botón'); act(() => b.props.onPress()); };

beforeEach(() => {
  mockDiaDePrograma = 20;
  mockModalesAbiertos.length = 0;
  mockRecordatorios.length = 0;
  mockNavigate.mockReset();
  mockCumplir.mockReset();
  alDefinirObjetivos.mockReset();
  mockSemanal = semanal('planificada', 'Caminar 5 días');
  mockQueEmpieza = semanal('cargando');
  mockDiaria = diaria();
});
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
});

// spec 058 FR-029
describe('cerrar la semana', () => {
  const celebraciones = () => raiz!.root.findAll(x => (x.type as unknown) === 'Celebracion');
  const cierre = { autoevaluacionFin: 9, bloqueoPrincipal: 'Nada', correccion: 'Seguir igual' };
  /** `otra`: la nota de la semana en Negocio (`null` = sin cerrar); sin ella, solo Cuerpo está armada. */
  async function cerrar({ previa = null, otra, ok = true }: { previa?: number | null; otra?: number | null; ok?: boolean } = {}) {
    const roca = { id: 's1', titulo: 'Caminar', numeroSemana: 3, autoevaluacionFin: null as number | null };
    mockSemanal = semanal('planificada', 'Caminar', {
      deEje: () => roca,
      porEje: [{ eje: 'CUERPO', roca }, ...(otra === undefined ? [] : [{ eje: 'TRABAJO', roca: { id: 's2', autoevaluacionFin: otra } }])],
      cerrar: jest.fn(async () => (ok ? { ok: true } : { ok: false, mensaje: 'No se pudo' })) as jest.Mock,
    });
    montar();
    pulsar(botonCon('Cerrar este objetivo con mi revisión'));
    /* Una semana ya cerrada se vuelve a abrir desde el cofre de la ruta: aquí basta con que la roca ya tenga su nota al guardar. */
    roca.autoevaluacionFin = previa;
    await act(() => mockRevision.onGuardar(cierre));
    expect(celebraciones()).toHaveLength(0);
    await act(async () => { mockRevision.alTerminarDeCerrar(); });
  }

  it('con una sola área armada, al cerrarla, con la hoja ya cerrada', async () => {
    await cerrar();
    expect(celebraciones()).toHaveLength(1);
    expect(celebraciones()[0].props.contenido).toMatchObject({ ceja: 'Semana 3 · Cuerpo', linea: 'Cumpliste todas tus acciones.' });
  });

  it('al cerrar la última área: las cifras son de la semana entera y el título no lleva área', async () => {
    await cerrar({ otra: 6 });
    expect(celebraciones()[0].props.contenido).toMatchObject({
      ceja: 'Semana 3',
      linea: 'Cumpliste 5 de 6. La próxima: seguir igual.',
      cifras: [{ valor: '5/6', rotulo: 'Acciones' }, { valor: '7.5/10', rotulo: 'Tu nota' }],
    });
  });

  it('mientras falte otra área por cerrar no sale', async () => {
    await cerrar({ otra: null });
    expect(celebraciones()).toHaveLength(0);
  });

  it('al volver a editar una semana ya cerrada no sale', async () => {
    await cerrar({ previa: 7 });
    expect(celebraciones()).toHaveLength(0);
  });

  it('si no se guardó no sale', async () => {
    await cerrar({ ok: false });
    expect(celebraciones()).toHaveLength(0);
  });
});
