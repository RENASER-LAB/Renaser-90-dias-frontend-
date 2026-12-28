/**
 * Antes de la hora, un recordatorio; a la hora, la alarma (dueño, 2026-12-28): quien eligió solo «30 min antes» tiene además la
 * alarma a su hora, y cumplir antes —con o sin señal— calla las dos por hoy. La puesta al día rehace UNA vez las alarmas puestas
 * antes de esa regla y después no toca nada.
 *
 * Las pruebas corren en `America/Lima` (jest.config.js) y con el reloj en el martes 20/10/2026.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

type Pedido = {
  identifier?: string;
  content: { title?: string | null; body?: string | null; data?: Record<string, unknown>; sound?: unknown };
  trigger: Record<string, unknown>;
};
type Programada = Pedido & { identifier: string };

const mockLista = new Map<string, Programada>();
const mockEstado = { siguiente: 1, permiso: true };

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: mockEstado.permiso, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: mockEstado.permiso })),
  setNotificationChannelAsync: jest.fn(async () => null),
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date' },
  scheduleNotificationAsync: jest.fn(async (p: Pedido) => {
    const identifier = p.identifier ?? `uuid-${String(mockEstado.siguiente++).padStart(3, '0')}`;
    const t = p.trigger;
    // Como la librería de verdad: una alarma de fecha vuelve con su instante en `value`.
    const trigger = t.type === 'date'
      ? { type: 'date', value: t.date instanceof Date ? t.date.getTime() : t.date, channelId: t.channelId }
      : { ...t };
    mockLista.set(identifier, { ...p, identifier, trigger });
    return identifier;
  }),
  cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
    mockLista.delete(id);
  }),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {
    mockLista.clear();
  }),
  getAllScheduledNotificationsAsync: jest.fn(async () => [...mockLista.values()]),
}));

import * as Notificaciones from 'expo-notifications';

import { guardarPreferenciasDeAlarmas } from '../../../alarmas/preferenciasDeAlarmas';
import type { DiaDelHabitoApi, PreferenciaHabitoApi } from '../../types/habits.types';
import * as recordatorios from '../recordatoriosDeHabito';
import * as repeticiones from '../repeticiones';
import { diasPropiosDe } from '../utils/alarmasPorDia';

const USUARIO = 'u-1';
const HABITO = 'h-gym';
const NOMBRES = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const fecha = (d: number, h = 0, mi = 0) => new Date(2026, 9, d, h, mi, 0, 0);

/** Solo se finge `Date`: las promesas de AsyncStorage necesitan los temporizadores reales. */
function ponerElReloj(ahora: Date) {
  jest.useFakeTimers({
    now: ahora,
    doNotFake: [
      'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate',
      'nextTick', 'queueMicrotask', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame',
      'requestIdleCallback', 'cancelIdleCallback', 'hrtime',
    ],
  });
}

const preferencia = (p: Partial<PreferenciaHabitoApi> = {}): PreferenciaHabitoApi => ({
  habitId: HABITO, title: 'Gimnasio', triggerTime: '07:00:00', limitTime: null, customized: true,
  reminderEnabled: true, reminderMinutesBefore: 30, reminderMinutesList: [30], pendingChange: null, ...p,
});
const semana = (): DiaDelHabitoApi[] => NOMBRES.map(weekday => ({
  weekday, triggerTime: weekday === 'THURSDAY' ? '09:00:00' : '07:00:00', active: true, reminderEnabled: true,
  reminderMinutesList: [30], customTime: weekday === 'THURSDAY', customReminder: false, customAlarm: false,
}));

const programar = () => Notificaciones.scheduleNotificationAsync as unknown as jest.Mock;
const cancelar = () => Notificaciones.cancelScheduledNotificationAsync as unknown as jest.Mock;
const alarmas = () => [...mockLista.values()];
const canal = (a: Programada) => a.trigger.channelId as string;

/** Lo que suena un día concreto de octubre, como «HH:mm título», contando diarias, semanales y de fecha. */
function loQueSuena(dia: number, desde: Date = fecha(dia)): string[] {
  const dos = (n: number) => String(n).padStart(2, '0');
  return alarmas()
    .flatMap(a => {
      const t = a.trigger as { type: string; hour?: number; minute?: number; weekday?: number; value?: number };
      const cuando = t.type === 'date' ? new Date(t.value as number) : fecha(dia, t.hour, t.minute);
      if (cuando.getDate() !== dia || cuando.getTime() <= desde.getTime()) return [];
      if (t.type === 'weekly' && t.weekday !== fecha(dia).getDay() + 1) return [];
      return [`${dos(cuando.getHours())}:${dos(cuando.getMinutes())} ${a.content.title}`];
    })
    .sort();
}

