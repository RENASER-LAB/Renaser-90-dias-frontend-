import { PIEZAS_DE_NAVIDAD, PIEZAS_DE_PLAN, type PiezaDePlan } from '../arte/dibujosDePlan';
import { dibujoDeLaAccion } from '../arte/dibujoDeLaAccion';
import { ETIQUETA_CORTA_EJE, type EjeObjetivo } from '../types/objetivos.types';
import { TEXTO_SE_GUARDARA } from './accionEnEspera';
import { diaCortoDeLaRuta, type ItemDeLoQueViene, type NivelDeLaRuta } from './rutaDelPlan';
import { minutosDeLaHora } from '../../training/utils/listaDelDia';

/**
 * Cómo se ESCRIBE y se dibuja cada nivel en la piel del mockup (2026-12-22). Qué niveles hay, en qué estado están y qué abren sigue
 * decidiéndolo `rutaDelPlan` (spec 058): aquí no se decide nada de negocio.
 */

/** «Hoy · 18:30», «Vie 25 · 08:00», «Hecho · Hoy · 07:00». Los niveles que no son una acción dicen su detalle de siempre. */
export function detalleEnPantalla(nivel: NivelDeLaRuta, hoyIso: string | null): string {
  const accion = nivel.accion;
  // El cofre que todavía no abre dice por qué a la vista (spec 058 FR-019), no solo al tocarlo.
  if (!accion) return nivel.detalle || (nivel.tipo === 'cofre' ? (nivel.motivo ?? '') : '');
  const corto = diaCortoDeLaRuta(accion.fecha, hoyIso);
  const numero = Number(accion.fecha.slice(8, 10));
  const dia = corto === 'Hoy' || !numero ? corto : `${corto} ${numero}`;
  const hora = minutosDeLaHora(accion.horaInicio) === null ? null : (accion.horaInicio as string).slice(0, 5);
  const partes = [nivel.tipo === 'cumplido' ? 'Hecho' : null, dia, hora, nivel.tipo === 'candado' ? 'después de la 1.ª' : null];
  if (accion.pendienteDeEnvio === true && nivel.tipo !== 'candado') partes.push(TEXTO_SE_GUARDARA);
  return partes.filter(Boolean).join(' · ');
}

/** Lo que oye el lector de pantalla (y leen los flujos de Maestro): el título, el detalle de siempre y el estado. */
export function rotuloDelNivel(nivel: NivelDeLaRuta): string {
  const estado = nivel.tipo === 'cumplido' ? 'cumplida' : nivel.tipo === 'candado' ? 'con candado' : nivel.tipo === 'siguiente' ? 'la que sigue' : null;
  return [nivel.titulo, nivel.detalle, estado].filter(Boolean).join(', ');
}

/** #271: se ve tocable todo nivel que abre algo o que dice por qué no (el candado). Solo los cumplidos quedan quietos. */
export function seTocaElNivel(nivel: NivelDeLaRuta): boolean {
  return nivel.alTocar !== null || Boolean(nivel.motivo);
}

/** La lista no dibuja los huecos sin texto que la ruta usa de adorno. */
export function nivelesDeLaLista(niveles: readonly NivelDeLaRuta[]): NivelDeLaRuta[] {
  return niveles.filter(n => n.titulo !== '');
}

/** El dibujo de cada nivel; `null` = el «+» del camino, que lleva su signo. El cofre es un regalo en Navidad y un trofeo el resto del año. */
export function dibujoDelNivel(nivel: NivelDeLaRuta, eje: EjeObjetivo, navidad: boolean) {
  if (nivel.accion) return PIEZAS_DE_PLAN[dibujoDeLaAccion(nivel.accion.titulo, nivel.accion.eje ?? eje)];
  if (nivel.tipo === 'cofre') return navidad ? PIEZAS_DE_NAVIDAD.regalo : PIEZAS_DE_PLAN.trofeo;
  const pieza: PiezaDePlan = nivel.tipo === 'arma' ? 'semana' : nivel.tipo === 'metas' ? 'meta' : nivel.tipo === 'mas' ? 'agendar' : dibujoDeLaAccion(nivel.titulo, eje);
  return PIEZAS_DE_PLAN[pieza];
}

/** «2/5» junto al título de la semana; `null` si no hay nada que contar. */
export function cuentaCorta(avance: { cumplidas: number; total: number }): string | null {
  return avance.total > 0 ? `${avance.cumplidas}/${avance.total}` : null;
}

export interface FilaDeLoQueViene {
  titulo: string;
  detalle: string;
  dibujo: PiezaDePlan;
  esMeta: boolean;
}

/** Cómo se escribe cada fila de «Lo que viene». La meta dice «Día <su plazo> · <eje>» y debajo lo que la persona escribió. */
export function filaDeLoQueViene(item: ItemDeLoQueViene, eje: EjeObjetivo, indiceDeMes: number): FilaDeLoQueViene {
  if (item.tipo === 'meta') {
    const dia = item.detalle.charAt(0).toUpperCase() + item.detalle.slice(1);
    const meta = item.titulo.startsWith('Tu meta: ') ? item.titulo.slice('Tu meta: '.length) : 'Tu meta';
    return { titulo: `${dia} · ${ETIQUETA_CORTA_EJE[eje]}`, detalle: meta, dibujo: 'meta', esMeta: true };
  }
  const detalle = item.detalle.charAt(0).toUpperCase() + item.detalle.slice(1);
  if (item.tipo === 'semana') return { titulo: item.titulo, detalle, dibujo: 'semana', esMeta: false };
  return { titulo: item.titulo, detalle, dibujo: indiceDeMes % 2 === 0 ? 'mapa' : 'montanas', esMeta: false };
}

/**
 * Áureo acompaña lo que sigue: la acción siguiente; sin ninguna, el paso que falta («Escribe tus metas», «Arma tu semana») o la primera
 * acción por agendar. Con todo cumplido no señala nada.
 */
export function nivelQueAcompanaElFenix(niveles: readonly NivelDeLaRuta[]): string | null {
  const hayAcciones = niveles.some(n => n.accion);
  const elegido = niveles.find(n => n.tipo === 'siguiente') ?? niveles.find(n => n.tipo === 'metas' || n.tipo === 'arma' || (n.tipo === 'mas' && !hayAcciones));
  return elegido?.clave ?? null;
}
