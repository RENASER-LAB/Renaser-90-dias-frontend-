/** La alarma en pantalla completa (spec 062): qué avisos la llevan, con qué nombre y adónde abre. */
import { describe, expect, it, jest } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { destinoDeRuta } from '../../mentor/api/avisosApi';
import { destinoAlApagar } from '../../training/utils/aperturaDesdeAviso';
import { accionQueAbreElToque } from '../../widget/utils/accionQueAbreElToque';
import { planDeAvisosJuntos, type MiembroDeAviso } from '../avisosJuntos';
import { rutaDeRegistroDeAccion, rutaDeRegistroDeHabito, type DatosDePantalla } from '../pantalla/datosDePantalla';
import type { AlarmaProgramada } from '../rearmarAlarmas';

const canal = { id: 'c', nombre: 'c', sonidoDelCanal: undefined, sonidoDelAviso: true };
const AHORA = new Date(2026, 11, 22, 3, 0).getTime();

function alarma(identifier: string, title: string, hour: number, minute: number, data: Record<string, unknown> = {}): AlarmaProgramada {
  return {
    identifier,
    content: { title, body: 'Te toca.', data, sound: 'default' },
    trigger: { type: 'daily', hour, minute, channelId: 'c' },
  } as unknown as AlarmaProgramada;
}

function miembro(id: string, dibujo = 'gimnasio'): MiembroDeAviso {
  return {
    tipo: 'habitos',
    canalNormal: canal,
    dueno: { clave: `habito:${id}`, dibujo, rutaDeRegistro: rutaDeRegistroDeHabito(id, `/habitos/${id}`) },
  };
}

function pantallas(programadas: AlarmaProgramada[], miembros: Array<[string, MiembroDeAviso]>) {
  const { pedidos } = planDeAvisosJuntos(programadas, new Map(miembros), 'sistema', AHORA);
  return new Map(pedidos.map(p => [p.identifier, (p.content.data as { pantalla?: DatosDePantalla } | undefined)?.pantalla]));
}

describe('solo el aviso de la hora es pantalla completa', () => {
  // spec 062 FR-006
  // spec 062 FR-002
  it('el nombre se lee como en la app, aunque el catálogo lo mande en mayúsculas', () => {
    const p = pantallas([alarma('a', 'GIMNASIO', 7, 0), alarma('b', 'KILÓMETROS DIARIOS', 9, 0)], [['a', miembro('1')], ['b', miembro('2')]]);
    expect([p.get('a')?.nombre, p.get('b')?.nombre]).toEqual(['Gimnasio', 'Kilómetros diarios']);
  });

  it('con «en 30», «en 10» y a la hora, solo el de la hora', () => {
    const lista = [
      alarma('a30', 'En 30 min: Gimnasio', 6, 30),
      alarma('a10', 'En 10 min: Gimnasio', 6, 50),
      alarma('a0', 'Gimnasio', 7, 0),
    ];
    const r = pantallas(lista, [['a30', miembro('g')], ['a10', miembro('g')], ['a0', miembro('g')]]);
    expect(r.get('a30')).toBeUndefined();
    expect(r.get('a10')).toBeUndefined();
    expect(r.get('a0')).toEqual({
      nombre: 'Gimnasio', dibujo: 'gimnasio', claves: ['habito:g'], ruta: '/habitos/g?registrar=1',
    });
  });

  // spec 062 FR-006
  // spec 062 FR-030
  it('un «en 10» solo es un recordatorio: nunca abre la pantalla, aunque sea el único aviso de la lista', () => {
    const r = pantallas([alarma('a', 'En 10 min: Gimnasio', 6, 50)], [['a', miembro('g')]]);
    expect(r.get('a')).toBeUndefined();
  });

  // spec 062 FR-007
  it('varios a la misma hora: una sola pantalla, con Despertar adelante, que abre Entrenar', () => {
    const lista = [alarma('a', 'Agua tibia', 6, 0), alarma('b', 'Despertar', 6, 0), alarma('c', 'Meditar', 6, 0)];
    const r = pantallas(lista, [['a', miembro('a', 'agua-tibia-con-limon')], ['b', miembro('b', 'despertar')], ['c', miembro('c')]]);
    expect(r.get('a')).toMatchObject({
      nombre: 'Despertar y 2 más', dibujo: 'despertar', ruta: '/entrenar', claves: ['habito:b', 'habito:a', 'habito:c'],
    });
    expect(r.get('b')).toBeUndefined();
    expect(r.get('c')).toBeUndefined();
  });

  // spec 062 FR-016
  it('sin dueño (el recordatorio diario, o iPhone) el aviso no cambia', () => {
    const r = pantallas([alarma('a', 'Tus acciones de hoy', 8, 0)], [['a', { tipo: 'objetivos', canalNormal: canal }]]);
    expect(r.get('a')).toBeUndefined();
  });
});

