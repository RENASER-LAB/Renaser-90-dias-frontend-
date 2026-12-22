import type { RocaDiariaApi } from '../types/objetivos.types';
import { ETIQUETA_EJE } from '../types/objetivos.types';
import { contextoDeLaEvidencia } from '../../training/utils/contextoDeLaEvidencia';
import { tituloDelDia } from '../../training/utils/semanaDeTraining';

/**
 * Cumplir una acción de hoy SIN salir de la pantalla en que la persona está (spec 058, decisión del dueño del 2026-11-28; issue #270).
 *
 * Antes tocar un nivel de hoy en Plan (o «Empezar ahora» en Hoy) navegaba a Entrenar para abrir la hoja de evidencia y la persona
 * se quedaba allá aunque FR-005 decía «se vuelve a Plan». Ahora la MISMA hoja (`EvidenciaHabitoModal`, con el mismo camino de sellado de
 * las acciones: `sellarAccionDeTraining`) se abre encima de Plan o de Hoy. Esto es solo lo puro: qué se le pone a la hoja.
 */

/** Lo mínimo de una acción para abrirle la hoja de evidencia. */
export type AccionParaCumplir = Pick<RocaDiariaApi, 'id' | 'titulo' | 'eje' | 'esDelegable'> & Partial<Pick<RocaDiariaApi, 'fecha' | 'horaInicio' | 'horaFin'>>;

/** La línea chica bajo el título de la hoja: la misma que dice Entrenar para una acción («Cuerpo · Innegociable»). */
export function contextoDeLaHojaDeLaAccion(accion: Pick<RocaDiariaApi, 'eje' | 'esDelegable'>): string {
  return contextoDeLaEvidencia({ dimension: 'VIDA Y NEGOCIO', tag: accion.esDelegable ? 'Delegable' : 'Innegociable', eje: accion.eje });
}

/** Entrar a cumplir solo cuenta si la acción de hoy no está hecha ni con candado (lo demás lo explica el aviso, no abre la hoja). */
export function sePuedeAbrirLaHoja(accion: Pick<RocaDiariaApi, 'completada' | 'bloqueada'>): boolean {
  return !accion.completada && !accion.bloqueada;
}

/** «Miércoles 23 · 18:30 – 19:00 · Cuerpo»: la línea bajo la acción en la hoja de Plan. Lo que no venga, no se dice. */
export function detalleDeLaAccionEnPlan(accion: Pick<AccionParaCumplir, 'eje' | 'fecha' | 'horaInicio' | 'horaFin'>): string {
  const desde = accion.horaInicio?.slice(0, 5) ?? null;
  const hasta = accion.horaFin?.slice(0, 5) ?? null;
  return [accion.fecha ? tituloDelDia(accion.fecha) : null, desde ? (hasta ? `${desde} – ${hasta}` : desde) : null, ETIQUETA_EJE[accion.eje]]
    .filter(Boolean)
    .join(' · ');
}
