/**
 * El tono de fábrica (decisión del dueño del 2026-12-23): quien nunca eligió un tono suena con «Nuevo día», en hábitos, acciones de los
 * objetivos y eventos; y lo que ya tenía programado con «El del teléfono» pasa a «Nuevo día» al abrir la app.
 */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// La lectura del servidor falla: así la puesta al día no retira ni arma nada y solo actúa sobre lo ya programado.
jest.mock('../../habits/api/habitsApi', () => ({
  obtenerPreferencias: jest.fn(async () => {
    throw new Error('sin red');
  }),
}));

type Pedido = { identifier?: string; content: Record<string, unknown>; trigger: Record<string, unknown> };

/** Lo programado, por id, como el store de la librería. */
const mockSistema = new Map<string, Pedido>();
const mockEstado = { siguienteId: 1 };

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  setNotificationChannelAsync: jest.fn(async () => null),
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date' },
  scheduleNotificationAsync: jest.fn(async (pedido: Pedido) => {
    const id = pedido.identifier ?? `alarma-${mockEstado.siguienteId++}`;
    mockSistema.set(id, { ...pedido, identifier: id });
    return id;
  }),
  // Como la librería en Android: un disparador de fecha vuelve con el instante en `value`, y el sonido como 'default' o 'custom'.
  getAllScheduledNotificationsAsync: jest.fn(async () =>
    [...mockSistema.values()].map(p => {
      const { date, ...resto } = p.trigger;
      const sonido = p.content.sound === true ? 'default' : typeof p.content.sound === 'string' ? 'custom' : null;
      return {
        identifier: p.identifier,
        content: { ...p.content, sound: sonido },
        trigger: date === undefined ? p.trigger : { ...resto, value: Number(date) },
      };
    })),
  cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
    mockSistema.delete(id);
  }),
}));

import type { Ocurrencia } from '../../eventos/types/eventos.types';
import { programarAlarmaDeEvento } from '../../eventos/notificaciones/alarmasDeEventos';
import * as recordatorios from '../../habits/notificaciones/recordatoriosDeHabito';
import type { RocaDiariaApi } from '../../objetivos/types/objetivos.types';
import {
  guardarPreferenciasDeAcciones,
  PREFERENCIAS_DE_ACCIONES_POR_DEFECTO,
  sincronizarAlarmasDeAcciones,
} from '../../objetivos/notificaciones/recordatoriosDeAcciones';
import { olvidarUltimaPuestaAlDia, ponerAlDiaLasAlarmas } from '../ponerAlDiaLasAlarmas';
import { guardarPreferenciasDeAlarmas } from '../preferenciasDeAlarmas';

const USUARIO = 'u-1';
/** Dentro de dos días, para que las alarmas de fecha sigan en el futuro. */
const DIA = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
const INICIO = Date.UTC(DIA.getUTCFullYear(), DIA.getUTCMonth(), DIA.getUTCDate(), 20, 0);

const EVENTO = {
  evento: { id: 'e-1' },
  titulo: 'Clase',
  inicioOcurrencia: new Date(INICIO).toISOString(),
  iniciaEn: new Date(INICIO).toISOString(),
  asistencia: 'GOING',
} as unknown as Ocurrencia;

const ACCION = {
  id: 'r1',
  fecha: new Date(INICIO).toISOString().slice(0, 10),
  posicion: 1,
  titulo: 'Llamar a tres clientes',
  horaInicio: '12:00:00',
  completada: false,
  bloqueada: false,
  acciones: [],
} as unknown as RocaDiariaApi;

const combinacion = (vibracion: boolean) => ({ sonido: true, vibracion, voz: false, repetir: false });

async function programarLasTres(vibracion: boolean): Promise<void> {
  await recordatorios.programar(USUARIO, 'h-leer', 'Leer', '21:30', [0], { alarma: combinacion(vibracion) });
  await guardarPreferenciasDeAcciones(USUARIO, {
    ...PREFERENCIAS_DE_ACCIONES_POR_DEFECTO,
    antelaciones: [0],
    alarma: combinacion(vibracion),
  });
  await sincronizarAlarmasDeAcciones(USUARIO, [ACCION], { zona: 'America/Lima' });
  await programarAlarmaDeEvento(USUARIO, EVENTO);
}

