/**
 * Issue #341: en iPhone, cambiar el tono no reescribía las alarmas ya programadas. iOS devuelve una diaria como «calendario» y una de fecha como «dentro
 * de N segundos», y el plan de cambio salía vacío. Contra el código anterior falla. Sin iPhone para probarlo: la forma de lo que devuelve sale de
 * `NotificationRecords.swift` de `expo-notifications` 57.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

type Pedido = { identifier?: string; content: Record<string, unknown>; trigger: Record<string, unknown> };
const mockSistema = new Map<string, Pedido>();

/** Como `NotificationTriggerRecord`: nunca `daily`, `weekly` ni `date`. */
function mockComoLoDevuelveIos({ type, hour, minute, weekday }: Record<string, unknown>) {
  if (type === 'date') return { type: 'timeInterval', repeats: false, seconds: 3600 };
  return { type: 'calendar', repeats: true, dateComponents: { calendar: null, isLeapMonth: false, hour, minute, ...(type === 'weekly' ? { weekday } : {}) } };
}

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date' },
  scheduleNotificationAsync: jest.fn(async (pedido: Pedido) => {
    const id = pedido.identifier ?? `alarma-${mockSistema.size}`;
    mockSistema.set(id, { ...pedido, identifier: id });
    return id;
  }),
  getAllScheduledNotificationsAsync: jest.fn(async () =>
    [...mockSistema.values()].map(p => ({
      identifier: p.identifier,
      content: { ...p.content, sound: typeof p.content.sound === 'string' ? 'custom' : p.content.sound ? 'default' : null },
      trigger: mockComoLoDevuelveIos(p.trigger),
    }))),
  cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
    mockSistema.delete(id);
  }),
}));

import * as recordatorios from '../../habits/notificaciones/recordatoriosDeHabito';
import { renombreDeHabitoLocal } from '../../habits/storage/renombreDeHabito';
import { cambiarSonidoDeLasProgramadas, cambiarSonidoDeUnHabito, ponerLosTonosEnIphoneUnaVez } from '../cambioDeSonido';
import { CLAVE_DE_LA_LIBRETA, conElDisparadorPedido, leerLibreta } from '../pantalla/iphone/pedidosDeIos';
import { usarModuloDeAlarmKit } from '../pantalla/iphone/moduloDeAlarmKit';
import { ponerLosNombresEnLosAvisos } from '../nombresEnLosAvisos';
import { canalDeAlarma } from '../sonidoDeAlarma';

const U = 'u-1';
const GYM = 'h-gym';
const sonidos = () => [...mockSistema.values()].map(p => p.content.sound);

beforeEach(async () => {
  mockSistema.clear();
  await AsyncStorage.clear();
  jest.replaceProperty(Platform, 'OS', 'ios');
  usarModuloDeAlarmKit(null);
});
afterEach(() => usarModuloDeAlarmKit(undefined));

describe('cambiar el tono en iPhone', () => {
  it('reescribe la diaria ya programada: el tono nuevo, la misma hora y el mismo identificador', async () => {
    await recordatorios.programar(U, GYM, 'Gimnasio', '07:00', [10, 0]);
    const antes = [...mockSistema.keys()];
    expect(await cambiarSonidoDeUnHabito(U, GYM, 'alertar-imparable')).toBe(2);
    expect([...mockSistema.keys()]).toEqual(antes);
    // El de 10 min antes es un recordatorio y se queda con la campana corta; el tono es de la alarma de la hora.
    expect(sonidos()).toEqual(['campana_renaser.wav', 'alertar_imparable.caf']);
    expect([...mockSistema.values()].map(p => [p.trigger.type, p.trigger.hour, p.trigger.minute])).toEqual([['daily', 6, 50], ['daily', 7, 0]]);
  });

  it('una programada antes de que se anotara también, si se repite', async () => {
    await recordatorios.programar(U, GYM, 'Gimnasio', '07:00', [0]);
    await AsyncStorage.removeItem(CLAVE_DE_LA_LIBRETA);
    expect(await cambiarSonidoDeUnHabito(U, GYM, 'alertar-arranque')).toBe(1);
    expect(sonidos()).toEqual(['alertar_arranque.caf']);
  });

  it('una de fecha conserva su instante, por lo anotado o por lo que sabe quien llama; si no se sabe, no se toca', async () => {
    const N = recordatorios.cargarNotificaciones()!;
    const cuando = Date.now() + 86_400_000;
    const canal = canalDeAlarma('objetivos', 'alertar-imparable');
    const pedir = () => N.scheduleNotificationAsync({ identifier: 'f', content: { title: 'Caminar', sound: 'viejo.caf' }, trigger: { type: 'date', date: cuando } } as never);
    await pedir();
    expect(await cambiarSonidoDeLasProgramadas(['f'], canal)).toBe(1);
    expect(mockSistema.get('f')).toMatchObject({ content: { sound: 'alertar_imparable.caf' }, trigger: { type: 'date', date: cuando } });

    await pedir();
    await AsyncStorage.removeItem(CLAVE_DE_LA_LIBRETA);
    expect(await cambiarSonidoDeLasProgramadas(['f'], canal)).toBe(0);
    expect(await cambiarSonidoDeLasProgramadas(['f'], canal, Date.now(), new Map([['f', cuando]]))).toBe(1);
    expect(mockSistema.get('f')?.trigger).toMatchObject({ type: 'date', date: cuando });
  });

  it('al actualizar, lo viejo pasa a su tono una sola vez', async () => {
    await recordatorios.programar(U, GYM, 'Gimnasio', '07:00', [0]);
    for (const p of mockSistema.values()) p.content = { ...p.content, sound: 'alertar_nuevo_dia.mp3' };
    expect(await ponerLosTonosEnIphoneUnaVez(U)).toBe(true);
    expect(sonidos()).toEqual(['alertar_nuevo_dia.caf']);
    expect(await ponerLosTonosEnIphoneUnaVez(U)).toBe(false);
  });

  it('al renombrar un hábito, su aviso ya programado dice el nombre nuevo (issue #344)', async () => {
    await recordatorios.programar(U, GYM, 'GIMNASIO', '07:00', [0]);
    await renombreDeHabitoLocal.guardarTitulo(U, GYM, 'Pesas');
    expect(await ponerLosNombresEnLosAvisos(U, new Map())).toBe(1);
    expect([...mockSistema.values()].map(p => p.content.title)).toEqual(['Pesas']);
  });

  it('las de fecha que ya sonaron salen de la libreta', async () => {
    const N = recordatorios.cargarNotificaciones()!;
    const pedir = (identifier: string, date: number) =>
      N.scheduleNotificationAsync({ identifier, content: { title: 'x' }, trigger: { type: 'date', date } } as never);
    await pedir('vieja', Date.now() - 1000);
    await pedir('nueva', Date.now() + 60_000);
    expect(Object.keys((await leerLibreta()).pedidos)).toEqual(['nueva']);
  });

  it('en Android la lista no se toca', async () => {
    const lista = [{ identifier: 'a', trigger: { type: 'daily', hour: 7, minute: 0, channelId: 'c' } }];
    expect(await conElDisparadorPedido(lista, new Map(), 'android')).toBe(lista);
    expect(await ponerLosTonosEnIphoneUnaVez(U, Date.now(), 'android')).toBe(false);
  });
});
