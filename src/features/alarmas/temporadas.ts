/**
 * Cuándo se OFRECE cada temporada de tonos (decisión del 2026-12-22). Fechas del teléfono, con los dos días incluidos;
 * una temporada puede cruzar el año.
 *
 * Solo decide qué se ofrece para elegir. Lo que alguien ya eligió no se cambia nunca: su alarma sigue sonando igual y lo
 * sigue viendo elegido fuera de esas fechas (`sonidosQueSeOfrecen`).
 *
 * Una temporada nueva es una línea en `TEMPORADAS`, y sus tonos la nombran en `temporada` (`sonidoDeAlarma.ts`).
 */
export interface Temporada {
  /** `[mes, día]`, con el mes de 1 a 12. */
  desde: readonly [number, number];
  hasta: readonly [number, number];
}

export const TEMPORADAS = {
  navidad: { desde: [12, 1], hasta: [1, 6] },
} as const satisfies Record<string, Temporada>;

export type ClaveDeTemporada = keyof typeof TEMPORADAS;

export function enFechas({ desde, hasta }: Temporada, ahora: Date): boolean {
  // Mes y día como un solo número (1 de diciembre → 1201): se comparan sin mirar el año.
  const hoy = (ahora.getMonth() + 1) * 100 + ahora.getDate();
  const inicio = desde[0] * 100 + desde[1];
  const fin = hasta[0] * 100 + hasta[1];
  return inicio <= fin ? hoy >= inicio && hoy <= fin : hoy >= inicio || hoy <= fin;
}

export function enTemporada(clave: ClaveDeTemporada, ahora: Date): boolean {
  return enFechas(TEMPORADAS[clave], ahora);
}
