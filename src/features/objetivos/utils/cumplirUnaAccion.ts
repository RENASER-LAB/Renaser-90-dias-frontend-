import type { RocaDiariaApi } from '../types/objetivos.types';
import { contextoDeLaEvidencia } from '../../training/utils/contextoDeLaEvidencia';

/**
 * Cumplir una acción de hoy SIN salir de la pantalla en que la persona está (spec 058, decisión del dueño del 2026-11-28; issue #270).
 *
 * Antes tocar un nivel de hoy en Plan (o «Empezar ahora» en Hoy) navegaba a Entrenar para abrir la hoja de evidencia y la persona
 * se quedaba allá aunque FR-005 decía «se vuelve a Plan». Ahora la MISMA hoja (`EvidenciaHabitoModal`, con el mismo camino de sellado de
 * las acciones: `sellarAccionDeTraining`) se abre encima de Plan o de Hoy. Esto es solo lo puro: qué se le pone a la hoja.
 */

/** Lo mínimo de una acción para abrirle la hoja de evidencia. */
export type AccionParaCumplir = Pick<RocaDiariaApi, 'id' | 'titulo' | 'eje' | 'esDelegable'>;

/** La línea chica bajo el título de la hoja: la misma que dice Entrenar para una acción («Cuerpo · Innegociable»). */
export function contextoDeLaHojaDeLaAccion(accion: Pick<RocaDiariaApi, 'eje' | 'esDelegable'>): string {
  return contextoDeLaEvidencia({ dimension: 'VIDA Y NEGOCIO', tag: accion.esDelegable ? 'Delegable' : 'Innegociable', eje: accion.eje });
}

/** Entrar a cumplir solo cuenta si la acción de hoy no está hecha ni con candado (lo demás lo explica el aviso, no abre la hoja). */
export function sePuedeAbrirLaHoja(accion: Pick<RocaDiariaApi, 'completada' | 'bloqueada'>): boolean {
  return !accion.completada && !accion.bloqueada;
}
