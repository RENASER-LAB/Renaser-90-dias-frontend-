import { useEffect, useState } from 'react';
import type { SharedValue } from 'react-native-reanimated';

const MARGEN_MS = 100;

/**
 * El seguro de una entrada: cuando ya pasó lo que dura, el bloque queda visible aunque la animación no haya terminado. Devuelve `true` desde ahí.
 *
 * - Lleva `progreso` a 1 con el estilo animado TODAVÍA puesto. Quien lo usa no puede cambiarlo por uno fijo: en un teléfono lento este reloj le gana
 *   a la animación, Reanimated deja de actualizar la vista y su último valor (opacidad 0) tapa para siempre al de React. Hoy quedaba en blanco (#384).
 * - El `true` sirve para poner el estilo visible DEBAJO del animado: si la animación nunca corrió, como al volver de segundo plano, manda ese (#317).
 *
 * En Jest tiene un doble en `jest.setup.js`: ahí la entrada es instantánea y no hay nada que asentar.
 */
export function useEntradaAsentada(progreso: SharedValue<number>, dura: number, empezo = true): boolean {
  const [asentada, setAsentada] = useState(false);
  useEffect(() => {
    if (!empezo) return;
    const id = setTimeout(() => {
      progreso.set(1);
      setAsentada(true);
    }, dura + MARGEN_MS);
    return () => clearTimeout(id);
    // Sólo cuando empieza, como la entrada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empezo]);
  return asentada;
}
