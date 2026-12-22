/** La alarma de iPhone con AlarmKit (spec 062): qué avisos pasan, que ninguno suene dos veces y el permiso. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import AsyncStorage from '@react-native-async-storage/async-storage';

import app from '../../../../app.json';
import type { MiembroDeAviso } from '../avisosJuntos';
import { rutaDeRegistroDeHabito } from '../pantalla/datosDePantalla';
import { usarModuloDeAlarmKit, type AlarmaDeIphone, type ModuloDeAlarmKit } from '../pantalla/iphone/moduloDeAlarmKit';
import { anotandoLosPedidos, leerLibreta, type PedidoDeIos } from '../pantalla/iphone/pedidosDeIos';
import { planDeAlarmKit } from '../pantalla/iphone/planDeAlarmKit';
import { pedidoYaProgramado, sincronizarAlarmKit } from '../pantalla/iphone/sincronizarAlarmKit';
import { pantallaCompleta } from '../pantalla/pantallaCompleta';

const AHORA = new Date(2026, 11, 22, 3, 0).getTime();

/** Un teléfono de mentira: recuerda lo programado en AlarmKit. */
function telefono(estado = 'autorizado') {
  const alarmas = new Map<string, AlarmaDeIphone>();
  const falso = {
    estado,
    alarmas,
    falla: false,
    quitadas: [] as string[],
    estadoDeAlarmKit: () => falso.estado,
    pedirAlarmKit: async () => falso.estado,
    programarAlarma: async (a: AlarmaDeIphone) => {
      if (!falso.falla) alarmas.set(a.id, a);
      return !falso.falla;
    },
    cancelarAlarma: (id: string) => void alarmas.delete(id),
    alarmasProgramadas: () => [...alarmas.keys()],
    quitarPantalla: (clave: string) => void falso.quitadas.push(clave),
    quitarTodasLasPantallas: () => alarmas.clear(),
    tomarAperturaDeAlarma: () => null,
    addListener: () => ({ remove: () => {} }),
  };
  usarModuloDeAlarmKit(falso as unknown as ModuloDeAlarmKit);
  return falso;
}

/** `expo-notifications` de mentira: la lista de lo que quedó como notificación. */
function notificaciones() {
  const puestas = new Set<string>();
  const N = {
    scheduleNotificationAsync: async (p: { identifier?: string }) => {
      const id = p.identifier ?? `uuid-${puestas.size}`;
      puestas.add(id);
      return id;
    },
    cancelScheduledNotificationAsync: async (id: string) => void puestas.delete(id),
    cancelAllScheduledNotificationsAsync: async () => puestas.clear(),
  };
  return { puestas, N: anotandoLosPedidos(N as never) };
}

function miembro(id: string, sonidoDelAviso: boolean | string = 'alertar_marimba.caf'): MiembroDeAviso {
  return {
    tipo: 'habitos',
    canalNormal: { id: 'c', nombre: 'c', sonidoDelCanal: undefined, sonidoDelAviso },
    dueno: { clave: `habito:${id}`, dibujo: 'gimnasio', rutaDeRegistro: rutaDeRegistroDeHabito(id, `/habitos/${id}`) },
  };
}

const pedido = (title: string, hour: number, minute: number): PedidoDeIos => ({
  content: { title }, trigger: { type: 'daily', hour, minute }, movido: false, anotadoMs: AHORA,
});

const programar = (N: ReturnType<typeof notificaciones>['N'], identifier: string, title: string, hour: number, minute: number) =>
  N.scheduleNotificationAsync({ identifier, content: { title }, trigger: { type: 'daily', hour, minute } } as never);

function sincronizar(N: ReturnType<typeof notificaciones>['N'], miembros: Array<[string, MiembroDeAviso]>) {
  return sincronizarAlarmKit({
    userId: 'u', N, programadas: [], miembrosDe: async () => new Map(miembros), sonido: 'sistema',
    instantesPorAviso: new Map(), ahoraMs: AHORA,
  });
}

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => usarModuloDeAlarmKit(undefined));

describe('qué pasa a AlarmKit', () => {
  // spec 062 FR-019
  it('solo el último aviso del día, con el nombre del hábito, su registro y su tono', () => {
    const plan = planDeAlarmKit(
      { antes: pedido('En 10 min: GIMNASIO', 6, 50), hora: pedido('GIMNASIO', 7, 0) },
      new Map([['antes', miembro('g')], ['hora', miembro('g')]]),
      'sistema', AHORA,
    );
    expect(plan).toHaveLength(1);
    expect(plan[0].identificadores).toEqual(['hora']);
    expect(plan[0].alarma).toMatchObject({
      titulo: 'Gimnasio', ruta: '/habitos/g?registrar=1', sonido: 'alertar_marimba.caf', tipo: 'diaria', hora: 7, minuto: 0,
    });
  });

  // spec 062 FR-019
  it('varios a la misma hora son una sola alarma que abre Entrenar', () => {
    const plan = planDeAlarmKit(
      { a: pedido('Despertar', 6, 0), b: pedido('Gimnasio', 6, 0), c: pedido('Meditar', 6, 0) },
      new Map([['a', miembro('d')], ['b', miembro('g')], ['c', miembro('m')]]),
      'sistema', AHORA,
    );
    expect(plan).toHaveLength(1);
    expect(plan[0].alarma.titulo).toContain('y 2 más');
    expect(plan[0].alarma.ruta).toBe('/entrenar');
    expect(plan[0].identificadores).toEqual(['a', 'b', 'c']);
  });

  // spec 062 FR-022
  it('sin sonido no pasa a AlarmKit: sigue como notificación', () => {
    expect(planDeAlarmKit({ a: pedido('Meditar', 6, 0) }, new Map([['a', miembro('m', false)]]), 'vibrar', AHORA)).toEqual([]);
  });

  // spec 062 FR-019
  it('reconoce lo que ya estaba programado antes de actualizar', () => {
    const diaria = { content: { title: 'Meditar' }, trigger: { type: 'calendar', repeats: true, dateComponents: { hour: 6, minute: 30 } } };
    expect(pedidoYaProgramado(diaria, undefined, AHORA)?.trigger).toEqual({ type: 'daily', hour: 6, minute: 30 });
    const fecha = { content: { title: 'Llamar' }, trigger: { type: 'timeInterval', repeats: false } };
    expect(pedidoYaProgramado(fecha, AHORA + 1000, AHORA)?.trigger).toEqual({ type: 'date', date: AHORA + 1000 });
    expect(pedidoYaProgramado(fecha, undefined, AHORA)).toBeNull();
  });
});

