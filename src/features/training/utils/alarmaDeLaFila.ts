import type { DiaDelHabitoApi, PreferenciaHabitoApi } from '../../habits/types/habits.types';
import { NOMBRE_ISO_DEL_DIA, type DiaDelPlan } from '../../habits/utils/semanaDelPlan';
import { avisoOrdenado, mismoAviso } from './avisoDeLosDias';

/**
 * El interruptor de alarma de cada fila en la vista de una dimensión («Espíritu», «Cuerpo»…; rediseño de Entrenar, 2026-12-21).
 *
 * **Escribe el aviso del hábito entero** (`PUT /habit-preferences/{id}/reminder`, D-373 del backend), para todos los días: no gasta uno de los 3
 * hábitos por semana, vale en el acto y no toca la hora ni el cambio de hora programado. Es el mismo dato que leen y escriben el Horario y Yo → Alarmas.
 *
 * > Las dos primeras versiones no servían: el horario general (`PATCH`) gastaba cupo y deshacía el cambio programado, y escribir los siete días uno por
 * > uno dejaba el aviso general sin enterarse, así que Yo → Alarmas decía una cosa y el teléfono hacía otra.
 *
 * Lógica pura: no llama a nadie.
 */

type Corre = Readonly<Record<DiaDelPlan, boolean>> | null | undefined;

const DIA_DEL_PLAN_POR_ISO = Object.fromEntries(Object.entries(NOMBRE_ISO_DEL_DIA).map(([dia, iso]) => [iso, dia])) as Record<string, DiaDelPlan>;

/** El aviso GENERAL que tiene el servidor (E-408): todos si los conoce (V81), si no el único número de siempre, y nada si está apagado. */
export function avisosGenerales(p: PreferenciaHabitoApi | undefined): number[] {
  if (!p?.reminderEnabled) return [];
  if (p.reminderMinutesList && p.reminderMinutesList.length > 0) return [...p.reminderMinutesList];
  // Encendido sin minutos es que nunca se eligió cuándo (así nace una preferencia en el servidor): no suena nada, no es «a la hora».
  return p.reminderMinutesBefore == null ? [] : [p.reminderMinutesBefore];
}

/** ¿El servidor manda el aviso de cada uno de los siete días? Uno anterior a la spec 008 no, y ahí solo existe el general. */
function informaAvisosPorDia(p: PreferenciaHabitoApi | undefined): boolean {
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
export function avisoDeTodosLosDias(p: PreferenciaHabitoApi | undefined, corre?: Corre): number[] | null {
  if (!informaAvisosPorDia(p)) return null;
  const general = avisosGenerales(p);
  const [primero, ...resto] = diasQueCorren(p, corre).map(d => avisoDelDia(d, general));
  return primero && resto.every(a => mismoAviso(a, primero)) ? primero : null;
}

/**
 * El aviso que rige hoy el hábito entero, que es lo que muestra «Avisos» en el Horario sin días marcados: el que comparten todos sus días o, si no
 * coinciden, el general (y ahí el Horario dice qué días tienen otro: `diasConOtroAviso`).
 */
export function avisosVigentes(p: PreferenciaHabitoApi | undefined, corre?: Corre): number[] {
  return avisoDeTodosLosDias(p, corre) ?? avisosGenerales(p);
}

/** Los días en que corre con un aviso distinto del que muestra el Horario para todos: hay que decirlo, porque desde ahí no se cambian. */
export function diasConOtroAviso(p: PreferenciaHabitoApi | undefined, corre?: Corre): DiaDelPlan[] {
  if (!informaAvisosPorDia(p)) return [];
  const general = avisosGenerales(p);
  const vigentes = avisosVigentes(p, corre);
  return diasQueCorren(p, corre).filter(d => !mismoAviso(avisoDelDia(d, general), vigentes)).map(d => DIA_DEL_PLAN_POR_ISO[d.weekday]);
}

/** «El sáb va sin aviso», «Los sáb y dom tienen otro aviso»: lo que el Horario dice de esos días mientras se ve el aviso de los demás. */
export function textoDeOtroAviso(dias: readonly DiaDelPlan[], sinAviso: boolean): string {
  const nombres = dias.map(d => d.toLowerCase());
  const cuales = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres[0];
  if (dias.length === 1) return `El ${cuales} ${sinAviso ? 'va sin aviso' : 'tiene otro aviso'}`;
  return `Los ${cuales} ${sinAviso ? 'van sin aviso' : 'tienen otro aviso'}`;
}

/** ¿Corre algún día? Sin ninguno (los apagó todos) no hay dónde poner una alarma. */
export function correAlgunDia(p: PreferenciaHabitoApi | undefined, corre?: Corre): boolean {
  return !informaAvisosPorDia(p) || diasQueCorren(p, corre).length > 0;
}

/** «Con alarma»: algún día en que corre suena. */
export function tieneAlarma(p: PreferenciaHabitoApi | undefined, corre?: Corre): boolean {
  const general = avisosGenerales(p);
  if (!informaAvisosPorDia(p)) return general.length > 0;
  return diasQueCorren(p, corre).some(d => avisoDelDia(d, general).length > 0);
}

/** El aviso que deja un toque en el interruptor, para todos los días: ninguno si sonaba; si no, el general del hábito o, sin él, «A la hora». */
export function avisoAlTocar(p: PreferenciaHabitoApi | undefined, corre?: Corre): number[] {
  if (tieneAlarma(p, corre)) return [];
  const general = avisosGenerales(p);
  return general.length > 0 ? avisoOrdenado(general) : [0];
}
