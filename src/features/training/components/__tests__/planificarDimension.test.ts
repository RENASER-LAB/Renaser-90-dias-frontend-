import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

import type { PreferenciaHabitoApi } from '../../../habits/types/habits.types';
import type { HabitItem } from '../../../../screens/TrainingScreen';

/**
 * La hoja «PLANIFICAR» de Training, montada de verdad (e2e web del 27/09):
 *
 * - PLN-03: en la web, tocar el interruptor de pausa de un hábito abría TAMBIÉN el editor de su
 *   hora, detrás del diálogo de pausa. El `Switch` vivía dentro del `Pressable` de la fila, y en
 *   react-native-web el clic del interruptor (un `<input type="checkbox">`) sube hasta la fila.
 * - PLN-02: con un cambio de hora ya guardado que rige desde mañana (D-91), al volver a abrir el
 *   hábito decía «Ahora: 09:00» y la rueda arrancaba en 09:00, sin decir que desde mañana va 09:30.
 *   Guardar desde ahí (por ejemplo, para tocar solo el aviso) devolvía el hábito a 09:00.
 */

const mockAlerta = jest.fn<(titulo: string, mensaje?: string) => void>();
const mockRueda = jest.fn<(props: { horaInicial: number; minutoInicial: number; onCambiar: (h: number, m: number) => void }) => void>();
const mockPreferencias = jest.fn<() => Promise<PreferenciaHabitoApi[]>>();
const mockCambiarHorario = jest.fn<(...args: unknown[]) => Promise<{ deferred: boolean; deferredEffectiveDate?: string | null }>>();
const mockPedirPermisoExacto = jest.fn<() => Promise<boolean>>();
const mockFijarAvisoDelDia = jest.fn<(...args: unknown[]) => Promise<void>>();
const mockFijarAvisoDelHabito = jest.fn<(...args: unknown[]) => Promise<void>>();
const mockCrearHabito = jest.fn<(...args: unknown[]) => Promise<unknown>>();
const mockProgramar = jest.fn<(...args: unknown[]) => Promise<boolean>>();
const mockProgramarDiferido = jest.fn<(...args: unknown[]) => Promise<boolean>>();

const mockCallar = jest.fn<(...args: unknown[]) => Promise<void>>();
jest.mock('../../../habits/notificaciones/alarmasDeLaPausa', () => ({
  callarPorLaPausa: (...args: unknown[]) => mockCallar(...args),
  soltarLaPausa: async () => undefined,
}));
// Horario → «Tono ‹ ›»: guarda en el teléfono; acá no hace falta y su módulo lee AsyncStorage.
jest.mock('../../../alarmas/cambioDeSonido', () => ({ cambiarSonidoDeUnHabito: async () => 0 }));
jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../auth/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u-1' } }) }));
jest.mock('../../../../components/Alerta', () => ({
  Alert: { alert: (titulo: string, mensaje?: string) => mockAlerta(titulo, mensaje) },
}));
jest.mock('../../../habits/components/RuedaHoraPicker', () => ({
  RuedaHoraPicker: (props: { horaInicial: number; minutoInicial: number; onCambiar: (h: number, m: number) => void }) => {
    mockRueda(props);
    return null;
  },
}));
const mockFilaDias = jest.fn<(props: { onAlternarDia: (dia: string) => void }) => void>();
jest.mock('../../../habits/components/FilaDeDiasDelPlan', () => ({
  FilaDeDiasDelPlan: (props: { onAlternarDia: (dia: string) => void }) => {
    mockFilaDias(props);
    return null;
  },
}));
const mockAntelacionesDe = jest.fn<(userId: string, habitoId: string) => Promise<number[]>>(async () => []);
jest.mock('../../../habits/notificaciones/recordatoriosDeHabito', () => ({
  HAY_RECORDATORIOS: true,
  HAY_RECORDATORIOS_WEB: false,
  antelacionesDe: (userId: string, habitoId: string) => mockAntelacionesDe(userId, habitoId),
  programar: (...args: unknown[]) => mockProgramar(...args),
  // D-217: con el cambio diferido (D-91, siempre) la hoja programa la alarma respetando su fecha.
  programarConCambioDiferido: (...args: unknown[]) => mockProgramarDiferido(...args),
  prepararWebPush: async () => true,
}));
// D-217: la hoja pide «Alarmas y recordatorios» con el primer recordatorio; acá no hay sistema que
// consultar, así que nunca hace falta pedirlo.
jest.mock('../../../alarmas/pedirAlarmaExacta', () => ({
  hayQuePedirAlarmaExactaAlGuardar: () => mockPedirPermisoExacto(),
  anotarQueSePidioAlarmaExacta: async () => undefined,
  hayQueRecordarAlarmaExacta: async () => false,
  abrirPermisoDeAlarmasExactas: async () => 'ninguna',
  TEXTO_PEDIDO_ALARMA_EXACTA: '',
  LINEA_ALARMA_EXACTA_PENDIENTE: '',
}));
jest.mock('../../../habits/api/habitsApi', () => ({
  obtenerPreferencias: () => mockPreferencias(),
  obtenerPlanDesbloqueos: async () => ({ items: [] }),
  obtenerHorarioSemanal: async () => [],
  cambiarHorario: (...args: unknown[]) => mockCambiarHorario(...args),
  fijarAvisoDelDia: (...args: unknown[]) => mockFijarAvisoDelDia(...args),
  fijarAvisoDelHabito: (...args: unknown[]) => mockFijarAvisoDelHabito(...args),
  crearHabitoPersonal: (...args: unknown[]) => mockCrearHabito(...args),
  agregarHabitoAlPlan: async () => undefined,
  cambiarEstadoHabito: async () => undefined,
}));

