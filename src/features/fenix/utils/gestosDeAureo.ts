/**
 * Qué gesto hace Áureo según lo que está pasando (28/12, pedido del dueño: «que no se vea tan plano»). Cada gesto sale por algo real, con
 * datos que la pantalla ya tiene: nada al azar y nada que haga esperar.
 */
import type { GestoDeAureo } from '../components/Aureo';
import type { DiaDelSemaforo } from '../../semaforo/types/semaforo.types';
import { fechaLocalISO } from '../../objetivos/utils/ventanasDePlanificacion';

/** Lo que dura una vuelta de cada dibujo de `assets/aureo/*.webp` (54 cuadros, medido en los doce). `gestosDeAureo.test.ts` lo comprueba. */
export const DURACION_DEL_GESTO_MS = 3618;

/** Ayer quedó todo cumplido, según el semáforo del servidor (la misma regla que la tira de la semana). Sin ese dato, no. */
export function ayerCumplio(ahora: Date, dias?: ReadonlyArray<Pick<DiaDelSemaforo, 'fecha' | 'estado' | 'porcentaje'>> | null): boolean {
  const ayer = fechaLocalISO(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - 1));
  return Boolean(dias?.some(d => d.fecha === ayer && d.estado === 'MEDIDO' && d.porcentaje === 100));
}

/** Lo que Áureo comenta en la Bienvenida después de saludar. `null` = no hay nada que decir: pasa a reposo. */
export function comentarioDeLaBienvenida(datos: { ayerCumplio: boolean; sinArmarElDia: boolean }): GestoDeAureo | null {
  if (datos.ayerCumplio) return 'celebra';
  return datos.sinArmarElDia ? 'piensa' : null;
}

/** Junto al camino de Plan: celebra lo que se acaba de cumplir; piensa cuando falta armar la semana o escribir las metas. */
export function gestoDelCamino(tipoDelNivel: string | undefined, acabaDeCumplir: boolean): GestoDeAureo {
  if (acabaDeCumplir) return 'celebra';
  return tipoDelNivel === 'arma' || tipoDelNivel === 'metas' ? 'piensa' : 'reposo';
}
