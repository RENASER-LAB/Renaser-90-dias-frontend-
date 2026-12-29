/**
 * Las reglas de la Bienvenida de Hoy (spec 063 FR-004): una vez al día por persona, solo al abrir la app en Hoy y nunca si la trajo un aviso,
 * una alarma, el widget o un enlace. Puras; el almacenamiento y la pantalla van aparte.
 */
import type { IdDeIlustracion } from '../../habits/utils/ilustracionDeHabito';

/** ¿La URL con la que arrancó la app es un enlace que lleva a algún lado? La del cliente de desarrollo y la raíz de la web no lo son. */
export function esUnaLlegadaPorEnlace(url: string | null | undefined): boolean {
  if (!url || url.includes('expo-development-client')) return false;
  const partes = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(\?[^#]*)?/i.exec(url);
  if (!partes) return false;
  const [, esquema, anfitrion, ruta, consulta] = partes;
  const sinRuta = ruta === '' || ruta === '/';
  if (/^https?$/i.test(esquema) || /^exps?$/i.test(esquema)) return !sinRuta && ruta !== '/--/' ? true : Boolean(consulta);
  return Boolean(anfitrion) || !sinRuta || Boolean(consulta);
}

export function tocaLaBienvenida({ vistaEl, hoy, llegoPorOtroLado }: { vistaEl: string | null; hoy: string; llegoPorOtroLado: boolean }): boolean {
  return !llegoPorOtroLado && vistaEl !== hoy;
}

/** El adorno de la hora del día (no es el clima): amanece, sol o luna, con las ilustraciones pintadas de Entrenar (dueño, 29/12: el de línea «se ve IA»). */
export function adornoDeLaHora(hora: number): IdDeIlustracion {
  if (hora >= 5 && hora < 12) return 'ritual-manana';
  if (hora >= 12 && hora < 18) return 'ritual-mediodia';
  return 'ritual-noche';
}

/** Cuánto del recorrido hay que arrastrar, o a qué velocidad (dp/ms) soltar, para empezar. */
export const UMBRAL_DE_RECORRIDO = 0.6;
export const UMBRAL_DE_VELOCIDAD = 0.5;

export function alSoltarElDeslizador({ x, max, vx }: { x: number; max: number; vx: number }): 'empezar' | 'volver' {
  if (max <= 0) return 'volver';
  if (x >= max * UMBRAL_DE_RECORRIDO) return 'empezar';
  return vx >= UMBRAL_DE_VELOCIDAD && x > 0 ? 'empezar' : 'volver';
}