import { Interruptor } from '../../../../components/Interruptor';
import { ApiError } from '../../../../services/http/apiClient';
import { DIAS_DEL_PLAN, INDICE_DE_HOY } from '../../../habits/utils/semanaDelPlan';
import { PlanificarDimensionModal } from '../PlanificarDimensionModal';
import { abrirRuedaYAvisos, prenderAvisos } from '../../__tests__/ayudasDelEditor';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const habito = (titulo: string, habitoId: string, hora: string, desactivable = true): HabitItem => ({
  id: `track-${habitoId}`,
  dimension: 'CUERPO',
  title: titulo,
  time: hora,
  tag: 'CUERPO',
  streak: 0,
  done: false,
  hasEvidence: false,
  tieneTrackHoy: true,
  habitoId,
  isDeactivatable: desactivable,
  icon: 'salad',
});
const JUGO = habito('JUGO VERDE', 'h-jugo', '09:00');
const CLASE = habito('Clase diaria', 'h-clase', '14:59', false);

const preferencia = (habitId: string, hora: string, pendiente: PreferenciaHabitoApi['pendingChange'] = null): PreferenciaHabitoApi => ({
  habitId,
  title: habitId,
  triggerTime: `${hora}:00`,
  limitTime: null,
  customized: true,
  reminderEnabled: false,
  reminderMinutesBefore: null,
  pendingChange: pendiente,
});

async function esperar() {
  await act(async () => {
    await new Promise(r => setTimeout(r, 0));
  });
}

async function montar(extra: Record<string, unknown> = {}): Promise<ReactTestRenderer> {
  let raiz!: ReactTestRenderer;
  await act(async () => {
    raiz = TestRenderer.create(
      React.createElement(PlanificarDimensionModal, {
        visible: true,
        dimension: 'CUERPO',
        habits: [JUGO, CLASE],
        onCerrar: () => undefined,
        onGuardado: () => undefined,
        ...extra,
      })
    );
  });
  await esperar();
  return raiz;
}

/** Todo el texto visible, en orden. */
function textos(raiz: ReactTestRenderer): string {
  return raiz.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => React.Children.toArray(n.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''))
    .join(' | ');
}

/** Lo que se toca (tiene `onPress`) y contiene algo que cumple `adentro`, de afuera hacia adentro. */
function tocablesQueContienen(raiz: ReactTestRenderer, adentro: (n: ReactTestInstance) => boolean): ReactTestInstance[] {
  return raiz.root.findAll(n => typeof n.props.onPress === 'function' && n.findAll(adentro).length > 0);
}

/** Toca la fila de un hábito de la lista, como lo haría la persona. */
async function abrir(raiz: ReactTestRenderer, titulo: string) {
  const filas = tocablesQueContienen(raiz, n => (n.type as unknown) === 'Text' && n.props.children === titulo);
  expect(filas.length > 0).toBe(true);
  await act(async () => {
    filas[filas.length - 1].props.onPress();
  });
  await esperar();
  await abrirRuedaYAvisos(raiz);
}

let raiz: ReactTestRenderer | null = null;

beforeEach(() => {
  mockAlerta.mockReset();
  mockRueda.mockReset();
  mockPreferencias.mockReset();
  mockCambiarHorario.mockReset();
  mockFilaDias.mockReset();
  mockAntelacionesDe.mockReset();
  mockAntelacionesDe.mockImplementation(async () => []);
  mockPedirPermisoExacto.mockReset().mockResolvedValue(false);
  mockFijarAvisoDelDia.mockReset().mockResolvedValue(undefined);
  mockFijarAvisoDelHabito.mockReset().mockResolvedValue(undefined);
  mockCallar.mockReset().mockResolvedValue(undefined);
  mockCrearHabito.mockReset().mockResolvedValue({ id: 'h-nuevo' });
  mockProgramar.mockReset().mockResolvedValue(true);
  mockProgramarDiferido.mockReset().mockResolvedValue(true);
});

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
});

