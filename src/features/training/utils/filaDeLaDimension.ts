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

/**
 * Dónde cae el punto del dial (grados desde las 12 en punto, en sentido del reloj) y cuántas de las 60 rayas se encienden: un reloj
 * de 12 horas, como el del mockup.
 */
export function posicionEnElDial(hora: number, minuto: number): { grados: number; rayasEncendidas: number } {
  const fraccion = (((hora % 12) + minuto / 60) / 12) % 1;
  return { grados: fraccion * 360, rayasEncendidas: Math.round(fraccion * 60) };
}

/** El siguiente (o el anterior) de una lista, dando la vuelta: las flechas ‹ › del Horario. `null` si no hay otro. */
export function vecinoDe<T>(lista: readonly T[], indice: number, sentido: 1 | -1): T | null {
  if (lista.length < 2 || indice < 0) return null;
  return lista[(indice + sentido + lista.length) % lista.length];
}
