/**
 * La alarma en pantalla completa (spec 062): qué avisos la llevan y con qué datos. Puro.
 *
 * El dato viaja en `data.pantalla` del aviso que ya programa `expo-notifications`; el teléfono (Kotlin) lo lee al
 * publicarlo. Un aviso sin ese dato sale y se abre como siempre.
 */

import { tituloEnTipoOracion } from '../../habits/utils/tituloEnTipoOracion';
import { antelacionDe } from '../avisoPrevio';

export interface DatosDePantalla {
  nombre: string;
  /** Id de `assets/practicas` (`despertar`, `jugo-verde`…). */
  dibujo: string;
  /** De qué es (`habito:{id}`, `accion:{id}`): al cumplirse o quitarse, su pospuesta se cancela. */
  claves: string[];
  /** La ruta que se abre al deslizar: el registro, o Entrenar si son varios. */
  ruta: string;
}

/** Lo que la pantalla sabe de un aviso, además de su texto y su hora. */
export interface DuenoDelAviso {
  clave: string;
  dibujo: string;
  rutaDeRegistro: string;
}

export interface AvisoCandidato {
  identifier: string;
  /** El título propio del aviso («En 10 min: Despertar»), sin el de grupo. */
  titulo: string;
  trigger: { type?: unknown; hour?: unknown; minute?: unknown; weekday?: unknown; date?: unknown };
  dueno: DuenoDelAviso;
}

export const RUTA_DE_ENTRENAR = '/entrenar';
export const DIBUJO_DE_LAS_ACCIONES = 'dimension-vida-y-negocio';

/**
 * ¿Este aviso es la alarma? Solo el de la hora: uno de antes es un recordatorio común (dueño, 2026-12-28). Hasta la 1.8.1 la llevaba el último del
 * día, así que quien tenía solo «30 min antes» recibía la alarma media hora antes.
 */
export const esLaAlarma = (aviso: Pick<AvisoCandidato, 'titulo'>): boolean => antelacionDe(aviso.titulo) === 0;

/**
 * La pantalla de un grupo de avisos a la misma hora: `null` si ninguno es de la hora. Con varios, una sola
 * («Despertar y 2 más») que abre Entrenar.
 */
export function pantallaDelGrupo(grupo: readonly AvisoCandidato[]): DatosDePantalla | null {
  // Despertar primero: es el que da nombre a la mañana.
  const finales = grupo
    .filter(esLaAlarma)
    .sort((a, b) => Number(b.dueno.dibujo === 'despertar') - Number(a.dueno.dibujo === 'despertar'));
  if (finales.length === 0) return null;
  const [primero] = finales;
  // El catálogo manda «GIMNASIO»; en la app se lee «Gimnasio» (visto en el emulador, 2026-12-22).
  const nombre = tituloEnTipoOracion(primero.titulo);
  return {
    nombre: finales.length === 1 ? nombre : `${nombre} y ${finales.length - 1} más`,
    dibujo: primero.dueno.dibujo,
    claves: [...new Set(finales.map(a => a.dueno.clave))],
    ruta: finales.length === 1 ? primero.dueno.rutaDeRegistro : RUTA_DE_ENTRENAR,
  };
}

/** La ruta del hábito, pidiendo ir directo al registro. */
export function rutaDeRegistroDeHabito(habitoId: string, rutaDelAviso: unknown): string {
  const ruta = typeof rutaDelAviso === 'string' && rutaDelAviso.startsWith('/habitos/')
    ? rutaDelAviso
    : `/habitos/${encodeURIComponent(habitoId)}`;
  return `${ruta}${ruta.includes('?') ? '&' : '?'}registrar=1`;
}

/** La ruta de una acción (`/objetivos/{fecha}?eje=…`), pidiendo completar ESA acción. */
export function rutaDeRegistroDeAccion(rocaId: string, rutaDelAviso: unknown): string | null {
  if (typeof rutaDelAviso !== 'string' || !rutaDelAviso.startsWith('/objetivos/')) return null;
  const union = rutaDelAviso.includes('?') ? '&' : '?';
  return `${rutaDelAviso}${union}completar=1&accion=${encodeURIComponent(rocaId)}`;
}
