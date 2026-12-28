/**
 * ¿Lo que acaba de llegar dice lo mismo que ya se tenía? (issue #368). Entrenar pide en segunda tanda la evidencia de las acciones y los
 * eventos de la semana, con la lista ya dibujada: si no traen nada nuevo, se conserva lo de antes y la lista no se dibuja otra vez.
 *
 * Ante la duda dicen que SÍ cambió: dibujar de más cuesta milisegundos; no dibujar un cambio deja la lista vieja.
 */
export function mismosElementos(antes: ReadonlySet<string>, ahora: ReadonlySet<string>): boolean {
  return antes.size === ahora.size && [...ahora].every(x => antes.has(x));
}

/** Compara dos respuestas del servidor enteras, campo por campo y en el mismo orden (son JSON: fechas en texto, sin funciones). */
export function mismaRespuesta(antes: unknown, ahora: unknown): boolean {
  return antes === ahora || JSON.stringify(antes) === JSON.stringify(ahora);
}