describe('PLN-03: el interruptor de pausa no abre el editor', () => {
  it('ni el interruptor ni el candado viven dentro de lo que se toca para abrir el hábito', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00'), preferencia('h-clase', '14:59')]);
    raiz = await montar();

    // Desde 2026-10-05 es el `Interruptor` de la app; desde el 2026-12-21 lo llevan TODAS las filas (el obligatorio también: al tocarlo dice que no se pausa).
    expect(raiz.root.findAll(n => n.type === Interruptor)).toHaveLength(2);
    // Ningún `onPress` envuelve al interruptor: en la web, su clic llegaría a ese `onPress`.
    expect(tocablesQueContienen(raiz, n => n.type === Interruptor)).toHaveLength(0);
    // El candado del obligatorio es solo un dibujo junto al nombre.
    expect(raiz.root.findAll(n => n.props.name === 'lock').length).toBeGreaterThan(0);
  });

  it('el interruptor de la fila es la ALARMA: sin aviso queda apagado, y tocarlo no abre el editor ni la pausa (2026-12-21)', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    raiz = await montar();
    const [interruptor] = raiz.root.findAll(n => n.type === Interruptor);
    expect(interruptor.props).toEqual(expect.objectContaining({ valor: false, deshabilitado: false, etiqueta: 'Alarma de Jugo verde' }));
    expect(textos(raiz)).toContain('Sin alarma');
    expect(textos(raiz)).not.toContain('Pausar «Jugo verde»');
  });

  it('con aviso, el interruptor está prendido y la fila dice «Con alarma»: nunca se contradicen', async () => {
    mockPreferencias.mockResolvedValue([{ ...preferencia('h-jugo', '09:00'), reminderEnabled: true, reminderMinutesBefore: 10, reminderMinutesList: [10] }]);
    raiz = await montar();
    const [interruptor] = raiz.root.findAll(n => n.type === Interruptor);
    expect(interruptor.props.valor).toBe(true);
    expect(textos(raiz)).toContain('Con alarma');
  });

  it('la pausa se hace desde el Horario: «Pausar este hábito» pide el plazo; el obligatorio no la ofrece', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00'), preferencia('h-clase', '14:59')]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    expect(textos(raiz)).toContain('Pausar este hábito');
    const [enlace] = raiz.root.findAll(n => typeof n.props.onPress === 'function' && n.findAll(x => (x.type as unknown) === 'Text' && x.props.children === 'Pausar este hábito').length > 0);
    await act(async () => { enlace.props.onPress(); });
    expect(textos(raiz)).toContain('Pausar «Jugo verde»');
    act(() => raiz?.unmount());
    raiz = await montar();
    await abrir(raiz, 'Clase diaria');
    expect(textos(raiz)).not.toContain('Pausar este hábito');
  });

  it('en pausa, el Horario lo dice encima de «Reactivar este hábito»: «Solo hoy» y «Hasta que yo lo reactive»', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    expect(textos(raiz)).not.toContain('En pausa');
    const tocarElTexto = async (texto: string) => {
      const [boton] = raiz!.root.findAll(n => typeof n.props.onPress === 'function' && n.findAll(x => (x.type as unknown) === 'Text' && x.props.children === texto).length > 0).slice(-1);
      await act(async () => { boton.props.onPress(); });
      await esperar();
    };
    const elegirPlazo = async (etiqueta: string) => {
      const [opcion] = raiz!.root.findAll(n => n.props.etiqueta === etiqueta && typeof n.props.alTocar === 'function');
      await act(async () => { opcion.props.alTocar(); });
      await esperar();
    };
    await tocarElTexto('Pausar este hábito');
    await elegirPlazo('Solo hoy');
    expect(textos(raiz)).toMatch(/En pausa por hoy, vuelve mañana \| Reactivar este hábito/);
    await tocarElTexto('Reactivar este hábito');
    expect(textos(raiz)).not.toContain('En pausa');
    await tocarElTexto('Pausar este hábito');
    await elegirPlazo('Hasta que yo lo reactive');
    expect(textos(raiz)).toMatch(/En pausa hasta que lo reactives \| Reactivar este hábito/);
  });

  it('tocar un día que no se puede cambiar dice por qué debajo de la fila, y elegir otro lo quita', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    const fila = () => mockFilaDias.mock.lastCall![0] as { onAlternarDia: (d: string) => void; alTocarBloqueado: (d: string) => void };
    const hoy = DIAS_DEL_PLAN[INDICE_DE_HOY];
    await act(async () => { fila().alTocarBloqueado(hoy); });
    expect(textos(raiz)).toMatch(/Hoy ya no se mueve: los (lunes|martes|miércoles|jueves|viernes|sábados|domingos) se cambian desde mañana\./);
    await act(async () => { fila().onAlternarDia(DIAS_DEL_PLAN[(INDICE_DE_HOY + 1) % 7]); });
    expect(textos(raiz)).not.toContain('Hoy ya no se mueve');
  });

  it('mientras carga ya se ve la lista con su hora, sin inventar «Sin alarma»; lo que se toca se abre al llegar los datos', async () => {
    let responder!: (p: PreferenciaHabitoApi[]) => void;
    mockPreferencias.mockReturnValue(new Promise(r => { responder = r; }));
    raiz = await montar();
    expect(textos(raiz)).toContain('Jugo verde');
    expect(textos(raiz)).toContain('09:00');
    expect(textos(raiz)).not.toContain('Sin alarma');
    const filas = tocablesQueContienen(raiz, n => (n.type as unknown) === 'Text' && n.props.children === 'Jugo verde');
    await act(async () => { filas[filas.length - 1].props.onPress(); });
    expect(textos(raiz)).not.toContain('Horario');
    await act(async () => { responder([preferencia('h-jugo', '10:30')]); });
    await esperar();
    expect(textos(raiz)).toContain('Horario');
    const [hora] = raiz.root.findAll(n => String(n.props.accessibilityLabel).startsWith('Hora 10:30'));
    expect(hora).toBeDefined();
  });

  it('un hábito admite tres avisos: con tres, los demás se apagan y se dice por qué; al quitar uno se puede sumar otro', async () => {
    mockPreferencias.mockResolvedValue([{ ...preferencia('h-jugo', '09:00'), reminderEnabled: true, reminderMinutesBefore: 30, reminderMinutesList: [30, 10, 0] }]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    const opcion = (texto: string) => raiz!.root.findAll(n => n.props.texto === texto && typeof n.props.onPress === 'function')[0];
    expect(textos(raiz)).toContain('Quita uno para poner otro.');
    expect(opcion('Otro').props.apagada).toBe(true);
    await act(async () => { opcion('Otro').props.onPress(); });
    expect(raiz.root.findAll(n => /^Aviso a las/.test(String(n.props.accessibilityLabel)) && typeof n.props.onPress === 'function' && n.props.accessibilityHint).length).toBeGreaterThan(0);
    expect(textos(raiz)).not.toContain('08:45');
    await act(async () => { opcion('10 min').props.onPress(); });
    expect(textos(raiz)).not.toContain('Quita uno para poner otro.');
    expect(opcion('Otro').props.apagada).toBe(false);
  });

  it('la fila se sigue tocando para abrir el editor', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    expect(textos(raiz)).toContain('Horario');
    // «Ahora:» solo se dice cuando la hora elegida difiere de la que rige.
    expect(textos(raiz)).not.toContain('Ahora:');
  });
});