beforeEach(async () => {
  mockLista.clear();
  mockEstado.siguiente = 1;
  mockEstado.permiso = true;
  programar().mockClear();
  cancelar().mockClear();
  await AsyncStorage.clear();
  await guardarPreferenciasDeAlarmas(USUARIO, { eventosActivas: true, sonido: 'sistema' });
  // La pantalla de la alarma y los canales son de Android.
  jest.replaceProperty(Platform, 'OS', 'android');
  ponerElReloj(fecha(20, 5, 0));
});
afterEach(() => {
  jest.useRealTimers();
});

describe('el recordatorio de antes y la alarma de la hora', () => {
  // spec 062 FR-030
  it('con solo «30 min antes»: un recordatorio con el nombre, sin pantalla y por su canal; a la hora, la alarma con pantalla', async () => {
    await recordatorios.programar(USUARIO, HABITO, 'Gimnasio', '07:00', [30]);
    expect(loQueSuena(20)).toEqual(['06:30 En 30 min: Gimnasio', '07:00 Gimnasio']);
    const antes = alarmas().find(a => a.content.title === 'En 30 min: Gimnasio')!;
    const aLaHora = alarmas().find(a => a.content.title === 'Gimnasio')!;
    expect(antes.content.data).not.toHaveProperty('pantalla');
    expect(canal(antes)).toBe('aviso-previo-vib');
    expect(aLaHora.content.data?.pantalla).toMatchObject({ nombre: 'Gimnasio', claves: ['habito:h-gym'] });
    expect(canal(aLaHora)).toBe('recordatorios-habitos-vib');
    // Lo guardado sigue siendo solo lo que la persona eligió.
    expect(await recordatorios.antelacionesDe(USUARIO, HABITO)).toEqual([30]);
  });

  // spec 062 FR-030
  it('sin ningún aviso elegido no se agrega la alarma de la hora', async () => {
    await recordatorios.programar(USUARIO, HABITO, 'Gimnasio', '07:00', []);
    expect(alarmas()).toEqual([]);
  });
});

describe('cumplido antes de la hora, hoy no queda ni recordatorio ni alarma', () => {
  const sinSenal = async (): Promise<PreferenciaHabitoApi[]> => {
    throw new Error('sin red');
  };
  // spec 062 FR-031
  it.each([
    ['con señal', 'antes del recordatorio', fecha(20, 6, 0), async () => [preferencia()]],
    ['con señal', 'entre el recordatorio y la hora', fecha(20, 6, 40), async () => [preferencia()]],
    ['sin señal', 'antes del recordatorio', fecha(20, 6, 0), sinSenal],
    ['sin señal', 'entre el recordatorio y la hora', fecha(20, 6, 40), sinSenal],
  ])('%s, %s: mañana suenan los dos', async (_senal, _cuando, ahora, preferencias) => {
    await recordatorios.programar(USUARIO, HABITO, 'Gimnasio', '07:00', [30]);
    ponerElReloj(ahora);
    await repeticiones.alCumplirElHabito(USUARIO, HABITO, { ahora, preferencias });
    expect(loQueSuena(20, ahora)).toEqual([]);
    expect(loQueSuena(21)).toEqual(['06:30 En 30 min: Gimnasio', '07:00 Gimnasio']);
  });

  // spec 062 FR-031: el cambio de hora ya rige, pero su fecha seguía anotada y dejaba sonando la alarma.
  it('sin señal, con un cambio de hora que ya empezó a regir: también se calla, y mañana abre su dimensión', async () => {
    await recordatorios.programarConCambioDiferido(USUARIO, HABITO, 'Gimnasio', { horaDeHoy: '08:00', horaNueva: '07:00', desde: '2026-10-19' }, [30], {
      ahora: fecha(18, 20, 0), dimension: 'CUERPO',
    });
    const ahora = fecha(20, 6, 0);
    ponerElReloj(ahora);
    await repeticiones.alCumplirElHabito(USUARIO, HABITO, { ahora, preferencias: sinSenal });
    expect(loQueSuena(20, ahora)).toEqual([]);
    expect(loQueSuena(21)).toEqual(['06:30 En 30 min: Gimnasio', '07:00 Gimnasio']);
    expect(new Set(alarmas().map(x => x.content.data?.route))).toEqual(new Set([`/habitos/${HABITO}?dimension=BODY`]));
  });

  // spec 062 FR-031
  it('un hábito con días distintos, cumplido sin señal: también se calla hoy y mañana suena', async () => {
    await recordatorios.programar(USUARIO, HABITO, 'Gimnasio', '07:00', [30], { dias: diasPropiosDe(semana()) });
    const ahora = fecha(20, 6, 0);
    ponerElReloj(ahora);
    await repeticiones.alCumplirElHabito(USUARIO, HABITO, { ahora, preferencias: sinSenal });
    expect(loQueSuena(20, ahora)).toEqual([]);
    expect(loQueSuena(21)).toEqual(['06:30 En 30 min: Gimnasio', '07:00 Gimnasio']);
  });
});

