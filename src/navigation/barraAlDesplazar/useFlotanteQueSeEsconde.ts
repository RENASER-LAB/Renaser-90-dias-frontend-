import { useEffect, useState } from 'react';
import { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { useBarraInferior } from './BarraInferior';
import { posicionDelFlotante } from './logicaDelFlotante';

/**
 * Lo que necesita un botón flotante sobre las listas para no tapar lo que se lee (issue #224): el estilo animado que lo
 * baja y lo esconde junto con la barra de pestañas, y `escondido` para quitarle los toques mientras no se ve (un botón
 * transparente no puede comerse el toque de lo que hay debajo).
 *
 * Sigue exactamente a la barra: la misma cifra, los mismos 200 ms. Con un lector de pantalla la barra queda fija a la vista
 * y el botón también. Fuera del proveedor (pruebas de una pantalla suelta) no se mueve.
 */
export function useFlotanteQueSeEsconde(lado: 'derecha' | 'izquierda') {
  const barra = useBarraInferior();
  const reducirMovimiento = useReducedMotion();
  const [escondido, setEscondido] = useState(() => barra?.estaEscondida() ?? false);

  useEffect(() => {
    if (!barra) return;
    setEscondido(barra.estaEscondida());
    return barra.suscribir(() => setEscondido(barra.estaEscondida()));
  }, [barra]);

  const escondida = barra?.escondida;
  const altoQueGana = barra?.altoQueGana;
  const estilo = useAnimatedStyle(() => {
    if (!escondida || !altoQueGana) return {};
    const p = posicionDelFlotante({ escondida: escondida.value, altoQueGana: altoQueGana.value, lado, reducirMovimiento });
    return { opacity: p.opacity, transform: [{ translateX: p.translateX }, { translateY: p.translateY }] };
  });

  return { estilo, escondido };
}
