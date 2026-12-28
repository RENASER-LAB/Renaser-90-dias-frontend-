/**
 * Antes de la hora, un recordatorio; a la hora, la alarma (dueño, 2026-12-28, probando la 1.8.1: «los de 30 min antes que manden recordatorio con
 * el nombre… hasta llegar la hora; si el usuario no lo hizo, recién sale la alarma»).
 *
 * El recordatorio es una notificación común: dice «En 30 min: Jugo verde», suena una vez con la campana corta y no abre ninguna pantalla. El tono
 * que la persona eligió queda para la alarma.
 */

const ANTES = /^En (\d+) min: /;

/** Cuántos minutos antes de su hora avisa un aviso, por su título (`0` = a la hora). */
export function antelacionDe(titulo: string): number {
  return Number(ANTES.exec(titulo)?.[1] ?? 0);
}

/** El nombre de lo que se avisa, sin el «En N min:». */
export function sinAntelacion(titulo: string): string {
  return titulo.replace(ANTES, '');
}

/** Quien pidió que le avisen antes también tiene la alarma a la hora. Sin ningún aviso, no hay nada. */
export function conLaHora(antelaciones: readonly number[]): number[] {
  return antelaciones.length === 0 || antelaciones.includes(0) ? [...antelaciones] : [...antelaciones, 0];
}
