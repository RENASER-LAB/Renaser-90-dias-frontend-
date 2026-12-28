/** Deslizar la alarma no es cumplir (issue #363): queda «Te falta registrar» y se va solo al cumplirlo. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';

type Aviso = { date: number; request: { identifier: string; content: { title?: string; data?: Record<string, unknown> } } };
const mockBandeja = new Map<string, Aviso>();
const mockRespuesta: { actual: ((r: unknown) => void) | null } = { actual: null };

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  addNotificationResponseReceivedListener: (oyente: (r: unknown) => void) => {
    mockRespuesta.actual = oyente;
    return { remove: () => undefined };
  },
  getLastNotificationResponseAsync: async () => null,
  setNotificationCategoryAsync: async () => null,
  setNotificationChannelAsync: async () => null,
  AndroidImportance: { HIGH: 4, DEFAULT: 3, LOW: 2 },
  // Sin fecha ni repetición, la librería lo muestra en el acto: acá va directo a la bandeja.
  scheduleNotificationAsync: async (p: { identifier: string; content: Aviso['request']['content'] }) => {
    mockBandeja.set(p.identifier, { date: Date.now(), request: { identifier: p.identifier, content: p.content } });
    return p.identifier;
  },
  getPresentedNotificationsAsync: async () => [...mockBandeja.values()],
  dismissNotificationAsync: async (id: string) => { mockBandeja.delete(id); },
  getAllScheduledNotificationsAsync: async () => [],
  cancelScheduledNotificationAsync: async () => undefined,
  cancelAllScheduledNotificationsAsync: async () => undefined,
}));
jest.mock('../../mentor/notificaciones/pushNativo', () => ({ HAY_PUSH_NATIVO: true }));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { anotarCumplido } from '../../habits/notificaciones/cumplidoDeHoy';
import { escucharAperturaDeAviso } from '../../mentor/notificaciones/rutaDeAviso';
import { soltarAlarmasDeLaCuenta } from '../alarmasDeLaCuenta';
import { usarModuloDePantalla } from '../pantalla/pantallaCompleta';
import { dejarPendiente, quitarPendiente, quitarPendientesViejos } from '../pendienteDeRegistrar';

/** Lo que se hace sin esperar entra en la misma cola: esperar una tarea vacía es esperar las de antes. */
const terminarLoPendiente = () => quitarPendiente('nada');
const titulos = () => [...mockBandeja.values()].map(a => a.request.content.title);
const apagadas = new Set<string>();
let entrega = 0;
function tocar(id: string, nombre: string, claves: string[]) {
  mockRespuesta.actual?.({
    actionIdentifier: 'default',
    notification: {
      date: ++entrega,
      request: { identifier: id, content: { data: { route: '/habitos/h1', pantalla: { nombre, claves, ruta: '/habitos/h1?registrar=1' } } } },
    },
  });
}

beforeEach(() => {
  mockBandeja.clear();
  apagadas.clear();
  jest.replaceProperty(Platform, 'OS', 'android');
  usarModuloDePantalla({ seApagoDeslizando: id => apagadas.delete(id) });
  escucharAperturaDeAviso();
});
afterEach(() => usarModuloDePantalla(undefined));

describe('«Te falta registrar»', () => {
  // spec 062 FR-032
  it('deslizar la alarma deja el pendiente; cumplir lo quita', async () => {
    apagadas.add('habito-h1-inicio');
    tocar('habito-h1-inicio', 'Jugo verde', ['habito:h1']);
    await terminarLoPendiente();
    expect(titulos()).toEqual(['Te falta registrar: Jugo verde']);
    expect([...mockBandeja.values()][0].request.content.data).toMatchObject({ route: '/habitos/h1?registrar=1' });

    await anotarCumplido('u1', 'h1');
    await terminarLoPendiente();
    expect(titulos()).toEqual([]);
  });

  // spec 062 FR-032
  it('tocar la notificación sin deslizar la alarma no deja pendiente', async () => {
    tocar('habito-h1-inicio', 'Jugo verde', ['habito:h1']);
    await terminarLoPendiente();
    expect(titulos()).toEqual([]);
  });

  // spec 062 FR-032
  it.each([
    ['cumplir', async () => { await anotarCumplido('u1', 'h1'); }],
    ['deslizar la alarma', async () => { apagadas.add('habito-h1-inicio'); tocar('habito-h1-inicio', 'Jugo verde', ['habito:h1']); }],
  ])('al %s, el «En 30 min» de ese hábito se quita y el de otro se queda', async (_que, hacer) => {
    const previo = (id: string, habito: string, title: string) =>
      mockBandeja.set(id, { date: Date.now(), request: { identifier: id, content: { title, data: { route: `/habitos/${habito}` } } } });
    previo('previo-h1', 'h1', 'En 30 min: Jugo verde');
    previo('previo-h2', 'h2', 'En 30 min: Leer');
    await hacer();
    await terminarLoPendiente();
    expect(mockBandeja.has('previo-h1')).toBe(false);
    expect(mockBandeja.has('previo-h2')).toBe(true);
  });

  // spec 062 FR-032
  it('el de varios se queda hasta que se cumple el último', async () => {
    await dejarPendiente(['habito:h1', 'habito:h2', 'accion:a1'], 'Despertar y 2 más', '/entrenar');
    await quitarPendiente('habito:h1');
    await quitarPendiente('accion:a1');
    expect(titulos()).toEqual(['Te falta registrar: Despertar y 2 más']);
    await quitarPendiente('habito:h2');
    expect(titulos()).toEqual([]);
  });

  // spec 062 FR-032
  it('al abrir la app se limpia el de ayer y se queda el de hoy', async () => {
    await dejarPendiente(['habito:h1'], 'Jugo verde', '/habitos/h1');
    await dejarPendiente(['habito:h2'], 'Leer', '/habitos/h2');
    const ayer = [...mockBandeja.values()][0];
    ayer.date -= 24 * 3_600_000;
    await quitarPendientesViejos();
    expect(titulos()).toEqual(['Te falta registrar: Leer']);
  });

  // spec 062 FR-032
  it('cerrar sesión quita los pendientes y deja los avisos de otra cosa', async () => {
    await dejarPendiente(['habito:h1'], 'Jugo verde', '/habitos/h1');
    mockBandeja.set('mensaje', { date: Date.now(), request: { identifier: 'mensaje', content: { title: 'Mensaje nuevo' } } });
    await soltarAlarmasDeLaCuenta();
    await terminarLoPendiente();
    expect(titulos()).toEqual(['Mensaje nuevo']);
  });

  // spec 062 FR-032: la ruta de una acción es la de su día, así que el recordatorio trae de cuál es.
  it('el recordatorio de antes de una acción se quita al cumplirla; el que nombra a varios se queda', async () => {
    const poner = (id: string, title: string, data: Record<string, unknown>) =>
      mockBandeja.set(id, { date: Date.now(), request: { identifier: id, content: { title, data } } });
    poner('a', 'En 30 min: Caminar', { route: '/objetivos/2026-12-28?eje=CUERPO', accion: 'r1' });
    poner('b', 'En 30 min: Leer', { route: '/objetivos/2026-12-28?eje=CUERPO', accion: 'r2' });
    poner('c', 'En 30 min: Gimnasio y 2 más', { route: '/habitos/h1', avisoOriginal: { title: 'En 30 min: Gimnasio', body: null } });
    await quitarPendiente('accion:r1');
    await quitarPendiente('habito:h1');
    expect(titulos()).toEqual(['En 30 min: Leer', 'En 30 min: Gimnasio y 2 más']);
  });
});
