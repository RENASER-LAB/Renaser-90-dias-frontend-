/**
 * Qué gesto hace Áureo según lo que está pasando (28/12, pedido del dueño: «que no se vea tan plano»). Cada gesto sale por algo real, con
 * datos que la pantalla ya tiene: nada al azar y nada que haga esperar.
 */
import type { GestoDeAureo } from '../components/Aureo';
import type { DiaDelSemaforo } from '../../semaforo/types/semaforo.types';
import { fechaLocalISO } from '../../objetivos/utils/ventanasDePlanificacion';

/** Lo que dura una vuelta de reposo, escucha y habla (54 cuadros). `gestosDeAureo.test.ts` comprueba las duraciones contra los dibujos. */
export const DURACION_DEL_GESTO_MS = 3618;

/** Lo que dura `llega.webp`, que se ve una sola vez: sube volando, se posa, saluda con el ala, guiña y queda en reposo (86 cuadros). */
export const DURACION_DE_LA_LLEGADA_MS = 4300;

/** Saluda, celebra y piensa: el movimiento entero, del reposo al reposo (72 cuadros). Hasta el 28/12 se grababan 2 s tarde y salían quietos (#371). */
const DURACION_DE_UN_GESTO_ENTERO_MS = 3600;

export function duracionDelGesto(gesto: GestoDeAureo): number {
  if (gesto === 'llega') return DURACION_DE_LA_LLEGADA_MS;
  return gesto === 'saluda' || gesto === 'celebra' || gesto === 'piensa' ? DURACION_DE_UN_GESTO_ENTERO_MS : DURACION_DEL_GESTO_MS;
}

/** Cómo se asoma al registrar un hábito: saluda al despertar, al dormir y al compartir; en los demás celebra. */
export function gestoAlCumplir(dibujo: string | undefined): GestoDeAureo {
  return dibujo === 'despertar' || dibujo === 'dormir' || dibujo === 'post-diario' ? 'saluda' : 'celebra';
}

/** Lo que Áureo va haciendo en la Bienvenida mientras la persona la mira, con un descanso entre uno y otro (dueño, 29/12: «tenemos varios movimientos»). */
const RONDA_DE_LA_BIENVENIDA: readonly GestoDeAureo[] = ['celebra', 'saluda', 'piensa'];
export const DESCANSO_ENTRE_GESTOS_MS = 2200;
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
