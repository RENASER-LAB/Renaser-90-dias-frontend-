/**
 * Qué gesto hace Áureo según lo que está pasando (28/12, pedido del dueño: «que no se vea tan plano»). Cada gesto sale por algo real, con
 * datos que la pantalla ya tiene: nada al azar y nada que haga esperar.
 */
import { GUIONES, type GestoDeAureo } from '../ser/gestosDeSer';
import type { DiaDelSemaforo } from '../../semaforo/types/semaforo.types';
import { fechaLocalISO } from '../../objetivos/utils/ventanasDePlanificacion';

/** Lo que dura una vuelta entera del gesto, del reposo al reposo: sale del guion (`gestosDeSer.ts`). */
export const duracionDelGesto = (gesto: GestoDeAureo): number => GUIONES[gesto].dura;

/** Lo que Áureo va haciendo en la Bienvenida mientras la persona la mira, con un descanso entre uno y otro (dueño, 29/12: «tenemos varios movimientos»). */
const RONDA_DE_LA_BIENVENIDA: readonly GestoDeAureo[] = ['celebra', 'saluda', 'piensa'];
export const DESCANSO_ENTRE_GESTOS_MS = 1800;
export const gestoDeLaRonda = (vuelta: number): GestoDeAureo => RONDA_DE_LA_BIENVENIDA[vuelta % RONDA_DE_LA_BIENVENIDA.length];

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
