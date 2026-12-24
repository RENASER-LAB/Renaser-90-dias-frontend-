import { useEffect, useRef } from 'react';
import {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { CURVA_SALIDA } from '../../../theme/movimiento';
import { debeHacerLaCascada, DURACION_DE_CADA_NIVEL_EN_LA_CASCADA_MS } from '../utils/efectosDeLaRuta';

/**
 * Los efectos de la ruta de Plan (spec 058, FR-014), los mismos para la fila de la lista y la piedra del camino: solo `transform` y
 * `opacity`, en el hilo de la interfaz. Con «Reducir movimiento» nada se anima (el háptico lo pone `useEfectosDeLaRuta`).
 */

/** La cascada de entrada sale una sola vez por sesión: al abrir Plan por primera vez. */
let cascadaYaSalio = false;

export function useCascada(hayNiveles: boolean): boolean {
  const decidida = useRef<boolean | null>(null);
  if (decidida.current === null && hayNiveles) {
    decidida.current = debeHacerLaCascada(cascadaYaSalio, true);
    if (decidida.current) cascadaYaSalio = true;
  }
  return decidida.current === true;
}

export function useEfectosDeUnaPieza({
  cumplido,
  respira,
  retraso,
  pop,
  cofreSeAbrio,
  reducido,
}: {
  cumplido: boolean;
  respira: boolean;
  /** Retraso de la cascada de entrada en ms; `null` = sin cascada. */
  retraso: number | null;
  /** Sube cuando este nivel acaba de cumplirse (0 = no). */
  pop: number;
  cofreSeAbrio: number;
  reducido: boolean;
}) {
  const escala = useSharedValue(1);
  const palomita = useSharedValue(cumplido ? 1 : 0);
  const entrada = useSharedValue(retraso === null ? 1 : 0);
  const brillo = useSharedValue(0);

  // La cascada de entrada: los niveles aparecen uno tras otro, todos dentro de 280 ms.
  useEffect(() => {
    if (retraso === null) return;
    entrada.set(reducido ? 1 : withDelay(retraso, withTiming(1, { duration: DURACION_DE_CADA_NIVEL_EN_LA_CASCADA_MS, easing: CURVA_SALIDA })));
    // Solo al montar: la cascada no se repite.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Un nivel cumplido sin «pop» (por ejemplo, el que ya estaba) se ve con su sello puesto.
  useEffect(() => {
    if (cumplido && pop === 0) palomita.set(1);
    if (!cumplido) palomita.set(0);
  }, [cumplido, pop, palomita]);

  // El «pop» al cumplirse: 0.9 → 1.08 → 1 con resorte suave, y el sello aparece.
  useEffect(() => {
    if (pop === 0) return;
    if (reducido) {
      palomita.set(1);
      return;
    }
    palomita.set(0);
    palomita.set(withDelay(70, withTiming(1, { duration: 200, easing: CURVA_SALIDA })));
    escala.set(withSequence(withTiming(0.9, { duration: 70, easing: CURVA_SALIDA }), withSpring(1.08, { damping: 11, stiffness: 260 }), withSpring(1, { damping: 16, stiffness: 200 })));
  }, [pop, reducido, escala, palomita]);

  // El cofre al abrirse: un rebote pequeño y un brillo dorado, una sola vez.
  useEffect(() => {
    if (cofreSeAbrio === 0 || reducido) return;
    escala.set(withSequence(withTiming(0.88, { duration: 80, easing: CURVA_SALIDA }), withSpring(1.12, { damping: 9, stiffness: 240 }), withSpring(1, { damping: 14, stiffness: 200 })));
    brillo.set(withSequence(withTiming(0.8, { duration: 140, easing: CURVA_SALIDA }), withTiming(0, { duration: 520, easing: CURVA_SALIDA })));
  }, [cofreSeAbrio, reducido, escala, brillo]);

  // El siguiente por hacer «respira» (1 → 1.04, lento) hasta que se toca.
  const respirando = useSharedValue(1);
  useEffect(() => {
    if (respira && !reducido) {
      respirando.set(withRepeat(withSequence(withTiming(1.04, { duration: 1500 }), withTiming(1, { duration: 1500 })), -1));
    } else {
      respirando.set(withTiming(1, { duration: 120, reduceMotion: reducido ? ReduceMotion.Always : ReduceMotion.System }));
    }
  }, [respira, reducido, respirando]);

  const estiloNodo = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() * respirando.get() }] }));
  const estiloEntrada = useAnimatedStyle(() => ({ opacity: entrada.get(), transform: [{ translateY: (1 - entrada.get()) * 8 }] }));
  const estiloSello = useAnimatedStyle(() => ({ opacity: palomita.get(), transform: [{ scale: 0.4 + 0.6 * palomita.get() }] }));
  const estiloBrillo = useAnimatedStyle(() => ({ opacity: brillo.get(), transform: [{ scale: 1 + (1 - brillo.get()) * 0.7 }] }));
  return { estiloNodo, estiloEntrada, estiloSello, estiloBrillo };
}
