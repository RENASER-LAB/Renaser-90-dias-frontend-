/**
 * Issue #344: el aviso de un hábito del catálogo salía en mayúsculas («JUGO VERDE») y el de uno renombrado, con el nombre viejo. Contra el código
 * anterior falla: `contenidoDelAviso` usaba el título tal como lo manda el catálogo.
 */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

type Pedido = { identifier?: string; content: Record<string, unknown>; trigger: Record<string, unknown> };
const mockSistema = new Map<string, Pedido>();

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  setNotificationChannelAsync: jest.fn(async () => null),
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date' },
  scheduleNotificationAsync: jest.fn(async (pedido: Pedido) => {
    const id = pedido.identifier ?? `alarma-${mockSistema.size}`;
    mockSistema.set(id, { ...pedido, identifier: id });
    return id;
  }),
  getAllScheduledNotificationsAsync: jest.fn(async () => [...mockSistema.values()]),
  cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
    mockSistema.delete(id);
  }),
}));

import * as recordatorios from '../../habits/notificaciones/recordatoriosDeHabito';
import { renombreDeHabitoLocal } from '../../habits/storage/renombreDeHabito';
import { planDeNombres, ponerLosNombresEnLosAvisos } from '../nombresEnLosAvisos';
import type { AlarmaProgramada } from '../rearmarAlarmas';

const U = 'u-1';
const JUGO = 'h-jugo';
const titulos = () => [...mockSistema.values()].map(p => p.content.title);

beforeEach(async () => {
  mockSistema.clear();
  await AsyncStorage.clear();
  jest.replaceProperty(Platform, 'OS', 'android');
});

describe('el nombre del hábito en sus avisos', () => {
  it('se lee como en la app aunque el catálogo lo mande en mayúsculas, también con «En N min»', async () => {
    await recordatorios.programar(U, JUGO, 'JUGO VERDE', '09:00', [10, 0]);
    expect(titulos()).toEqual(['En 10 min: Jugo verde', 'Jugo verde']);
  });

  it('un hábito renombrado sale con el nombre que le puso la persona', async () => {
    await renombreDeHabitoLocal.guardarTitulo(U, JUGO, 'Jugo suave');
    await recordatorios.programar(U, JUGO, 'JUGO VERDE', '09:00', [0]);
    expect(titulos()).toEqual(['Jugo suave']);
  });

  it('al renombrar, los ya programados cambian de nombre y conservan su hora y su canal', async () => {
    await recordatorios.programar(U, JUGO, 'JUGO VERDE', '09:00', [10, 0]);
    const antes = [...mockSistema.values()].map(p => [p.identifier, p.trigger]);
    await renombreDeHabitoLocal.guardarTitulo(U, JUGO, 'Jugo suave');
    expect(await ponerLosNombresEnLosAvisos(U, new Map())).toBe(2);
    expect(titulos()).toEqual(['En 10 min: Jugo suave', 'Jugo suave']);
    expect([...mockSistema.values()].map(p => [p.identifier, p.trigger])).toEqual(antes);
  });

  it('los de una versión anterior se corrigen una vez y después no se tocan', async () => {
    await recordatorios.programar(U, JUGO, 'JUGO VERDE', '09:00', [0]);
    for (const p of mockSistema.values()) p.content = { ...p.content, title: 'JUGO VERDE' };
    const catalogo = new Map([[JUGO, 'JUGO VERDE']]);
    expect(await ponerLosNombresEnLosAvisos(U, catalogo)).toBe(1);
    expect(titulos()).toEqual(['Jugo verde']);
    expect(await ponerLosNombresEnLosAvisos(U, catalogo)).toBe(0);
  });

  it('al quitarle el nombre propio vuelve el del catálogo', async () => {
    await renombreDeHabitoLocal.guardarTitulo(U, JUGO, 'Jugo suave');
    await recordatorios.programar(U, JUGO, 'JUGO VERDE', '09:00', [0]);
    await renombreDeHabitoLocal.borrarTitulo(U, JUGO);
    await ponerLosNombresEnLosAvisos(U, new Map([[JUGO, 'JUGO VERDE']]));
    expect(titulos()).toEqual(['Jugo verde']);
  });

  it('en un aviso agrupado corrige su texto propio, no el del grupo', () => {
    const grupo = { title: '2 hábitos', body: 'b', data: { avisoOriginal: { title: 'En 5 min: JUGO VERDE', body: 'x' } } };
    const [pedido] = planDeNombres(
      [{ identifier: 'a', content: grupo, trigger: { type: 'daily', hour: 9, minute: 0, channelId: 'c' } } as AlarmaProgramada],
      new Map([['a', 'Jugo verde']]),
      Date.now(),
    );
    expect(pedido.content).toMatchObject({ title: '2 hábitos', data: { avisoOriginal: { title: 'En 5 min: Jugo verde', body: 'x' } } });
  });
});
