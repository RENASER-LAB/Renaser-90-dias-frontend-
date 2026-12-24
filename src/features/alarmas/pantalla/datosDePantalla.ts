/**
 * La alarma en pantalla completa (spec 062): qué avisos la llevan y con qué datos. Puro.
 *
 * El dato viaja en `data.pantalla` del aviso que ya programa `expo-notifications`; el teléfono (Kotlin) lo lee al
 * publicarlo. Un aviso sin ese dato sale y se abre como siempre.
 */

import { tituloEnTipoOracion } from '../../habits/utils/tituloEnTipoOracion';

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

const MINUTOS_POR_DIA = 24 * 60;
const ANTES = /^En (\d+) min: /;

/** Cuántos minutos antes de su hora avisa este aviso (`0` = a la hora). */
export function antelacionDe(titulo: string): number {
  return Number(ANTES.exec(titulo)?.[1] ?? 0);
}

/** La hora de lo que se avisa (no la del aviso): la misma para todos los avisos de un hábito en un día. */
function momentoDeLoAvisado(trigger: AvisoCandidato['trigger'], antelacion: number): string {
  if (trigger.type === 'date' && typeof trigger.date === 'number') return `f${trigger.date + antelacion * 60_000}`;
  const minutos = Number(trigger.hour) * 60 + Number(trigger.minute) + antelacion;
  if (trigger.type === 'weekly') {
    const semana = 7 * MINUTOS_POR_DIA;
    return `s${((Number(trigger.weekday) - 1) * MINUTOS_POR_DIA + minutos) % semana}`;
  }
  return `d${minutos % MINUTOS_POR_DIA}`;
}

/** Los identificadores que son el ÚLTIMO aviso de su hábito o acción ese día. */
export function ultimosAvisos(avisos: readonly AvisoCandidato[]): Set<string> {
  const porDia = new Map<string, { identifier: string; antelacion: number }>();
  for (const aviso of avisos) {
    const antelacion = antelacionDe(aviso.titulo);
    const dia = `${aviso.dueno.clave}|${momentoDeLoAvisado(aviso.trigger, antelacion)}`;
    const actual = porDia.get(dia);
    if (!actual || antelacion < actual.antelacion) porDia.set(dia, { identifier: aviso.identifier, antelacion });
  }
  return new Set([...porDia.values()].map(u => u.identifier));
}

/**
 * La pantalla de un grupo de avisos a la misma hora: `null` si ninguno es el último de lo suyo. Con varios, una sola
 * («Despertar y 2 más») que abre Entrenar.
 */
export function pantallaDelGrupo(grupo: readonly AvisoCandidato[], ultimos: ReadonlySet<string>): DatosDePantalla | null {
  // Despertar primero: es el que da nombre a la mañana.
  const finales = grupo
    .filter(a => ultimos.has(a.identifier))
    .sort((a, b) => Number(b.dueno.dibujo === 'despertar') - Number(a.dueno.dibujo === 'despertar'));
  if (finales.length === 0) return null;
  const [primero] = finales;
  // El catálogo manda «GIMNASIO»; en la app se lee «Gimnasio» (visto en el emulador, 2026-12-22).
  const nombre = tituloEnTipoOracion(primero.titulo.replace(ANTES, ''));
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
