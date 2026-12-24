/**
 * Cuándo sale la celebración de Plan y qué dice (spec 058 FR-028 y FR-029, mockup `plan-celebracion-animada.html`). Lógica pura: sin React ni red.
 * Lo que no hay no se dibuja: ni cifra en cero inventada ni frase sin sus números.
 */
import { formatearNumero } from '../../utils/cifraDelObjetivo';
import { avanceDelCamino } from '../../utils/pasosDelObjetivo';
import type { EjeObjetivo, RocaMaestraApi } from '../../types/objetivos.types';
import { ETIQUETA_CORTA_EJE } from '../../types/objetivos.types';

export type EscenaDeCelebracion = 'final' | 'casi' | 'semana';

export interface ContenidoDeCelebracion {
  escena: EscenaDeCelebracion;
  ceja: string;
  titulo: string;
  linea: string | null;
  cifras: { valor: string; rotulo: string }[];
  barra: { porcentaje: number; extremos: string[] } | null;
}

/** El día en el que la escena ya terminó y entra el texto (segundos; `AT` y `EX` del mockup). */
export const SEGUNDOS_PARA_EL_TEXTO: Record<EscenaDeCelebracion, number> = { final: 9.25, casi: 7.2, semana: 3.95 };

export interface FinDelPrograma {
  completado: boolean;
  /** Instante ISO de la graduación; `null` si no terminó o el servidor no lo manda. */
  completadoEn: string | null;
  diasDespues: number;
}

function diaLocal(instante: Date): number {
  return instante.getFullYear() * 10_000 + (instante.getMonth() + 1) * 100 + instante.getDate();
}

/**
 * ¿El programa terminó DE VERDAD? El servidor gradúa al LLEGAR al último día (`ParticipacionPrograma.graduarSiLlegoAlUltimoDia`), que todavía se
 * vive, y hoy nadie avanza `postProgramDay` (queda en 0). Terminó si: ya pasó el día de la graduación (o `postProgramDay` ≥ 1), o si en el
 * último día hubo acciones y ya no queda ninguna pendiente.
 */
export function terminoElPrograma(
  fin: FinDelPrograma | null | undefined,
  ahora: Date,
  accionesDeHoy: { leidas: boolean; total: number; pendientes: number },
): boolean {
  if (!fin?.completado || !fin.completadoEn) return false;
  if (fin.diasDespues >= 1) return true;
  const graduacion = new Date(fin.completadoEn);
  if (Number.isNaN(graduacion.getTime())) return false;
  if (diaLocal(graduacion) < diaLocal(ahora)) return true;
  return accionesDeHoy.leidas && accionesDeHoy.total > 0 && accionesDeHoy.pendientes === 0;
}

/** Hasta cuántos días después de terminar la celebración sale sola. */
const DIAS_EN_QUE_SALE_SOLA = 7;

/**
 * ¿Terminó hace poco? A quien había terminado antes de que existiera la celebración no se le pone encima (dueño, 2026-12-24: «la pantalla
 * de cierre no les pongan nada todavía»); la puede abrir desde «Mi recorrido».
 */
export function terminoHacePoco(completadoEn: string, ahora: Date): boolean {
  const dias = (ahora.getTime() - new Date(completadoEn).getTime()) / 86_400_000;
  return dias <= DIAS_EN_QUE_SALE_SOLA;
}

/** La meta de la celebración: la primera, en el orden de los ejes de la persona (su prioridad va primero), con un avance medible. */
export function metaDelFinal(rocas: readonly RocaMaestraApi[], ejes: readonly EjeObjetivo[]): RocaMaestraApi | null {
  for (const eje of ejes) {
    const roca = rocas.find(r => r.eje === eje);
    if (roca && roca.meta != null && roca.porcentaje != null) return roca;
  }
  return null;
}

/**
 * La escena grande es para quien llegó al 100 % en TODAS sus metas. La regla del porcentaje es la de Plan (el que calcula el servidor); una
 * meta sin número no tiene porcentaje y no cuenta.
 */
export function todasLasMetasCumplidas(rocas: readonly RocaMaestraApi[]): boolean {
  const medibles = rocas.filter(r => r.meta != null && r.porcentaje != null);
  return medibles.length > 0 && medibles.every(r => (r.porcentaje as number) >= 100);
}

export function primerNombre(nombre: string | null | undefined): string | null {
  return nombre?.trim().split(/\s+/)[0] || null;
}

const conNombre = (frase: string, nombre: string | null) => (nombre ? `${frase}, ${nombre}` : frase);

export interface DatosDelFinal {
  nombre: string | null | undefined;
  duracionDias: number;
  /** El plazo de SU programa («90 días», «3 meses», «1 año»). */
  plazo: string;
  /** La principal: de ella salen la frase y la barra. */
  meta: RocaMaestraApi | null;
  todasCumplidas: boolean;
  mejorRacha: number | null | undefined;
  puntos: number | null | undefined;
}