describe('al deslizar se abre el registro', () => {
  // spec 062 FR-008
  it('la ruta del hábito pide el registro y conserva su dimensión', () => {
    const ruta = rutaDeRegistroDeHabito('h1', '/habitos/h1?dimension=BODY');
    expect(destinoDeRuta(ruta)).toMatchObject({ tipo: 'habito', habitoId: 'h1', registrar: true });
    // La notificación de siempre no lo pide.
    expect(destinoDeRuta('/habitos/h1?dimension=BODY')).not.toHaveProperty('registrar');
    expect(destinoDeRuta('/entrenar')).toEqual({ tipo: 'entrenar' });
  });

  // spec 062 FR-008
  it('la de una acción abre esa acción y no la primera del eje', () => {
    const ruta = rutaDeRegistroDeAccion('r2', '/objetivos/2026-12-22?eje=CUERPO');
    expect(destinoDeRuta(ruta)).toMatchObject({ tipo: 'objetivo', completar: true, accionId: 'r2' });
    const rocas = [
      { id: 'r1', eje: 'CUERPO', fecha: '2026-12-22', completada: false, bloqueada: false, horaInicio: '07:00', posicion: 1 },
      { id: 'r2', eje: 'CUERPO', fecha: '2026-12-22', completada: false, bloqueada: false, horaInicio: '09:00', posicion: 2 },
    ] as never;
    expect(accionQueAbreElToque(rocas, 'CUERPO', '2026-12-22', 'r2')?.id).toBe('r2');
    expect(accionQueAbreElToque(rocas, 'CUERPO', '2026-12-22')?.id).toBe('r1');
  });

  // spec 062 FR-008
  it('foto, texto, audio y clase van a lo suyo; el check y la hora, a su hoja', () => {
    expect(destinoAlApagar({ systemKey: 'GYM', evidenceRequirement: 'REQUIRED' })).toBe('registro');
    for (const systemKey of ['DAILY_CLASS', 'PASTILLA_RENACER', 'AUDIO_THERAPY_WEEKLY', 'COMMUNITY_POST', 'RITUAL_MORNING']) {
      expect(destinoAlApagar({ systemKey })).toBe('registro');
    }
    expect(destinoAlApagar({ systemKey: 'WAKE_UP', evidenceRequirement: 'REQUIRED' })).toBe('hoja');
    expect(destinoAlApagar({ evidenceRequirement: 'OPTIONAL' })).toBe('hoja');
    expect(destinoAlApagar({})).toBe('hoja');
  });
});

/** El Kotlin no corre en Jest: se vigila la causa del error, no solo el síntoma (E2E del 2026-12-23). */
describe('la parte nativa', () => {
  const kotlin = readFileSync(
    join(__dirname, '../../../../modules/renaser-alarmas/android/src/main/java/expo/modules/renaseralarmas/pantalla/PantallaDeAlarma.kt'),
    'utf8',
  );

  // spec 062 FR-008
  it('nunca escribe sobre el aviso original: posponer, volver y deslizar abre el mismo registro', () => {
    const usos = kotlin.split('\n').filter(linea => linea.includes('Builder.recoverBuilder('));
    expect(usos).toHaveLength(1);
    expect(usos[0]).toContain('original.clone()');
  });
});
