import type { DiaDelHabitoApi, PreferenciaHabitoApi } from '../types/habits.types';

/**
 * El aviso del hábito ENTERO (D-373 del backend, 2026-12-21): lo que queda en la app tras `PUT /habit-preferences/{id}/reminder`, igual que lo va a
 * devolver el servidor. Lo usan la lista de Entrenar, el Horario, Yo → Alarmas y lo guardado sin señal. Lógica pura.
 */

/** Un día que sigue al aviso del hábito. */
export function conElAvisoGeneral<T extends DiaDelHabitoApi>(dia: T, avisos: readonly number[]): T {
  return {
    ...dia,
    reminderEnabled: avisos.length > 0,
    reminderMinutesList: [...avisos],
    // Un servidor anterior a la spec 008 no manda `customReminder`: no se inventa.
    ...(dia.customReminder === undefined ? {} : { customReminder: false }),
  };
}

/** La preferencia con ese aviso para el hábito entero. Con `todosLosDias` los días que tenían uno propio lo sueltan; si no, lo conservan. */
export function conElAvisoDelHabito(p: PreferenciaHabitoApi, avisos: readonly number[], todosLosDias: boolean): PreferenciaHabitoApi {
  return {
    ...p,
    reminderEnabled: avisos.length > 0,
    reminderMinutesBefore: avisos.length > 0 ? Math.max(...avisos) : null,
    reminderMinutesList: avisos.length > 0 ? [...avisos] : null,
    ...(p.weekdays ? { weekdays: p.weekdays.map(d => (todosLosDias || d.customReminder !== true ? conElAvisoGeneral(d, avisos) : d)) } : {}),
  };
}