/**
 * El interruptor de la fila escribe el aviso del hábito ENTERO (2026-12-21, D-373 del backend). La primera versión del rediseño reenviaba el horario
 * general: gastaba uno de los 3 hábitos por semana —la cuarta alarma daba error— y, con la hora de hoy, deshacía el cambio programado para mañana
 * (PLN-02). La segunda escribía los siete días y dejaba sin enterarse a Yo → Alarmas y a todo lo que mira el aviso general.
 */
describe('prender o apagar la alarma desde la lista', () => {
  const SEMANA = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  const conDias = (p: PreferenciaHabitoApi, avisos: number[], propio = false): PreferenciaHabitoApi => ({
    ...p,
    weekdays: SEMANA.map(weekday => ({
      weekday, triggerTime: p.triggerTime, active: true, reminderEnabled: avisos.length > 0, reminderMinutesList: avisos, customReminder: propio,
    })),
  });
  const encendida = (avisos: number[]) => ({ ...preferencia('h-jugo', '09:00'), reminderEnabled: true, reminderMinutesBefore: Math.max(...avisos), reminderMinutesList: avisos });
  const tocar = async (r: ReactTestRenderer) => {
    const [interruptor] = r.root.findAll(n => n.type === Interruptor);
    await act(async () => { interruptor.props.onCambiar(!interruptor.props.valor); });
    await esperar();
  };
  const interruptorDe = (r: ReactTestRenderer) => r.root.findAll(n => n.type === Interruptor)[0].props;

  it('prender: «A la hora» para todos los días en un solo pedido, sin mandar la hora (ni gastar cupo) y con la alarma del teléfono puesta', async () => {
    mockPreferencias.mockResolvedValue([conDias(preferencia('h-jugo', '09:00'), [])]);
    raiz = await montar();
    await tocar(raiz);
    expect(mockCambiarHorario).not.toHaveBeenCalled();
    expect(mockFijarAvisoDelHabito.mock.calls).toEqual([['h-jugo', [0], true]]);
    expect(interruptorDe(raiz)).toMatchObject({ valor: true, deshabilitado: false });
    expect(textos(raiz)).toContain('Con alarma');
    expect(mockProgramar).toHaveBeenCalledTimes(1);
    const [, habitoId, , hora, avisos] = mockProgramar.mock.calls[0] as [string, string, string, string, number[]];
    expect([habitoId, hora, avisos]).toEqual(['h-jugo', '09:00', [0]]);
    expect(mockAlerta).not.toHaveBeenCalled();
  });

  it('con un cambio de hora programado, prenderla no lo deshace: la alarma respeta su fecha', async () => {
    mockPreferencias.mockResolvedValue([
      conDias(preferencia('h-jugo', '09:00', { triggerTime: '09:30:00', limitTime: null, effectiveDate: '2026-12-22' }), []),
    ]);
    raiz = await montar();
    await tocar(raiz);
    expect(mockCambiarHorario).not.toHaveBeenCalled();
    expect(mockProgramarDiferido).toHaveBeenCalledTimes(1);
    expect(mockProgramarDiferido.mock.calls[0][3]).toEqual({ horaDeHoy: '09:00', horaNueva: '09:30', desde: '2026-12-22' });
  });

  it('apagar calla también el día que tenía un aviso propio', async () => {
    const p = conDias(encendida([10]), [10]);
    mockPreferencias.mockResolvedValue([{ ...p, weekdays: p.weekdays!.map(d => (d.weekday === 'SATURDAY' ? { ...d, reminderMinutesList: [30], customReminder: true } : d)) }]);
    raiz = await montar();
    await tocar(raiz);
    expect(mockFijarAvisoDelHabito.mock.calls).toEqual([['h-jugo', [], true]]);
    expect(textos(raiz)).toContain('Sin alarma');
    const [, , , , avisos, opciones] = mockProgramar.mock.calls[0] as [string, string, string, string, number[], { dias?: { avisos: number[] | null }[] }];
    expect(avisos).toEqual([]);
    expect((opciones.dias ?? []).every(d => d.avisos === null || d.avisos.length === 0)).toBe(true);
  });

  it('si falla, vuelve a lo que estaba, no toca la alarma del teléfono y dice el motivo', async () => {
    mockPreferencias.mockResolvedValue([conDias(encendida([0]), [0])]);
    mockFijarAvisoDelHabito.mockRejectedValueOnce(new Error('sin respuesta'));
    raiz = await montar();
    await tocar(raiz); // apagar
    expect(interruptorDe(raiz)).toMatchObject({ valor: true, deshabilitado: false });
    expect(textos(raiz)).toContain('Con alarma');
    expect(mockProgramar).not.toHaveBeenCalled();
    expect(mockAlerta.mock.calls[0][0]).toBe('No pudimos guardar la alarma');
  });

  it('mientras viaja no se abre su Horario ni se manda otra vez: la semana se leería a medio guardar', async () => {
    mockPreferencias.mockResolvedValue([conDias(preferencia('h-jugo', '09:00'), [])]);
    let terminar: () => void = () => undefined;
    mockFijarAvisoDelHabito.mockImplementationOnce(() => new Promise<void>(r => { terminar = r; }));
    raiz = await montar();
    const [interruptor] = raiz.root.findAll(n => n.type === Interruptor);
    await act(async () => { interruptor.props.onCambiar(true); });
    await abrir(raiz, 'Jugo verde');
    expect(textos(raiz)).not.toContain('Guardar desde mañana');
    await act(async () => { interruptor.props.onCambiar(false); });
    expect(mockFijarAvisoDelHabito).toHaveBeenCalledTimes(1);
    await act(async () => { terminar(); });
    await esperar();
    await abrir(raiz, 'Jugo verde');
    expect(textos(raiz)).toContain('Guardar desde mañana');
  });

  it('el Horario dice lo mismo que la fila, y guardar solo los avisos no manda la hora: no gasta uno de los 3 cambios de la semana', async () => {
    mockPreferencias.mockResolvedValue([conDias(preferencia('h-jugo', '09:00'), [])]);
    raiz = await montar();
    await tocar(raiz);
    mockFijarAvisoDelHabito.mockClear();
    await abrir(raiz, 'Jugo verde');
    const avisos = raiz.root.findAll(n => n.type === Interruptor && n.props.etiqueta === 'Avisos')[0];
    expect(avisos.props.valor).toBe(true);
    await act(async () => { avisos.props.onCambiar(false); });
    const [guardar] = raiz.root.findAll(n => n.props.label === 'Guardar desde mañana');
    await act(async () => { guardar.props.onPress(); });
    await esperar();
    expect(mockCambiarHorario).not.toHaveBeenCalled();
    expect(mockFijarAvisoDelHabito.mock.calls).toEqual([['h-jugo', [], true]]);
    expect(textos(raiz)).toContain('Sin alarma');
  });

  it('con un día distinto, el Horario dice cuál es y cambiar el aviso de los demás lo respeta', async () => {
    const p = conDias(encendida([10]), [10]);
    mockPreferencias.mockResolvedValue([{ ...p, weekdays: p.weekdays!.map(d => (d.weekday === 'SATURDAY' ? { ...d, reminderMinutesList: [30], customReminder: true } : d)) }]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    expect(textos(raiz)).toMatch(/El sáb tiene otro aviso/);
    await act(async () => { raiz!.root.findAll(n => n.props.etiqueta === 'Avisos' && typeof n.props.onCambiar === 'function')[0].props.onCambiar(false); });
    await act(async () => { raiz!.root.findAll(n => n.props.label === 'Guardar desde mañana')[0].props.onPress(); });
    await esperar();
    expect(mockFijarAvisoDelHabito.mock.calls).toEqual([['h-jugo', [], false]]);
  });

  it('con todos sus días apagados no hay dónde poner la alarma: abre su Horario, no se queda sin hacer nada', async () => {
    const p = conDias(preferencia('h-jugo', '09:00'), []);
    mockPreferencias.mockResolvedValue([{ ...p, weekdays: p.weekdays!.map(d => ({ ...d, active: false })) }]);
    raiz = await montar();
    await tocar(raiz);
    expect(mockFijarAvisoDelHabito).not.toHaveBeenCalled();
    expect(textos(raiz)).toContain('Horario');
  });
});

describe('guardar en el Horario', () => {
  const botonGuardar = (r: ReactTestRenderer) => r.root.findAll(n => typeof n.props.label === 'string' && /^(Guardar|Horario guardado)/.test(n.props.label))[0];

  it('sin tocar nada vuelve a la lista: no repite el pedido, que gastaría un cambio de la semana', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    await act(async () => { botonGuardar(raiz!).props.onPress(); });
    await esperar();
    expect(mockCambiarHorario).not.toHaveBeenCalled();
    expect(mockFijarAvisoDelHabito).not.toHaveBeenCalled();
    expect(textos(raiz)).toContain('Crear un hábito');
  });
});