function lineaDeLaMetaCumplida(meta: RocaMaestraApi): string | null {
  if (meta.lineaBase == null || meta.avance == null || meta.lineaBase === meta.avance) return null;
  const verbo = meta.avance < meta.lineaBase ? 'Bajaste' : 'Subiste';
  return `${verbo} de ${formatearNumero(meta.lineaBase)} a ${formatearNumero(meta.avance)}${sufijo(meta.unidad)}.`;
}

function sufijo(unidad: string | null): string {
  const u = unidad?.trim() ?? '';
  if (!u) return '';
  return u.startsWith('/') ? u : ` ${u}`;
}

function lineaDelRecorrido(meta: RocaMaestraApi): string | null {
  if (meta.lineaBase == null || meta.avance == null || meta.meta == null) return null;
  const camino = avanceDelCamino(meta.lineaBase, meta.meta, meta.avance);
  if (!camino || camino.recorrido <= 0) return null;
  const u = meta.unidad?.trim() ?? '';
  const unidad = !u ? '' : u.startsWith('/') ? ' puntos' : ` ${u}`;
  return `Avanzaste ${formatearNumero(camino.recorrido)} de los ${formatearNumero(camino.total)}${unidad} de tu meta.`;
}

function barraDeLaMeta(meta: RocaMaestraApi): ContenidoDeCelebracion['barra'] {
  if (meta.porcentaje == null || meta.meta == null || meta.avance == null) return null;
  const extremos = [
    ...(meta.lineaBase != null ? [`Inicio · ${formatearNumero(meta.lineaBase)}`] : []),
    `Hoy · ${formatearNumero(meta.avance)}`,
    `Meta · ${formatearNumero(meta.meta)}`,
  ];
  return { porcentaje: Math.max(0, Math.min(100, meta.porcentaje)), extremos };
}

export function contenidoDelFinal(datos: DatosDelFinal): ContenidoDeCelebracion {
  const nombre = primerNombre(datos.nombre);
  const ceja = `Día ${datos.duracionDias} de ${datos.duracionDias}`;
  if (datos.todasCumplidas && datos.meta) {
    const cifras = [
      { valor: `${datos.duracionDias}`, rotulo: 'Días' },
      ...(datos.mejorRacha ? [{ valor: formatearNumero(datos.mejorRacha), rotulo: 'Mejor racha' }] : []),
      ...(datos.puntos ? [{ valor: formatearNumero(datos.puntos), rotulo: 'Puntos' }] : []),
    ];
    return { escena: 'final', ceja, titulo: conNombre('Llegaste a tu meta', nombre), linea: lineaDeLaMetaCumplida(datos.meta), cifras, barra: null };
  }
  /* «tus 1 año» no se dice. */
  const plazo = datos.plazo.startsWith('1 ') ? `tu ${datos.plazo.slice(2)}` : `tus ${datos.plazo}`;
  return {
    escena: 'casi',
    ceja,
    titulo: conNombre(`Terminaste ${plazo}`, nombre),
    linea: datos.meta ? lineaDelRecorrido(datos.meta) : null,
    cifras: [],
    barra: datos.meta ? barraDeLaMeta(datos.meta) : null,
  };
}

export interface DatosDeLaSemana {
  numeroSemana: number;
  /** Las áreas que tenían la semana armada. */
  ejes: readonly EjeObjetivo[];
  /** De esas áreas juntas; `null` si no se pudo saber. */
  acciones: { hechas: number; total: number } | null;
  /** La nota de la semana: el promedio de las notas de sus áreas. */
  nota: number;
  /** «¿Qué harás la próxima semana?», la última que escribió. */
  correccion: string;
}

export function contenidoDeLaSemana({ numeroSemana, ejes, acciones, nota, correccion }: DatosDeLaSemana): ContenidoDeCelebracion {
  const hay = acciones !== null && acciones.total > 0;
  let linea: string | null = null;
  if (hay && acciones.hechas >= acciones.total) linea = 'Cumpliste todas tus acciones.';
  else if (hay) {
    const plan = correccion.trim().replace(/[.\s]+$/, '');
    linea = `Cumpliste ${acciones.hechas} de ${acciones.total}.${plan ? ` La próxima: ${plan.charAt(0).toLowerCase()}${plan.slice(1)}.` : ''}`;
  }
  const notaEscrita = formatearNumero(Math.round(nota * 10) / 10);
  return {
    escena: 'semana',
    ceja: ejes.length === 1 ? `Semana ${numeroSemana} · ${ETIQUETA_CORTA_EJE[ejes[0]]}` : `Semana ${numeroSemana}`,
    titulo: 'Semana cerrada',
    linea,
    cifras: [...(hay ? [{ valor: `${acciones.hechas}/${acciones.total}`, rotulo: 'Acciones' }] : []), { valor: `${notaEscrita}/10`, rotulo: 'Tu nota' }],
    barra: null,
  };
}
