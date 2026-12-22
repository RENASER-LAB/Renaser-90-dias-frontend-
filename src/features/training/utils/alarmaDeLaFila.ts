import type { DiaDelHabitoApi, PreferenciaHabitoApi } from '../../habits/types/habits.types';
import { NOMBRE_ISO_DEL_DIA, type DiaDelPlan } from '../../habits/utils/semanaDelPlan';
import { avisoOrdenado, mismoAviso } from './avisoDeLosDias';

/**
 * El interruptor de alarma de cada fila en la vista de una dimensión («Espíritu», «Cuerpo»…; rediseño de Entrenar, 2026-12-21).
 *
 * **Por qué escribe por DÍA y no con el horario general.** `PATCH /habit-preferences/{id}` (la hora y el aviso generales) reacomoda el horario:
 * gasta uno de los 3 hábitos por semana (`CuotaEdicionHorario`), rige desde mañana y reemplaza el cambio de hora que estuviera programado
 * (PLN-02). Prender una alarma no es nada de eso. El aviso de un día (`PUT …/weekdays/{día}/reminder`, spec 008) no gasta cupo, vale en el acto
 * y no toca la hora, así que el interruptor escribe el mismo aviso en los días en que corre el hábito. Si coincide con el general, el
 * servidor deja el día heredándolo.
 *
 * Lógica pura: no llama a nadie.
 */

type Corre = Readonly<Record<DiaDelPlan, boolean>> | null | undefined;

/** El aviso GENERAL que tiene el servidor (E-408): todos si los conoce (V81), si no el único número de siempre, y nada si está apagado. */
export function avisosGenerales(p: PreferenciaHabitoApi | undefined): number[] {
  if (!p?.reminderEnabled) return [];
  if (p.reminderMinutesList && p.reminderMinutesList.length > 0) return [...p.reminderMinutesList];
  return [p.reminderMinutesBefore ?? 0];
}

/** ¿El servidor manda el aviso de cada uno de los siete días? Uno anterior a la spec 008 no, y ahí solo existe el general. */
export function informaAvisosPorDia(p: PreferenciaHabitoApi | undefined): boolean {
  const dias = p?.weekdays ?? [];
  return dias.length === 7 && dias.every(d => typeof d.customReminder === 'boolean');
}

/** Los días en que el hábito suena de verdad: los que corre según el catálogo y la persona no apagó. */
function diasQueCorren(p: PreferenciaHabitoApi | undefined, corre: Corre): DiaDelHabitoApi[] {
  const delCatalogo = corre
    ? new Set((Object.keys(corre) as DiaDelPlan[]).filter(d => corre[d]).map(d => NOMBRE_ISO_DEL_DIA[d] as string))
    : null;
  return (p?.weekdays ?? []).filter(d => d.active !== false && (delCatalogo === null || delCatalogo.has(d.weekday)));
}

function avisoDelDia(d: DiaDelHabitoApi, general: readonly number[]): number[] {
  if (d.reminderEnabled === false) return [];
  if (d.reminderMinutesList && d.reminderMinutesList.length > 0) return avisoOrdenado(d.reminderMinutesList);
  return avisoOrdenado(general);
}

/** El aviso que comparten todos los días en que corre, o `null` si no todos tienen el mismo (o el servidor no los informa). */
function avisoEnComun(p: PreferenciaHabitoApi | undefined, corre: Corre): number[] | null {
  if (!informaAvisosPorDia(p)) return null;
  const general = avisosGenerales(p);
  const [primero, ...resto] = diasQueCorren(p, corre).map(d => avisoDelDia(d, general));
  return primero && resto.every(a => mismoAviso(a, primero)) ? primero : null;
}

/**
 * El aviso que rige hoy el hábito entero, que es lo que muestra «Avisos» en el Horario sin días marcados: el que comparten todos sus días o,
 * si no coinciden, el general. Así la fila («Con alarma») y el Horario dicen siempre lo mismo.
 */
export function avisosVigentes(p: PreferenciaHabitoApi | undefined, corre?: Corre): number[] {
  return avisoEnComun(p, corre) ?? avisosGenerales(p);
}

/** «Con alarma»: algún día en que corre suena. */
export function tieneAlarma(p: PreferenciaHabitoApi | undefined, corre?: Corre): boolean {
  const general = avisosGenerales(p);
  if (!informaAvisosPorDia(p)) return general.length > 0;
  return diasQueCorren(p, corre).some(d => avisoDelDia(d, general).length > 0);
}

export interface CambioDeAlarma {
  /** El aviso que queda en esos días: vacío = sin alarma. */
  avisos: number[];
  /** Los días que hay que escribir (`MONDAY`…): solo los que cambian. */
  dias: string[];
}

/**
 * Lo que escribe un toque en el interruptor. Apagar calla todos los días; prender vuelve al aviso general del hábito o, si no tiene, a «A la
 * hora». `null` si el servidor no sabe de avisos por día.
 */
export function cambioDeAlarma(p: PreferenciaHabitoApi | undefined, corre?: Corre): CambioDeAlarma | null {
  if (!informaAvisosPorDia(p)) return null;
  const general = avisosGenerales(p);
  const avisos = tieneAlarma(p, corre) ? [] : general.length > 0 ? avisoOrdenado(general) : [0];
  return {
    avisos,
    dias: diasQueCorren(p, corre).filter(d => !mismoAviso(avisoDelDia(d, general), avisos)).map(d => d.weekday),
  };
}

/** La preferencia con ese aviso ya puesto en esos días, como la va a devolver el servidor. */
export function conAvisoEnLosDias(p: PreferenciaHabitoApi, dias: readonly string[], avisos: readonly number[]): PreferenciaHabitoApi {
  const general = avisosGenerales(p);
  return {
    ...p,
    weekdays: p.weekdays?.map(d => (dias.includes(d.weekday)
      ? { ...d, reminderEnabled: avisos.length > 0, reminderMinutesList: [...avisos], customReminder: !mismoAviso(avisos, general) }
      : d)),
  };
}

/**
 * Los días con aviso propio que en realidad van todos iguales (los dejó así el interruptor de la fila): al guardar otro aviso para TODOS los
 * días hay que escribirlos también, porque un aviso propio manda sobre el general y el cambio no tendría efecto. Con días distintos a
 * propósito, ninguno: esos se respetan.
 */
export function diasQueSiguenAlHabito(p: PreferenciaHabitoApi | undefined, corre?: Corre): string[] {
  if (avisoEnComun(p, corre) === null) return [];
  return diasQueCorren(p, corre).filter(d => d.customReminder === true).map(d => d.weekday);
}

/** Tras guardar el aviso general: los días que lo siguen (los heredados y los de `diasQueSiguenAlHabito`) muestran el nuevo. */
export function conElGeneralNuevo(p: PreferenciaHabitoApi, siguen: readonly string[], avisos: readonly number[]): PreferenciaHabitoApi {
  return {
    ...p,
    weekdays: p.weekdays?.map(d => (d.customReminder !== true || siguen.includes(d.weekday)
      ? { ...d, reminderEnabled: avisos.length > 0, reminderMinutesList: [...avisos], ...(d.customReminder === undefined ? {} : { customReminder: false }) }
      : d)),
  };
}