describe('la puesta al día converge', () => {
  /** El teléfono como lo dejaba la versión anterior: solo el aviso de antes y sin la marca de que ya tiene el de la hora. */
  async function comoAntesDeLaRegla(): Promise<void> {
    for (const a of alarmas()) if (!a.content.title?.startsWith('En ')) mockLista.delete(a.identifier);
    await AsyncStorage.setItem(`renaser.habitos.recordatorio.${USUARIO}.${HABITO}`, JSON.stringify(alarmas().map(a => a.identifier)));
    const clave = `renaser.habitos.hora.${USUARIO}.${HABITO}`;
    const { aLaHora, ...anotada } = JSON.parse((await AsyncStorage.getItem(clave)) as string);
    await AsyncStorage.setItem(clave, JSON.stringify(anotada));
  }

  async function laSegundaNoTocaNada(p: PreferenciaHabitoApi, ahora: Date): Promise<void> {
    programar().mockClear();
    cancelar().mockClear();
    expect(await recordatorios.ajustarRecordatoriosAlServidor(USUARIO, [p], { ahora })).toBe(0);
    expect(programar()).not.toHaveBeenCalled();
    expect(cancelar()).not.toHaveBeenCalled();
  }

  // spec 062 FR-030
  it('una alarma puesta antes de la regla se rehace una vez con la de la hora, y la segunda corrida no toca nada', async () => {
    await recordatorios.programar(USUARIO, HABITO, 'Gimnasio', '07:00', [30]);
    await comoAntesDeLaRegla();
    expect(loQueSuena(20)).toEqual(['06:30 En 30 min: Gimnasio']);

    expect(await recordatorios.ajustarRecordatoriosAlServidor(USUARIO, [preferencia()])).toBe(1);
    expect(loQueSuena(20)).toEqual(['06:30 En 30 min: Gimnasio', '07:00 Gimnasio']);
    expect(alarmas()).toHaveLength(2);
    await laSegundaNoTocaNada(preferencia(), fecha(20, 5, 0));
  });

  it('con un cambio de hora pendiente, la segunda corrida no toca nada', async () => {
    const p = preferencia({ pendingChange: { triggerTime: '10:00:00', limitTime: null, effectiveDate: '2026-10-22' } });
    await recordatorios.ajustarRecordatoriosAlServidor(USUARIO, [p]);
    await laSegundaNoTocaNada(p, fecha(20, 5, 0));
  });

  it('con el hábito cumplido hoy, la segunda corrida no toca nada', async () => {
    await recordatorios.programar(USUARIO, HABITO, 'Gimnasio', '07:00', [30]);
    ponerElReloj(fecha(20, 6, 0));
    await repeticiones.alCumplirElHabito(USUARIO, HABITO, { ahora: fecha(20, 6, 0), preferencias: async () => [preferencia()] });
    await laSegundaNoTocaNada(preferencia(), fecha(20, 6, 0));
  });

  it('con días distintos, la segunda corrida no toca nada', async () => {
    await recordatorios.ajustarRecordatoriosAlServidor(USUARIO, [preferencia({ weekdays: semana() })]);
    await laSegundaNoTocaNada(preferencia({ weekdays: semana() }), fecha(20, 5, 0));
  });
});
