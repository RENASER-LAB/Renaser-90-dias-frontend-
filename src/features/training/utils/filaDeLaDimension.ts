/**
 * Lo que dice cada fila de la vista de una dimensión («Espíritu», «Cuerpo»…) y el dial del Horario (rediseño de Entrenar, 2026-12-21,
 * mockup `entrenar-nuevo-habito.html`). Lógica pura: no lee nada del servidor, solo decide qué texto va.
 */

export type MomentoDelDia = 'En pausa' | 'Sin hora' | 'Mañana' | 'Tarde' | 'Noche';

/** El encabezado del grupo al agrupar por hora: lo pausado y lo sin hora van aparte; el resto, por el reloj (antes de las 12, de las 18). */
export function momentoDelDia(minutos: number | null, pausado: boolean): MomentoDelDia {
  if (pausado) return 'En pausa';
  if (minutos === null) return 'Sin hora';
  if (minutos < 12 * 60) return 'Mañana';
  if (minutos < 18 * 60) return 'Tarde';
  return 'Noche';
}

export interface DatosDelEstado {
  pausado: boolean;
  /** La pausa vence hoy («Solo hoy»). */
  pausaSoloHoy: boolean;
  tieneHora: boolean;
  /** Cuántos avisos (alarmas) tiene el hábito. */
  avisos: number;
  /** Los días en que corre no tienen todos la misma hora. */
  horasDistintasPorDia: boolean;
}

/**
 * La segunda parte de «06:00 · Con alarma»: En pausa / Pausa por hoy / Elegir hora / Según el día / Con alarma / Sin alarma.
 * «Con alarma» es que el hábito tiene al menos un aviso; la hora ya va aparte.
 */
export function estadoDeLaFila(d: DatosDelEstado): string {
  if (d.pausado) return d.pausaSoloHoy ? 'Pausa por hoy' : 'En pausa';
  if (!d.tieneHora) return 'Elegir hora';
  if (d.horasDistintasPorDia) return 'Según el día';
  return d.avisos > 0 ? 'Con alarma' : 'Sin alarma';
}

function dosCifras(n: number): string {
  return String(n).padStart(2, '0');
}

/** `HH:mm` de unos minutos desde la medianoche, dando la vuelta al día (06:00 menos 30 = 05:30; 00:10 menos 30 = 23:40). */
export function horaDeMinutos(minutos: number): string {
  const m = ((Math.round(minutos) % 1440) + 1440) % 1440;
  return `${dosCifras(Math.floor(m / 60))}:${dosCifras(m % 60)}`;
}

/** La hora a la que suena un aviso: la del hábito menos su antelación en minutos. `0` = a la hora. */
export function horaDelAviso(minutosDelHabito: number, antelacion: number): string {
  return horaDeMinutos(minutosDelHabito - antelacion);
}

/** El dial del Horario es un reloj de 24 horas (la medianoche arriba): 96 rayas, una cada 15 minutos, y la de cada hora más larga. */
export const RAYAS_DEL_DIAL = 96;
/** El lado de la caja del dibujo y el radio del punto, en sus unidades (las del mockup). */
export const CAJA_DEL_DIAL = 294;
export const RADIO_DEL_PUNTO = 128;

/** Dónde cae el punto (grados desde arriba, en sentido del reloj) y cuántas rayas van encendidas (de la medianoche a la hora elegida). */
export function posicionEnElDial(hora: number, minuto: number): { grados: number; rayasEncendidas: number } {
  const minutos = hora * 60 + minuto;
  return { grados: minutos / 4, rayasEncendidas: Math.floor(minutos / 15) + 1 };
}

/** El centro del punto dentro de un dial de `lado` píxeles. */
export function centroDelPunto(minutos: number, lado: number): { x: number; y: number } {
  const angulo = ((minutos / 4 - 90) * Math.PI) / 180;
  const radio = (RADIO_DEL_PUNTO / CAJA_DEL_DIAL) * lado;
  return { x: lado / 2 + radio * Math.cos(angulo), y: lado / 2 + radio * Math.sin(angulo) };
}

/** ¿El dedo cayó sobre el punto? Solo desde ahí se arrastra: tocar otra parte del dial tiene que seguir desplazando la pantalla. */
export function tocaElPunto(x: number, y: number, minutos: number, lado: number, alcance = 30): boolean {
  const punto = centroDelPunto(minutos, lado);
  return Math.hypot(x - punto.x, y - punto.y) <= alcance;
}

/** Lo más tarde que puede ir un hábito (D-122 del backend: después de las 23:40 no queda tiempo de cumplirlo y el servidor lo rechaza). Igual que la rueda. */
const ULTIMO_MINUTO = 23 * 60 + 40;

/** La hora a la que apunta el dedo, en minutos del día y de 5 en 5 (los minutos sueltos los pone la rueda). Muy cerca del centro no hay hora: `null`. */
export function minutosDesdeElDial(x: number, y: number, lado: number): number | null {
  const dx = x / lado - 0.5;
  const dy = y / lado - 0.5;
  if (Math.hypot(dx, dy) < 0.14) return null;
  const vuelta = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
  return Math.min((Math.round((vuelta * 720) / Math.PI / 5) * 5) % 1440, ULTIMO_MINUTO);
}

/** El siguiente (o el anterior) de una lista, dando la vuelta: las flechas ‹ › del Horario. `null` si no hay otro. */
export function vecinoDe<T>(lista: readonly T[], indice: number, sentido: 1 | -1): T | null {
  if (lista.length < 2 || indice < 0) return null;
  return lista[(indice + sentido + lista.length) % lista.length];
}