describe('crear un hábito', () => {
  const nuevo = async (r: ReactTestRenderer, titulo: string, icono?: string) => {
    const boton = (etiqueta: string) => r.root.findAll(n => typeof n.props.onPress === 'function' && (n.props.label === etiqueta || n.props.accessibilityLabel === etiqueta))[0];
    await act(async () => { boton('Crear un hábito').props.onPress(); });
    const campo = r.root.findAll(n => n.props.accessibilityLabel === 'Nombre del hábito' && typeof n.props.onChangeText === 'function')[0];
    await act(async () => { campo.props.onChangeText(titulo); });
    if (icono) await act(async () => { boton(icono).props.onPress(); });
    await act(async () => { boton('Crear hábito').props.onPress(); });
    await esperar();
  };

  it('la pantalla queda abierta y avisa quién es, su hora, su dimensión y el primer día', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    const onHabitoCreado = jest.fn();
    raiz = await montar({ onHabitoCreado });
    await nuevo(raiz, 'Trotar', 'Kilómetros diarios');
    expect(mockCrearHabito).toHaveBeenCalledTimes(1);
    expect(mockCrearHabito.mock.calls[0][0]).toMatchObject({ title: 'Trotar', iconKey: 'WALKING', triggerTime: '06:00:00', activeWeekdays: undefined });
    expect(onHabitoCreado).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Trotar', hora: '06:00', dimension: 'CUERPO' }));
  });

  it('un dibujo que el servidor todavía no conoce no impide crear: se guarda con el más parecido', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    mockCrearHabito.mockRejectedValueOnce(new ApiError(409, 'La operacion entra en conflicto con datos que ya existen', null as never)).mockResolvedValueOnce({ id: 'h-nuevo' });
    raiz = await montar({ onHabitoCreado: jest.fn() });
    await nuevo(raiz, 'Madrugar', 'Despertar');
    expect(mockCrearHabito.mock.calls.map(c => (c[0] as { iconKey: string }).iconKey)).toEqual(['WAKE_UP', 'SLEEP']);
    expect(mockAlerta).not.toHaveBeenCalled();
  });

  it.each([[0, 'sin conexión'], [502, 'el servidor caído a medias']])('con un %i (%s) no se reintenta, podría crearse dos veces: se avisa', async estado => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    mockCrearHabito.mockRejectedValue(new ApiError(estado, 'No respondió', null as never));
    raiz = await montar({ onHabitoCreado: jest.fn() });
    await nuevo(raiz, 'Madrugar', 'Despertar');
    expect(mockCrearHabito).toHaveBeenCalledTimes(1);
    expect(mockAlerta.mock.calls[0][0]).toBe('No pudimos crear el hábito');
  });
});

