import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

/**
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
jest.mock('@react-navigation/native', () => ({ NavigationContext: jest.requireActual<typeof import('react')>('react').createContext(undefined), useNavigation: () => ({ navigate: mockNavigate }), useFocusEffect: () => undefined, useIsFocused: () => true }));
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
jest.mock('../../../ochenta-veinte/api/ochentaVeinteApi', () => ({ obtenerOchentaVeinteDeLaPersona: () => new Promise(() => undefined) }));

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
jest.mock('../RevisionSemanalModal', () => ({ RevisionSemanalModal: (p: { visible: boolean }) => { if (p.visible) mockModalesAbiertos.push('revision'); return null; } }));

type Semanal = {
  estado: 'cargando' | 'bloqueada' | 'sin_planificar' | 'planificada' | 'cerrada';
  error: string | null;
  guardando: boolean;
  deEje: (eje: string) => { id: string; titulo: string; autoevaluacionFin: number | null } | null;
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

describe('con todo: la semana, las acciones del eje, 80/20 y el botón', () => {
  beforeEach(() => {
    const hoy = [accion({ id: 'h1', titulo: 'Caminar 40 minutos', completada: true }), accion({ id: 'h2', titulo: 'Estirar', horaInicio: '18:30:00', bloqueada: true, posicion: 2, color: 'AMARILLA' })];
    const viene = [accion({ id: 'v1', titulo: 'Gimnasio', fecha: '2026-10-29', horaInicio: '07:00:00' }), accion({ id: 'o1', titulo: 'De otro eje', eje: 'TRABAJO' })];
    mockDiaria = diaria({ hoy, manana: [], agendadas: [...hoy, ...viene] });
    montar();
  });

  it('«Esta semana»: el objetivo semanal, «2 de 3» no, sino lo cumplido de hoy en adelante, y la barra', () => {
    const t = todo();
    expect(t).toContain('Esta semana · semana 3');
    expect(t).toContain('Caminar 5 días');
    expect(t).toContain('1 de 3');
    expect(t).toContain('acciones cumplidas, de hoy a fin de semana');
    expect(raiz!.root.findAll(x => x.props.accessibilityRole === 'progressbar').length).toBeGreaterThan(0);
  });

  it('«Acciones que mueven la meta»: solo las del eje, con «Mar 27 oct · 09:00» y su chevron', () => {
    const t = todo();
    expect(t).toContain('Acciones que mueven la meta');
    expect(t).toContain('Caminar 40 minutos');
    expect(t).toContain('Mar 27 oct · 09:00');
    expect(t).toContain('Jue 29 oct · 07:00');
    expect(t).not.toContain('De otro eje');
  });

  it('los recordatorios son UNA fila dentro de la tarjeta de acciones (con la hoja), no el bloque entero', () => {
    const t = todo();
    expect(mockRecordatorios.length).toBeGreaterThan(0);
    expect(mockRecordatorios[mockRecordatorios.length - 1].userId).toBe('u1');
    // El bloque viejo (rótulo «Recordatorios» y «Cómo suena» a la vista) ya no está en Plan.
    expect(t).not.toContain('Cómo suena');
    expect(t).not.toContain('Aviso antes de cada acción con hora');
  });

  // spec 058 FR-005 (#270, 2026-11-28)
  it('tocar una de HOY abre la hoja de evidencia SOBRE Plan (no navega a Entrenar); una que viene abre «Agendar»', () => {
    pulsar(botonCon('Caminar 40 minutos'));
    expect(mockCumplir).toHaveBeenCalledTimes(1);
    expect(mockCumplir.mock.calls[0][0]).toMatchObject({ id: 'h1' });
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockModalesAbiertos).toEqual([]);
    pulsar(botonCon('Gimnasio'));
    expect(mockModalesAbiertos).toContain('agendar');
    expect(mockCumplir).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  // spec 058 FR-005 (#270): lo que cambia se ve
  it('al entregar la evidencia, Plan relee las acciones: el nivel pasa a cumplido ahí mismo', async () => {
    const recargar = (mockDiaria as { recargar: jest.Mock }).recargar;
    expect(mockAlCumplida).not.toBeNull();
    await act(async () => {
      await mockAlCumplida!({ id: 'h1' }, 5);
    });
    expect(recargar).toHaveBeenCalledTimes(1);
  });

  it('«Tu 80/20» abre la hoja con la regla de Pareto y las acciones de hoy con su estado', () => {
    expect(todo()).toContain('Prioriza lo que más acerca tu meta.');
    pulsar(botonCon('Tu 80/20'));
    const t = todo();
    expect(raiz!.root.findAll(x => x.props.accessibilityLabel === 'hoja Tu 80/20').length).toBeGreaterThan(0);
    // La explicación va plegada en «¿Cómo se calcula?» (mockup del 2026-12-22).
    pulsar(botonCon('¿Cómo se calcula?'));
    expect(todo()).toContain('la acción verde va primero');
    expect(t).toContain('Se abre al completar la primera');
    expect(t).toContain('Verde');
    expect(t).toContain('Amarilla');
  });

  it('«Organizar mi semana ›» con el eje ya armado abre «Agendar»; sin objetivo en el eje abre el asistente', () => {
    pulsar(botonCon('Organizar mi semana'));
    expect(mockModalesAbiertos).toEqual(['agendar']);
  });

  it('«Cerrar este objetivo con mi revisión» abre la revisión de la semana', () => {
    pulsar(botonCon('Cerrar este objetivo con mi revisión'));
    expect(mockModalesAbiertos).toContain('revision');
  });
});

const semanalActual_sinPlan = () => { mockSemanal = semanal('sin_planificar'); };

describe('sin semana armada', () => {
  it('dice «Arma tu semana» con su botón, que abre el asistente', () => {
    mockSemanal = semanal('sin_planificar');
    montar();
    expect(todo()).toContain('Todavía no armaste esta semana');
    pulsar(botonCon('Arma tu semana'));
    expect(mockModalesAbiertos).toContain('asistente');
  });

  it('«Organizar mi semana ›» sin objetivo semanal en el eje también abre el asistente', () => {
    semanalActual_sinPlan();
    montar();
    pulsar(botonCon('Organizar mi semana'));
    expect(mockModalesAbiertos).toContain('asistente');
  });

  it('las acciones piden armar la semana primero', () => {
    mockSemanal = semanal('sin_planificar');
    montar();
    expect(todo()).toContain('Primero arma tu semana: de ahí salen tus acciones.');
    // Sin semana armada no hay recordatorios que ofrecer (como antes del cambio a la fila).
    expect(mockRecordatorios).toHaveLength(0);
  });

  it('sin los tres objetivos de 90 días (bloqueada): ofrece escribirlos, no armar ni nombrar el Mapa', () => {
    mockSemanal = semanal('bloqueada');
    montar();
    expect(todo()).toContain('Primero define tus tres objetivos de 90 días');
    expect(todo()).not.toContain('Mapa');
    expect(botonCon('Ir al Mapa')).toBeUndefined();
    pulsar(botonCon('Escribir mis objetivos'));
    expect(alDefinirObjetivos).toHaveBeenCalledTimes(1);
  });

  it('«Organizar mi semana» con la semana bloqueada también lleva a escribir los objetivos', () => {
    mockSemanal = semanal('bloqueada');
    montar();
    pulsar(botonCon('Organizar mi semana'));
    expect(alDefinirObjetivos).toHaveBeenCalledTimes(1);
    expect(mockModalesAbiertos).toEqual([]);
  });
});

describe('sin acciones', () => {
  it('con la semana armada: una línea y «Agendar mis acciones»', () => {
    montar();
    expect(todo()).toContain('Todavía no agendaste acciones de Cuerpo.');
    pulsar(botonCon('Agendar mis acciones'));
    expect(mockModalesAbiertos).toContain('agendar');
  });
});

describe('el domingo (se arma la semana que empieza)', () => {
  it('muestra la que empieza, con «Armar la semana que empieza»', () => {
    mockDiaDePrograma = -1;
    mockQueEmpieza = semanal('sin_planificar');
    montar();
    expect(todo()).toContain('La que empieza el lunes · semana 4');
    pulsar(botonCon('Armar la semana que empieza'));
    expect(mockModalesAbiertos).toContain('asistente');
  });
});

describe('errores de lectura', () => {
  it('se dicen en su tarjeta, sin tumbar la pantalla', () => {
    mockDiaria = diaria({ error: 'No pudimos cargar tus acciones del día.' });
    mockSemanal = semanal('planificada', 'Caminar 5 días', { error: 'No pudimos cargar tu plan de la semana.' });
    montar();
    expect(todo()).toContain('No pudimos cargar tus acciones del día.');
    expect(todo()).toContain('No pudimos cargar tu plan de la semana.');
  });
});

describe('el pedido de «Planificar mi mes» (spec 028): organizar la semana de ahora', () => {
  const props = (pedidoDeOrganizar: number) => ({
    maestras: [], numeroSemana: 3, diaPrograma: mockDiaDePrograma, ejeAbierto: 'CUERPO' as const, objetivoSugeridoDe: () => '', onIrAlMapa: jest.fn(), pedidoDeOrganizar,
  });
  const montarConPedido = (pedido: number) => {
    mockLlamadas = 0;
    act(() => {
      raiz = TestRenderer.create(React.createElement(PlanDelEje, props(pedido)));
    });
  };
  const subirElPedidoA = (pedido: number) => {
    mockLlamadas = 0;
    act(() => raiz!.update(React.createElement(PlanDelEje, props(pedido))));
  };

  it('sin pedido (o con el contador en 0) no abre nada, como siempre', () => {
    montarConPedido(0);
    expect(mockModalesAbiertos).toEqual([]);
  });

  it('cada subida del contador abre lo mismo que «Organizar mi semana ›»: con el eje armado, «Agendar»', () => {
    montarConPedido(0);
    subirElPedidoA(1);
    expect(mockModalesAbiertos).toEqual(['agendar']);
  });

  it('sin objetivo semanal en el eje, abre el asistente de la semana', () => {
    mockSemanal = semanal('sin_planificar');
    montarConPedido(0);
    subirElPedidoA(1);
    expect(mockModalesAbiertos).toContain('asistente');
  });

  it('sin los tres objetivos de 90 días ofrece escribirlos (spec 026: ya no hay Mapa), no armar', () => {
    mockSemanal = semanal('bloqueada');
    const onDefinirObjetivos = jest.fn();
    mockLlamadas = 0;
    act(() => {
      raiz = TestRenderer.create(React.createElement(PlanDelEje, { ...props(0), onDefinirObjetivos }));
    });
    mockLlamadas = 0;
    act(() => raiz!.update(React.createElement(PlanDelEje, { ...props(1), onDefinirObjetivos })));
    expect(onDefinirObjetivos).toHaveBeenCalledTimes(1);
    expect(mockModalesAbiertos).toEqual([]);
  });

  it('un contador que ya venía alto al montar no abre nada; volver a dibujar con el mismo valor tampoco', () => {
    montarConPedido(4);
    expect(mockModalesAbiertos).toEqual([]);
    subirElPedidoA(4);
    expect(mockModalesAbiertos).toEqual([]);
  });

  it('se atiende una vez por subida: la siguiente subida vuelve a abrir', () => {
    montarConPedido(0);
    subirElPedidoA(1);
    subirElPedidoA(1);
    const antes = mockModalesAbiertos.length;
    subirElPedidoA(2);
    expect(mockModalesAbiertos.length).toBeGreaterThan(antes);
  });
});

describe('«Agendar» recibe lo que el servidor ya tiene (#185)', () => {
  it('le pasa lo agendado de los días que vienen, no el día en curso ni lo que espera señal (eso va aparte)', () => {
    const hoy = [accion({ id: 'h1', fecha: '2026-10-27' })];
    const viene = [accion({ id: 'v1', fecha: '2026-10-29' }), accion({ id: 'v2', fecha: '2026-10-29', eje: 'TRABAJO' })];
    const esperando = accion({ id: 'pendiente:c1:CUERPO:1', fecha: '2026-10-30', pendienteDeEnvio: true });
    mockDiaria = diaria({ hoy, manana: [], agendadas: [...hoy, ...viene, esperando] });
    montar();
    pulsar(botonCon('Organizar mi semana'));
    expect((mockPropsDeAgendar.delServidor ?? []).map(a => a.id).sort()).toEqual(['v1', 'v2']);
    expect((mockPropsDeAgendar.enEspera ?? []).map(a => a.id)).toEqual(['pendiente:c1:CUERPO:1']);
  });

  it('si lo agendado de la semana no se pudo leer, la hoja lo sabe y «Volver a leer» relee; mientras carga por primera vez no avisa', () => {
    const recargar = jest.fn();
    mockDiaria = diaria({ agendadasLeidas: false, recargar });
    montar();
    expect(mockPropsDeAgendar.sinLeerLaSemana).toBe(true);
    // Abrir la hoja sin haberla leído la vuelve a pedir.
    pulsar(botonCon('Organizar mi semana'));
    expect(recargar).toHaveBeenCalledTimes(1);
    act(() => mockPropsDeAgendar.onVolverALeer!());
    expect(recargar).toHaveBeenCalledTimes(2);
    act(() => raiz?.unmount());
    raiz = null;
    mockDiaria = diaria({ agendadasLeidas: false, cargando: true });
    montar();
    expect(mockPropsDeAgendar.sinLeerLaSemana).toBe(false);
  });

  it('leída, la hoja no avisa nada', () => {
    mockDiaria = diaria({ agendadasLeidas: true });
    montar();
    expect(mockPropsDeAgendar.sinLeerLaSemana).toBe(false);
  });
});

describe('la ruta: el «+» «Agendar» es la única entrada (2026-11-28)', () => {
  // Los niveles se dibujan al medir el ancho (`onLayout`), que acá no ocurre: se lee el código sin comentarios.
  const leer = (p: string) =>
    (jest.requireActual('fs') as typeof import('fs'))
      .readFileSync((jest.requireActual('path') as typeof import('path')).resolve(__dirname, '..', p), 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1');

  // spec 058 FR-009
  it('el nivel «+» pasa por organizarMiSemana: conserva el asistente de la semana y «Escribir mis objetivos»', () => {
    const eje = leer('PlanDelEje.tsx');
    expect(eje).toMatch(/case 'mas':\s*organizarMiSemana\(\);/);
    expect(eje).toMatch(/if \(semanal\.estado === 'bloqueada'\) \{\s*onDefinirObjetivos\?\.\(\);/);
    expect(eje).toMatch(/if \(ejeSinObjetivoDeLaSemana \|\| !puedeAgendar\) setArmando\(true\);/);
  });

  it('la ruta ya no dibuja el botón «Organizar mi semana»', () => {
    expect(leer('ContenidoDeLaRuta.tsx')).not.toContain('Organizar mi semana');
  });
});

describe('el toque del widget abre la hoja sobre Plan (spec 059 FR-015, #270)', () => {
  // spec 059 FR-015
  it('un pedido de afuera abre la hoja de esa acción UNA vez y avisa que lo atendió', () => {
    mockDiaria = diaria();
    const atendida = jest.fn();
    const pedida = accion({ id: 'w1', titulo: 'Llamar a 3 clientes', eje: 'TRABAJO' });
    montar({ accionACumplir: { accion: pedida, n: 1 }, alAtenderLaAccion: atendida });
    expect(mockCumplir).toHaveBeenCalledTimes(1);
    expect(mockCumplir.mock.calls[0][0]).toMatchObject({ id: 'w1' });
    expect(atendida).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('sin pedido no abre nada; y al cumplirla quien lee aparte las acciones de hoy se entera', async () => {
    mockDiaria = diaria();
    const alCumplirUna = jest.fn();
    montar({ alCumplirUna });
    expect(mockCumplir).not.toHaveBeenCalled();
    await act(async () => {
      await mockAlCumplida!({ id: 'w1' }, 3);
    });
    expect(alCumplirUna).toHaveBeenCalledTimes(1);
    expect((mockDiaria as { recargar: jest.Mock }).recargar).toHaveBeenCalledTimes(1);
  });

  // spec 059 FR-015: Plan ya no navega a Entrenar con el toque del widget
  it('PlanScreen pasa la acción a PlanDelEje en vez de navegar a Entrenar', () => {
    const fs = jest.requireActual('fs') as typeof import('fs');
    const path = jest.requireActual('path') as typeof import('path');
    const plan = fs.readFileSync(path.resolve(__dirname, '..', '..', '..', '..', 'screens', 'PlanScreen.tsx'), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    expect(plan).not.toContain("abrirAccionId");
    expect(plan).toContain('setAccionACumplir({ accion, n: Date.now() })');
    expect(plan).toContain('accionACumplir={accionACumplir}');
    // #280: el toque pide su propia lectura; con Plan ya enfocado, el foco no la trae y la hoja del segundo toque no se abría.
    expect(plan).toMatch(/setCompletarPedido\(\{ eje: [^\n]*desde: Date\.now\(\) \}\);\s*void recargarLasAccionesDeHoy\(\);/);
  });
});

describe('Plan como ruta: un solo sincronizador de alarmas (spec 058)', () => {
  // spec 058 FR-010
  it('con «Planificar» y «Mi agenda» abiertas hay un solo sincronizador y las filas no escriben alarmas', () => {
    mockDiaria = diaria({ hoy: [accion()] });
    const ruta = { numeroMes: 1, onPlanificarMes: jest.fn(), onVerElMes: jest.fn(), alSaberLaSemana: jest.fn() };
    montar({ ruta });
    expect(mockSincronizadores).toBe(1);
    mockLlamadas = 0;
    act(() =>
      raiz!.update(
        React.createElement(PlanDelEje, { maestras: [], numeroSemana: 3, diaPrograma: mockDiaDePrograma, ejeAbierto: 'CUERPO', objetivoSugeridoDe: () => '', ruta, pedidoDeAjustes: 1 }),
      ),
    );
    expect(mockSincronizadores).toBe(1);
    expect(mockRecordatorios.length).toBeGreaterThan(0);
    for (const fila of mockRecordatorios) expect((fila as { sincronizar?: boolean }).sincronizar).toBe(false);
    const deMiAgenda = (mockPropsDeAgendar as { recordatorios?: React.ReactElement<{ sincronizar?: boolean }> }).recordatorios;
    expect(deMiAgenda?.props.sincronizar).toBe(false);
  });
});

describe('Plan como ruta: mientras las metas viajan', () => {
  const ruta = { numeroMes: 1, onPlanificarMes: jest.fn(), onVerElMes: jest.fn(), alSaberLaSemana: jest.fn() };
// El camino no se dibuja sin ancho: se mira qué estado recibe, que es lo que decide entre el esqueleto y «Escribe tus metas».
  const estado = () => raiz!.root.findAll(n => typeof n.type !== 'string' && n.props?.estadoDeLaSemana !== undefined)[0]?.props.estadoDeLaSemana;

  // spec 058 FR-018
  it('no dice «Escribe tus metas» a quien quizá ya las tiene; al terminar de leer, sí si faltan', () => {
    mockSemanal = semanal('bloqueada');
    montar({ ruta, cargandoMetas: true });
    expect(estado()).toBe('cargando');
    act(() => raiz!.unmount());
    mockLlamadas = 0;
    montar({ ruta, cargandoMetas: false });
    expect(estado()).toBe('bloqueada');
  });
});