describe('un hábito no suena dos veces', () => {
  // spec 062 FR-020
  it('con la alarma puesta se quita su notificación; el aviso anterior sigue', async () => {
    const t = telefono();
    const { N, puestas } = notificaciones();
    await programar(N, 'antes', 'En 10 min: Meditar', 6, 50);
    await programar(N, 'hora', 'Meditar', 7, 0);
    const miembros: Array<[string, MiembroDeAviso]> = [['antes', miembro('m')], ['hora', miembro('m')]];
    await sincronizar(N, miembros);
    expect([...puestas]).toEqual(['antes']);
    expect(t.alarmas.size).toBe(1);

    const [id] = t.alarmas.keys();
    await sincronizar(N, miembros);
    expect([...t.alarmas.keys()]).toEqual([id]);
  });

  // spec 062 FR-020
  it('si el sistema no la acepta, la notificación se queda', async () => {
    const t = telefono();
    t.falla = true;
    const { N, puestas } = notificaciones();
    await programar(N, 'hora', 'Meditar', 7, 0);
    await sincronizar(N, [['hora', miembro('m')]]);
    expect([...puestas]).toEqual(['hora']);
  });

  // spec 062 FR-023
  it('una alarma que quedó sin anotar en el sistema se cancela', async () => {
    const t = telefono();
    const { N } = notificaciones();
    t.alarmas.set('huerfana', {} as AlarmaDeIphone);
    await sincronizar(N, []);
    expect(t.alarmas.size).toBe(0);
  });

  // spec 062 FR-022
  it('al quitar el permiso vuelve la notificación', async () => {
    const t = telefono();
    const { N, puestas } = notificaciones();
    await programar(N, 'hora', 'Meditar', 7, 0);
    await sincronizar(N, [['hora', miembro('m')]]);
    t.estado = 'negado';
    await sincronizar(N, [['hora', miembro('m')]]);
    expect([...puestas]).toEqual(['hora']);
    expect(t.alarmas.size).toBe(0);
  });

  // spec 062 FR-023
  it('cancelar el aviso o cerrar sesión quita la alarma', async () => {
    const t = telefono();
    const { N, puestas } = notificaciones();
    await programar(N, 'hora', 'Meditar', 7, 0);
    await sincronizar(N, [['hora', miembro('m')]]);
    await N.cancelScheduledNotificationAsync('hora');
    await sincronizar(N, []);
    expect(t.alarmas.size).toBe(0);

    await programar(N, 'hora', 'Meditar', 7, 0);
    await sincronizar(N, [['hora', miembro('m')]]);
    await N.cancelAllScheduledNotificationsAsync();
    expect(t.alarmas.size).toBe(0);
    expect(puestas.size).toBe(0);
    expect((await leerLibreta()).pedidos).toEqual({});
  });
});

describe('el permiso', () => {
  // spec 062 FR-021
  it('solo «sin decidir» muestra la hoja; negado o dado, nunca', () => {
    for (const [estado, permitida] of [['sin_decidir', false], ['autorizado', true], ['negado', true]] as const) {
      telefono(estado);
      expect(pantallaCompleta.permitida()).toBe(permitida);
    }
  });

  // spec 062 FR-023
  it('cumplir un hábito quita su pospuesta por la misma interfaz que Android', () => {
    const t = telefono();
    pantallaCompleta.quitar('habito:m');
    expect(t.quitadas).toEqual(['habito:m']);
  });
});

describe('la parte nativa (no se compila en Jest: se lee)', () => {
  const RAIZ = path.join(__dirname, '../../../..');
  const leer = (a: string) => fs.readFileSync(path.join(RAIZ, 'modules/renaser-alarmas', a), 'utf8');

  // spec 062 FR-024
  it('declara el uso, el módulo de iPhone y no usa cuenta regresiva ni otro destino', () => {
    expect(app.expo.ios.infoPlist.NSAlarmKitUsageDescription).toBeTruthy();
    expect(JSON.parse(leer('expo-module.config.json')).apple.modules).toEqual(['RenaserAlarmasModule']);
    const swift = leer('ios/AlarmasDeRenaser.swift');
    expect(swift).not.toContain('countdownDuration');
    expect(swift).toContain('return .default');
    expect(leer('ios/IntentsDeAlarma.swift')).toContain('openAppWhenRun');
  });
});