describe('PLN-02: el editor avisa el cambio de hora que rige desde mañana', () => {
  /** La hora que recibe la fila de los siete días, si es la misma en todos. */
  const horasDeLosDias = () => {
    const { horarios } = mockFilaDias.mock.lastCall![0] as unknown as { horarios: Record<string, { hora?: string }> };
    return [...new Set(Object.values(horarios).map(d => d.hora))].join();
  };

  it('con un cambio ya guardado: dice la hora de hoy, la nueva y desde cuándo, y la rueda arranca en la nueva', async () => {
    mockPreferencias.mockResolvedValue([
      preferencia('h-jugo', '09:00', { triggerTime: '09:30:00', limitTime: null, effectiveDate: '2026-09-28' }),
    ]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');

    const todo = textos(raiz);
    expect(todo).toContain('Ahora: 09:00');
    // La franja «Desde el lunes 28…» se quitó (dueño, 2026-12-22): lo dicen «Ahora» y la hora nueva bajo cada día.
    expect(todo).not.toContain('Desde el');
    expect(horasDeLosDias()).toBe('09:30');
    expect(mockRueda).toHaveBeenLastCalledWith(expect.objectContaining({ horaInicial: 9, minutoInicial: 30 }));
  });

  it('sin cambio pendiente no agrega nada', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');

    expect(textos(raiz)).not.toContain('Desde el');
    expect(mockRueda).toHaveBeenLastCalledWith(expect.objectContaining({ horaInicial: 9, minutoInicial: 0 }));
  });

  it('recién guardado (se difiere a mañana): al volver a abrirlo lo dice igual', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    mockCambiarHorario.mockResolvedValue({ deferred: true, deferredEffectiveDate: '2026-09-28' });
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');

    await act(async () => {
      mockRueda.mock.lastCall![0].onCambiar(9, 30);
    });
    const [guardar] = raiz.root.findAll(n => n.props.label === 'Guardar desde mañana' && n.props.accessibilityLabel === 'Guardar desde mañana: 09:30 · todos los días');
    await act(async () => {
      guardar.props.onPress();
    });
    await esperar();
    expect(mockCambiarHorario).toHaveBeenCalledTimes(1);

    await abrir(raiz, 'Jugo verde');
    const todo = textos(raiz);
    expect(todo).toContain('Ahora: 09:00');
    // La franja «Desde el lunes 28…» se quitó (dueño, 2026-12-22): lo dicen «Ahora» y la hora nueva bajo cada día.
    expect(todo).not.toContain('Desde el');
    expect(horasDeLosDias()).toBe('09:30');
    expect(mockRueda).toHaveBeenLastCalledWith(expect.objectContaining({ horaInicial: 9, minutoInicial: 30 }));
  });
});