/** Canal y archivo de cada alarma programada, sin repetidos y en orden. */
function canales(): string[] {
  return [...new Set([...mockSistema.values()].map(p => `${String(p.trigger.channelId)} · ${String(p.content.sound)}`))].sort();
}

/** Cuándo suena cada alarma, por id. La fecha, en ms: el rearmado la vuelve a pedir como número. */
function horas(): [string | undefined, Record<string, unknown>][] {
  return [...mockSistema.values()].map(({ identifier, trigger: { channelId: _canal, date, ...cuando } }) => [
    identifier,
    date === undefined ? cuando : { ...cuando, date: Number(date) },
  ]);
}

const abrirLaApp = () => {
  olvidarUltimaPuestaAlDia();
  return ponerAlDiaLasAlarmas(USUARIO);
};

beforeEach(async () => {
  // Teléfono Android (canales y MP3).
  jest.replaceProperty(Platform, 'OS', 'android');
  mockSistema.clear();
  mockEstado.siguienteId = 1;
  await AsyncStorage.clear();
});

describe('sin tono elegido', () => {
  // spec 062 FR-025
  it.each([
    [true, '-vib'],
    [false, '-sinvib'],
  ])('hábito, acción y evento salen por el canal de «Nuevo día» (vibración: %s)', async (vibracion, sufijo) => {
    await programarLasTres(vibracion);
    expect(canales()).toEqual(
      [
        // Los eventos no tienen «Cómo suena»: su canal no lleva sufijo de vibración.
        'recordatorios-eventos-alertar-nuevo-dia · alertar_nuevo_dia.mp3',
        `recordatorios-habitos-alertar-nuevo-dia${sufijo} · alertar_nuevo_dia.mp3`,
        `recordatorios-objetivos-alertar-nuevo-dia${sufijo} · alertar_nuevo_dia.mp3`,
      ].sort(),
    );
  });
});

describe('lo que ya estaba programado con «El del teléfono», al abrir la app', () => {
  /** Deja las tres como las dejaba la versión anterior y después borra la elección: es quien nunca eligió. */
  async function comoLasDejabaLaVersionAnterior(): Promise<void> {
    await guardarPreferenciasDeAlarmas(USUARIO, { eventosActivas: true, sonido: 'sistema' });
    await programarLasTres(true);
    expect(canales()).toEqual([
      'recordatorios-eventos · true',
      'recordatorios-habitos-vib · true',
      'recordatorios-objetivos-vib · true',
    ]);
  }

  // spec 062 FR-025
  it('quien nunca eligió pasa a «Nuevo día», con los mismos ids y las mismas horas', async () => {
    await comoLasDejabaLaVersionAnterior();
    const antes = horas();
    await AsyncStorage.removeItem(`renaser.alarmas.preferencias.${USUARIO}`);
    await abrirLaApp();
    expect(canales()).toEqual([
      'recordatorios-eventos-alertar-nuevo-dia · alertar_nuevo_dia.mp3',
      'recordatorios-habitos-alertar-nuevo-dia-vib · alertar_nuevo_dia.mp3',
      'recordatorios-objetivos-alertar-nuevo-dia-vib · alertar_nuevo_dia.mp3',
    ]);
    expect(horas()).toEqual(antes);
  });

  it('quien eligió «El del teléfono» se queda como estaba', async () => {
    await comoLasDejabaLaVersionAnterior();
    await abrirLaApp();
    expect(canales()).toEqual([
      'recordatorios-eventos · true',
      'recordatorios-habitos-vib · true',
      'recordatorios-objetivos-vib · true',
    ]);
  });

  it('el repaso de los domingos no es una alarma de hábito: sigue con el sonido del teléfono', async () => {
    await recordatorios.programarRepasoSemanal(USUARIO);
    await abrirLaApp();
    expect(canales()).toEqual(['recordatorios-habitos · true']);
  });
});
