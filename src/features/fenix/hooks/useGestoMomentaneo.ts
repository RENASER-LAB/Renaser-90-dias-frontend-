import { useCallback, useEffect, useState } from 'react';

import type { GestoDeAureo } from '../components/Aureo';
import { duracionDelGesto } from '../utils/gestosDeAureo';

/**
 * Un gesto que dura una vuelta del dibujo y se va. Con `activo` en falso (la pantalla no está a la vista o hay una celebración encima) el
 * gesto espera: se ve cuando Áureo vuelve a poder moverse. Pedirlo otra vez lo empieza de nuevo. `inicial`: con el que ya aparece.
 */
export function useGestoMomentaneo(activo = true, inicial: GestoDeAureo | null = null): [GestoDeAureo | null, (gesto: GestoDeAureo) => void] {
  const [pedido, setPedido] = useState<{ gesto: GestoDeAureo } | null>(() => (inicial ? { gesto: inicial } : null));
  useEffect(() => {
    if (!pedido || !activo) return;
    const reloj = setTimeout(() => setPedido(null), duracionDelGesto(pedido.gesto));
    return () => clearTimeout(reloj);
  }, [pedido, activo]);
  const mostrar = useCallback((gesto: GestoDeAureo) => setPedido({ gesto }), []);
  return [pedido?.gesto ?? null, mostrar];
}
