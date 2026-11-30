/** Issue #298 (spec 048): sin señal nunca se muestra otro día ni otra semana como si fueran los de ahora. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { borrarLecturasGuardadas, guardarLectura, leerLectura } from '../lecturasGuardadas';

const T = 'token-de-la-sesion-de-ana-0001';
const VIERNES = new Date(2026, 10, 27, 10);
const SABADO = new Date(2026, 10, 28, 10);
const DOMINGO = new Date(2026, 10, 29, 10);
const LUNES = new Date(2026, 10, 30, 10);
const roca = (fecha: string) => ({ id: fecha, fecha });
const HOME = { diaPrograma: 12, duracionDias: 90, rachaActual: 4, habitosHoy: { completados: 3, total: 9 }, rocasHoy: { completadas: 1, total: 2 }, semaforo: { color: 'VERDE' } };

const en = (d: Date) => {
  jest.setSystemTime(d);
};
beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('lo guardado el viernes', () => {
  beforeEach(async () => {
    en(VIERNES);
    await guardarLectura(T, '/api/v1/home', HOME);
    await guardarLectura(T, '/api/v1/rocks/today', [roca('2026-11-27')]);
    await guardarLectura(T, '/api/v1/rocks/tomorrow', [roca('2026-11-28')]);
    await guardarLectura(T, '/api/v1/rocks/upcoming', { desde: '2026-11-27', hasta: '2026-11-29', rocas: [roca('2026-11-27'), roca('2026-11-28')] });
    await guardarLectura(T, '/api/v1/rocks/weekly', [{ id: 's', numeroSemana: 2 }]);
    await guardarLectura(T, '/api/v1/rocks/weekly?semana=2', [{ id: 's', numeroSemana: 2 }]);
    await guardarLectura(T, '/api/v1/habit-tracks/today', [{ id: 'h' }]);
    await guardarLectura(T, '/api/v1/rocks/master', [{ id: 'm' }]);
  });

  it('el mismo día se ve tal cual', async () => { // spec 048 FR-004
    expect(await leerLectura(T, '/api/v1/home')).toEqual(HOME);
    expect(await leerLectura(T, '/api/v1/rocks/today')).toEqual([roca('2026-11-27')]);
    expect(await leerLectura(T, '/api/v1/habit-tracks/today')).toEqual([{ id: 'h' }]);
  });

  it('el sábado: las acciones del sábado, el día 13 y la misma semana; los hábitos y cifras del viernes no', async () => { // spec 048 FR-004
    en(SABADO);
    expect(await leerLectura(T, '/api/v1/rocks/today')).toEqual([roca('2026-11-28')]);
    expect(await leerLectura(T, '/api/v1/rocks/tomorrow')).toEqual([]);
    expect(await leerLectura(T, '/api/v1/rocks/upcoming')).toEqual({ desde: '2026-11-28', hasta: '2026-11-29', rocas: [roca('2026-11-28')] });
    expect(await leerLectura(T, '/api/v1/rocks/weekly')).toEqual([{ id: 's', numeroSemana: 2 }]);
    expect(await leerLectura(T, '/api/v1/home')).toMatchObject({ diaPrograma: 13, rachaActual: 4, habitosHoy: null, rocasHoy: null, semaforo: null });
    expect(await leerLectura(T, '/api/v1/habit-tracks/today')).toBeUndefined();
  });

  it('el lunes: nada de la semana pasada se muestra como actual, y el día del programa es el 15', async () => { // spec 048 FR-004
    en(LUNES);
    for (const ruta of ['/api/v1/rocks/today', '/api/v1/rocks/tomorrow', '/api/v1/rocks/upcoming', '/api/v1/rocks/weekly', '/api/v1/habit-tracks/today']) {
      expect(await leerLectura(T, ruta)).toBeUndefined();
    }
    expect(await leerLectura(T, '/api/v1/home')).toMatchObject({ diaPrograma: 15 });
    // Lo que no habla de hoy sigue: los objetivos y una semana pedida por su número.
    expect(await leerLectura(T, '/api/v1/rocks/master')).toEqual([{ id: 'm' }]);
    expect(await leerLectura(T, '/api/v1/rocks/weekly?semana=2')).toEqual([{ id: 's', numeroSemana: 2 }]);
  });

  it('si el domingo se vio la semana que empieza, el lunes sin señal se ve esa', async () => { // spec 048 FR-004
    en(DOMINGO);
    await guardarLectura(T, '/api/v1/rocks/weekly?semana=3', [{ id: 'n', numeroSemana: 3 }]);
    await guardarLectura(T, '/api/v1/rocks/tomorrow', [roca('2026-11-30')]);
    en(LUNES);
    expect(await leerLectura(T, '/api/v1/rocks/weekly')).toEqual([{ id: 'n', numeroSemana: 3 }]);
    expect(await leerLectura(T, '/api/v1/rocks/today')).toEqual([roca('2026-11-30')]);
  });
});

it('el Día 0 no avanza solo y el día nunca pasa del último', async () => {
  en(VIERNES);
  await guardarLectura(T, '/api/v1/home', { diaPrograma: 0, duracionDias: 90 });
  en(LUNES);
  expect(await leerLectura(T, '/api/v1/home')).toMatchObject({ diaPrograma: 0 });
  en(VIERNES);
  await guardarLectura(T, '/api/v1/home', { diaPrograma: 89, duracionDias: 90 });
  en(LUNES);
  expect(await leerLectura(T, '/api/v1/home')).toMatchObject({ diaPrograma: 90 });
});

it('una copia de una versión anterior, sin fecha, no se muestra como de hoy', async () => {
  en(LUNES);
  await guardarLectura(T, '/api/v1/rocks/today', [roca('2026-11-20')]);
  const fechas = (await AsyncStorage.getAllKeys()).filter(k => k.startsWith('renaser.sinRed.fechaDeLectura.'));
  await AsyncStorage.multiRemove(fechas);
  expect(await leerLectura(T, '/api/v1/rocks/today')).toBeUndefined();
});

it('cerrar sesión borra también de qué día era cada lectura', async () => { // spec 048 FR-009
  en(LUNES);
  await guardarLectura(T, '/api/v1/home', HOME);
  await borrarLecturasGuardadas();
  expect(await AsyncStorage.getAllKeys()).toEqual([]);
});