/**
 * E-408 (2026-09-28): la hoja abría un hábito sin recordatorio con «A la hora» YA MARCADO y guardaba
 * `recordatorio_activo = false`: lo que se veía no era lo que se guardaba. Visto dos veces con Jugo verde.
 *
 * Causas: (1) al abrir un hábito, las antelaciones quedaban las del hábito anterior hasta que llegaba la
 * lectura del teléfono, y esa lectura, al llegar tarde, pisaba lo que la persona ya había tocado; (2) con
 * días elegidos, la hoja mostraba el recordatorio pero guardar días lo ignoraba.
 */
describe('E-408: lo que se ve en el recordatorio es lo que se guarda', () => {
  const conAviso = (habitId: string, hora: string): PreferenciaHabitoApi => ({
    ...preferencia(habitId, hora), reminderEnabled: true, reminderMinutesBefore: 0,
  });
  const aLaHoraMarcado = (r: ReactTestRenderer): boolean => {
    const boton = r.root.findAll(n => typeof n.props.onPress === 'function'
      && typeof n.props.accessibilityLabel === 'string' && n.props.accessibilityLabel.startsWith('A la hora exacta'));
    return boton.length > 0 && boton[0].props.accessibilityState?.selected === true;
  };
  const volver = async (r: ReactTestRenderer) => {
    // La ‹ de la hoja (2026-10-05): un ícono con nombre para el lector de pantalla, sin texto.
    const [boton] = r.root.findAll(n => typeof n.props.onPress === 'function' && n.props.accessibilityLabel === 'Volver a la lista');
    await act(async () => { boton.props.onPress(); });
  };
  const guardar = async (r: ReactTestRenderer) => {
    const [boton] = r.root.findAll(n => typeof n.props.label === 'string' && n.props.label.startsWith('Guardar'));
    await act(async () => { boton.props.onPress(); });
    await esperar();
  };

  it('abrir un hábito sin recordatorio después de uno con «A la hora» no lo muestra marcado', async () => {
    mockPreferencias.mockResolvedValue([conAviso('h-jugo', '09:00'), preferencia('h-clase', '14:59')]);
    mockCambiarHorario.mockResolvedValue({ deferred: true, deferredEffectiveDate: '2026-09-29' });
    mockAntelacionesDe.mockImplementation(async (_u, id) => (id === 'h-jugo' ? [0] : new Promise<number[]>(() => {})));
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    expect(aLaHoraMarcado(raiz)).toBe(true);
    await volver(raiz);
    await abrir(raiz, 'Clase diaria');
    // La lectura del teléfono de Clase diaria todavía no llegó: manda lo que dice el servidor (nada).
    expect(aLaHoraMarcado(raiz)).toBe(false);
    // Y guardar así no le prende nada: no hay ningún cambio que mandar.
    await guardar(raiz);
    expect(mockFijarAvisoDelHabito).not.toHaveBeenCalled();
    expect(mockCambiarHorario).not.toHaveBeenCalled();
  });

  it('si la persona marca «A la hora» antes de que llegue la lectura del teléfono, no se lo pisa', async () => {
    let responder!: (v: number[]) => void;
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    mockCambiarHorario.mockResolvedValue({ deferred: true, deferredEffectiveDate: '2026-09-29' });
    mockAntelacionesDe.mockImplementation(() => new Promise<number[]>(r => { responder = r; }));
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    await prenderAvisos(raiz);
    await abrirRuedaYAvisos(raiz);
    await act(async () => { responder([]); });
    await esperar();
    expect(aLaHoraMarcado(raiz)).toBe(true);
    await guardar(raiz);
    expect(mockFijarAvisoDelHabito.mock.calls).toEqual([['h-jugo', [0], false]]);
  });

  it('con días elegidos no se ofrece un recordatorio que guardar días no guarda', async () => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    const avisos = () => raiz!.root.findAll(n => n.type === Interruptor && n.props.etiqueta === 'Avisos');
    expect(avisos()).toHaveLength(1);
    await act(async () => { mockFilaDias.mock.lastCall![0].onAlternarDia('VIE'); });
    expect(avisos()).toHaveLength(0);
    expect(textos(raiz)).toContain('El recordatorio se elige sin días marcados');
  });
});

