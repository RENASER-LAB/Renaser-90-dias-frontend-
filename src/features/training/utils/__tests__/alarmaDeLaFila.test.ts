import { describe, expect, it } from '@jest/globals';

import type { DiaDelHabitoApi, PreferenciaHabitoApi } from '../../../habits/types/habits.types';
import { conElAvisoDelHabito } from '../../../habits/utils/avisoDelHabito';
import { avisoAlTocar, avisoDeTodosLosDias, avisosGenerales, avisosVigentes, correAlgunDia, diasConOtroAviso, textoDeOtroAviso, tieneAlarma } from '../alarmaDeLaFila';

/**
 * El interruptor de alarma de la lista de una dimensión (rediseño de Entrenar, 2026-12-21). Escribe el aviso del hábito ENTERO (D-373 del backend): el
 * mismo dato que leen el Horario y Yo → Alarmas.
 */
const SEMANA = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const dia = (weekday: string, avisos: number[], propio: boolean, extra: Partial<DiaDelHabitoApi> = {}): DiaDelHabitoApi => ({
  weekday, triggerTime: '07:00:00', active: true, reminderEnabled: avisos.length > 0, reminderMinutesList: avisos, customReminder: propio, ...extra,
});
const pref = (general: number[], dias: DiaDelHabitoApi[] | undefined): PreferenciaHabitoApi => ({
  habitId: 'h', title: 'H', triggerTime: '07:00:00', limitTime: null, customized: false, pendingChange: null,
  reminderEnabled: general.length > 0, reminderMinutesBefore: general.length > 0 ? Math.max(...general) : null, reminderMinutesList: general,
  weekdays: dias,
});
const todos = (avisos: number[], propio = false) => SEMANA.map(d => dia(d, avisos, propio));

describe('el interruptor de alarma de una fila', () => {
  it('prender sin aviso deja «A la hora» en los siete días; apagar los calla', () => {
    const sin = pref([], todos([]));
    expect(tieneAlarma(sin)).toBe(false);
    expect(avisoAlTocar(sin)).toEqual([0]);

    const con = conElAvisoDelHabito(sin, [0], true);
    expect(tieneAlarma(con)).toBe(true);
    expect(avisosVigentes(con)).toEqual([0]);
    expect(avisosGenerales(con)).toEqual([0]);
    expect(avisoAlTocar(con)).toEqual([]);
    expect(tieneAlarma(conElAvisoDelHabito(con, [], true))).toBe(false);
  });

  it('con un solo día sonando la fila dice «Con alarma», y apagarla lo calla también a él', () => {
    const mixto = pref([], SEMANA.map(d => dia(d, d === 'MONDAY' ? [10] : [], d === 'MONDAY')));
    expect(tieneAlarma(mixto)).toBe(true);
    expect(avisoAlTocar(mixto)).toEqual([]);
    expect(tieneAlarma(conElAvisoDelHabito(mixto, [], true))).toBe(false);
    // Prender lo que estaba callado día por día, con un aviso general puesto, vuelve a ese aviso.
    const callados = pref([30, 0], todos([], true));
    expect(tieneAlarma(callados)).toBe(false);
    expect(avisoAlTocar(callados)).toEqual([30, 0]);
  });

  it('un día que no corre no cuenta: ni el que la persona apagó ni el que no es del hábito', () => {
    const domingos = { LUN: false, MAR: false, 'MIÉ': false, JUE: false, VIE: false, 'SÁB': false, DOM: true };
    expect(tieneAlarma(pref([], SEMANA.map(d => dia(d, d === 'MONDAY' ? [0] : [], true))), domingos)).toBe(false);
    expect(tieneAlarma(pref([], SEMANA.map(d => dia(d, d === 'MONDAY' ? [0] : [], true, { active: d !== 'MONDAY' }))))).toBe(false);
    expect(correAlgunDia(pref([], todos([])))).toBe(true);
    expect(correAlgunDia(pref([], SEMANA.map(d => dia(d, [], false, { active: false }))))).toBe(false);
  });

  it('una preferencia encendida que nunca eligió cuándo no suena: así nacen en el servidor', () => {
    expect(avisosGenerales({ ...pref([], undefined), reminderEnabled: true, reminderMinutesBefore: null, reminderMinutesList: null })).toEqual([]);
    // Sin la lista (antes de V81) manda el único número que conoce.
    expect(avisosGenerales({ ...pref([10], undefined), reminderMinutesList: null, reminderMinutesBefore: 15 })).toEqual([15]);
  });
});

describe('lo que dice el Horario sin días marcados', () => {
  it('el aviso que comparten todos sus días', () => {
    expect(avisosVigentes(pref([10], todos([10])))).toEqual([10]);
    expect(diasConOtroAviso(pref([10], todos([10])))).toEqual([]);
  });

  it('con días distintos muestra el general y dice cuáles tienen otro: desde ahí no se cambian', () => {
    const mixto = pref([10], SEMANA.map(d => dia(d, d === 'SATURDAY' ? [30] : d === 'SUNDAY' ? [] : [10], d === 'SATURDAY' || d === 'SUNDAY')));
    expect(avisoDeTodosLosDias(mixto)).toBeNull();
    expect(avisosVigentes(mixto)).toEqual([10]);
    expect(diasConOtroAviso(mixto)).toEqual(['SÁB', 'DOM']);
  });

  it('lo dice con sus días: cuáles van sin aviso y cuáles tienen otro', () => {
    expect(textoDeOtroAviso(['SÁB'], true)).toBe('El sáb va sin aviso');
    expect(textoDeOtroAviso(['SÁB'], false)).toBe('El sáb tiene otro aviso');
    expect(textoDeOtroAviso(['VIE', 'SÁB', 'DOM'], true)).toBe('Los vie, sáb y dom van sin aviso');
  });

  it('un servidor anterior, que no informa los días: vale el general', () => {
    const viejo = pref([10], undefined);
    expect(tieneAlarma(viejo)).toBe(true);
    expect(avisosVigentes(viejo)).toEqual([10]);
    expect(diasConOtroAviso(viejo)).toEqual([]);
    expect(correAlgunDia(viejo)).toBe(true);
  });
});
