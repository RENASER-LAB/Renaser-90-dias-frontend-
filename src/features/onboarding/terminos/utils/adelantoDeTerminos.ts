import { leerMisTerminos } from '../api/terminosApi';
import type { TerminosDeMiFormacionApi } from '../api/terminosSchemas';

/**
 * Los términos, pedidos A LA VEZ que la sesión al abrir la app y no después (dueño, 2026-12-29: «más rápido»): es una ida y vuelta menos antes de
 * ver algo. El servidor sabe la cuenta y la formación por la sesión, así que la respuesta es la misma.
 *
 * Vale una sola vez, solo para la cuenta que confirmó `/auth/me` y solo un rato: lo pedido para una sesión que no llegó a abrirse nunca se le
 * muestra a otra persona que entre después en ese teléfono.
 */
const VIGENCIA_MS = 20_000;
let adelanto: { lectura: Promise<TerminosDeMiFormacionApi | null>; desde: number; cuenta: string | null } | null = null;

export function adelantarMisTerminos(): void {
  adelanto = { lectura: leerMisTerminos(), desde: Date.now(), cuenta: null };
}

/** La sesión se abrió y es de esta cuenta. */
export function confirmarElAdelanto(cuenta: string): void {
  if (adelanto) adelanto.cuenta = cuenta;
}

export function olvidarElAdelanto(): void {
  adelanto = null;
}

/** La lectura adelantada de esa cuenta, o `null` si hay que pedirla. */
export function tomarElAdelanto(cuenta: string): Promise<TerminosDeMiFormacionApi | null> | null {
  const este = adelanto;
  adelanto = null;
  return este && este.cuenta === cuenta && Date.now() - este.desde < VIGENCIA_MS ? este.lectura : null;
}
