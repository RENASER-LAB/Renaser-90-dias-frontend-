/**
 * La línea que acompaña a cada eje en «Agendar mis acciones» (28/11, pedido del dueño: un eje sin acciones no debe decir solo
 * «Semana 1»; que diga qué falta). Lógica pura, con pruebas.
 *
 * El título del objetivo semanal a veces es solo el rótulo genérico «Semana 1» (la persona no escribió nada): no dice nada útil, así que
 * se cambia por lo que falta hacer. Si el título es de verdad un objetivo, se muestra tal cual.
 */
const TITULO_GENERICO = /^\s*semana\s*\d+\s*$/i;

export function lineaDelEje({
  titulo,
  acciones,
  topeAlcanzado,
}: {
  titulo: string | null | undefined;
  /** Cuántas acciones tiene el eje ese día (las que ya estaban más las que se eligen). */
  acciones: number;
  topeAlcanzado: boolean;
}): string {
  const propio = (titulo ?? '').trim();
  const esGenerico = propio === '' || TITULO_GENERICO.test(propio);
  if (!esGenerico) return propio;
  if (acciones === 0) return 'Sin acciones este día: elige una o escribe la tuya.';
  return topeAlcanzado ? 'Llegaste a tres acciones.' : 'Puedes sumar hasta tres.';
}
