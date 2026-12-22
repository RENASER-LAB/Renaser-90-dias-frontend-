import { useEffect, useState } from 'react';

import { leerAnimalesDeFase, type AnimalDeFaseApi } from '../api/animalesDeFaseApi';

/**
 * Lo que Administración configuró para el animal de cada fase, por número de fase. Un fallo (sin red,
 * servidor viejo sin el endpoint) no se muestra: devuelve vacío y la tarjeta usa los animales que trae
 * la app. Es un extra, nunca algo que pueda romper Yo.
 */
/** Lo último que se leyó, para quien pide `reutilizar` (Plan): no vuelve a preguntar lo que ya está en memoria. */
let enMemoria: Record<number, AnimalDeFaseApi> | null = null;

export function olvidarAnimalesDeFase() {
  enMemoria = null;
}

export function useAnimalesDeFase({ reutilizar = false }: { reutilizar?: boolean } = {}): Record<number, AnimalDeFaseApi> {
  const [porFase, setPorFase] = useState<Record<number, AnimalDeFaseApi>>(() => (reutilizar ? enMemoria : null) ?? {});
  useEffect(() => {
    if (reutilizar && enMemoria) return;
    let vivo = true;
    leerAnimalesDeFase()
      .then(lista => {
        enMemoria = Object.fromEntries(lista.map(a => [a.fase, a]));
        if (vivo) setPorFase(enMemoria);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [reutilizar]);
  return porFase;
}
