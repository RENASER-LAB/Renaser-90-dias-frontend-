import { useEffect, useState } from 'react';

const MARGEN_MS = 100;

/**
 * `true` cuando ya pasó lo que dura la entrada de un bloque. Al volver de segundo plano Reanimated puede no terminar lo que se monta en
 * ese momento y el bloque quedaba transparente (issue #317): con esto React lo deja visible sin depender de la animación.
 * En Jest tiene un doble en `jest.setup.js`: ahí la entrada es instantánea y no hay nada que asentar.
 */
export function useEntradaAsentada(dura: number, empezo = true): boolean {
  const [asentada, setAsentada] = useState(false);
  useEffect(() => {
    if (!empezo) return;
    const id = setTimeout(() => setAsentada(true), dura + MARGEN_MS);
    return () => clearTimeout(id);
    // Sólo cuando empieza, como la entrada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empezo]);
  return asentada;
}