/**
 * 2026-10-31 (alarmas silenciosas): guardar un recordatorio ya NO ofrece la guía de la marca («Un ajuste para tus alarmas»,
 * spec 007, FR-021, retirada por decisión del dueño). Lo que sigue igual es el pedido del permiso de alarmas exactas.
 */
describe('guardar un recordatorio: sin guía de la marca, con el permiso de alarmas exactas como siempre', () => {
  const alternarALaHora = (r: ReactTestRenderer) => prenderAvisos(r);
  const guardar = async (r: ReactTestRenderer) => {
    const [boton] = r.root.findAll(n => typeof n.props.label === 'string' && n.props.label.startsWith('Guardar'));
    await act(async () => { boton.props.onPress(); });
    await esperar();
  };

  beforeEach(() => {
    mockPreferencias.mockResolvedValue([preferencia('h-jugo', '09:00')]);
    mockCambiarHorario.mockResolvedValue({ deferred: true, deferredEffectiveDate: '2026-09-29' });
  });

  it('al guardar un hábito CON recordatorio, solo se guarda: ningún diálogo ni hoja de guía', async () => {
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    await alternarALaHora(raiz);
    await guardar(raiz);
    expect(mockFijarAvisoDelHabito).toHaveBeenCalledTimes(1);
    expect(mockAlerta).not.toHaveBeenCalled();
  });

  it('la hoja de Planificar ya no conoce la guía preventiva', () => {
    const fuente = fs.readFileSync(path.join(__dirname, '../PlanificarDimensionModal.tsx'), 'utf8');
    expect(fuente).not.toMatch(/guiaPreventiva|ofrecerLaGuiaPreventiva|pidioElPermiso/);
  });

  it('si ese mismo guardado ya pide el permiso de alarmas exactas, no se le suma otra hoja encima', async () => {
    mockPedirPermisoExacto.mockResolvedValue(true);
    raiz = await montar();
    await abrir(raiz, 'Jugo verde');
    await alternarALaHora(raiz);
    await guardar(raiz);
    expect(mockAlerta).toHaveBeenCalledWith('Listo', expect.any(String));
  });
});
