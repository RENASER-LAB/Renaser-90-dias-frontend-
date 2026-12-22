import { describe, expect, it } from '@jest/globals';

import type { DiaDelHabitoApi, PreferenciaHabitoApi } from '../../../habits/types/habits.types';
import {
  avisosGenerales,
  avisosVigentes,
  cambioDeAlarma,
  conAvisoEnLosDias,
  conElGeneralNuevo,
  diasQueSiguenAlHabito,
  tieneAlarma,
} from '../alarmaDeLaFila';

/**
 * El interruptor de alarma de la lista de una dimensión (rediseño de Entrenar, 2026-12-21). La primera versión escribía el horario general:
 * gastaba uno de los 3 cambios por semana y pisaba la hora ya programada para mañana. Ahora escribe el aviso de cada día.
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
const todos = (avisos: number[], propio: boolean) => SEMANA.map(d => dia(d, avisos, propio));

describe('el interruptor de alarma de una fila', () => {
  it('prender sin aviso general deja «A la hora» en los siete días; apagar los calla', () => {
    const sin = pref([], todos([], false));
    expect(tieneAlarma(sin)).toBe(false);
    expect(cambioDeAlarma(sin)).toEqual({ avisos: [0], dias: SEMANA });

    const con = conAvisoEnLosDias(sin, SEMANA, [0]);
    expect(tieneAlarma(con)).toBe(true);
    expect(avisosVigentes(con)).toEqual([0]);
    expect(cambioDeAlarma(con)).toEqual({ avisos: [], dias: SEMANA });
  });

  it('apagar y volver a prender recupera el aviso que la persona tenía («30 min antes» y «a la hora»)', () => {
    const con = pref([30, 0], todos([30, 0], false));
    const apagada = conAvisoEnLosDias(con, cambioDeAlarma(con)!.dias, []);
    expect(tieneAlarma(apagada)).toBe(false);
    expect(avisosVigentes(apagada)).toEqual([]);
    expect(cambioDeAlarma(apagada)!.avisos).toEqual([30, 0]);
    const otraVez = conAvisoEnLosDias(apagada, SEMANA, [30, 0]);
    // Vuelve a ser el general: el servidor deja el día heredándolo.
    expect(otraVez.weekdays!.every(d => d.customReminder === false)).toBe(true);
  });

  it('solo escribe los días en que corre: ni los apagados ni los que no son del hábito', () => {
    const domingos = { LUN: false, MAR: false, 'MIÉ': false, JUE: false, VIE: false, 'SÁB': false, DOM: true };
    expect(cambioDeAlarma(pref([], todos([], false)), domingos)!.dias).toEqual(['SUNDAY']);
    const conUnoApagado = pref([], SEMANA.map(d => dia(d, [], false, { active: d !== 'SATURDAY' })));
    expect(cambioDeAlarma(conUnoApagado)!.dias).not.toContain('SATURDAY');
    // Un día que no corre no cuenta como alarma, aunque el servidor le tenga un aviso.
    expect(tieneAlarma(pref([], SEMANA.map(d => dia(d, d === 'MONDAY' ? [0] : [], true))), domingos)).toBe(false);
  });

  it('con días distintos a propósito: hay alarma, el Horario muestra el general y esos días se respetan', () => {
    const mixto = pref([], SEMANA.map(d => dia(d, d === 'MONDAY' ? [10] : [], d === 'MONDAY')));
    expect(tieneAlarma(mixto)).toBe(true);
    expect(avisosVigentes(mixto)).toEqual([]);
    expect(diasQueSiguenAlHabito(mixto)).toEqual([]);
    expect(cambioDeAlarma(mixto)).toEqual({ avisos: [], dias: ['MONDAY'] });
  });

  it('un servidor anterior, que no informa los días: vale el general y el interruptor no puede escribir por día', () => {
    const viejo = pref([10], undefined);
    expect(tieneAlarma(viejo)).toBe(true);
    expect(avisosVigentes(viejo)).toEqual([10]);
    expect(cambioDeAlarma(viejo)).toBeNull();
    expect(cambioDeAlarma(undefined)).toBeNull();
    // Sin la lista (antes de V81) manda el único número que conoce.
    expect(avisosGenerales({ ...viejo, reminderMinutesList: null, reminderMinutesBefore: 15 })).toEqual([15]);
  });
});

describe('guardar otro aviso para todos los días después de usar el interruptor', () => {
  it('los días que dejó iguales el interruptor también cambian: si no, el aviso nuevo no tendría efecto', () => {
    const prendida = conAvisoEnLosDias(pref([], todos([], false)), SEMANA, [0]);
    const siguen = diasQueSiguenAlHabito(prendida);
    expect(siguen).toEqual(SEMANA);
    const guardada = conElGeneralNuevo({ ...prendida, reminderEnabled: true, reminderMinutesList: [30] }, siguen, [30]);
    expect(avisosVigentes(guardada)).toEqual([30]);
    expect(guardada.weekdays!.every(d => d.customReminder === false)).toBe(true);
  });

  it('un día con aviso distinto a propósito se queda como estaba', () => {
    const mixto = pref([0], SEMANA.map(d => dia(d, d === 'FRIDAY' ? [30] : [0], d === 'FRIDAY')));
    const guardada = conElGeneralNuevo({ ...mixto, reminderMinutesList: [10] }, diasQueSiguenAlHabito(mixto), [10]);
    expect(guardada.weekdays!.find(d => d.weekday === 'FRIDAY')!.reminderMinutesList).toEqual([30]);
    expect(guardada.weekdays!.find(d => d.weekday === 'MONDAY')!.reminderMinutesList).toEqual([10]);
  });
});
