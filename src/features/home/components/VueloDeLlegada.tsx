import React, { useCallback, useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

/** Lo que tarda en subir: mientras tanto el dibujo (`llega.webp`) tiene las alas abiertas; se posa justo después. */
const SUBIDA_MS = 1150;
/** Si el dibujo tarda en cargar (teléfono lento), Áureo aparece igual: nunca queda un hueco. */
const ESPERA_MAXIMA_MS = 900;
/** Cuando las palabras entran, él ya pasó por encima de donde van. */
const DEMORA_DE_LAS_PALABRAS_MS = 520;

/**
 * La llegada de Áureo a la Bienvenida: sube volando en curva desde abajo y a un lado hasta su sitio (dueño, 29/12: «debe aparecer
 * levantándose, saludando»). Empieza cuando el dibujo ya está en pantalla, para que el aleteo y la subida vayan juntos. Corre en el hilo de
 * la interfaz. Con «reducir movimiento» aparece en su sitio.
 */
export function VueloDeLlegada({ lado, palabras, children }: { lado: number; palabras: SharedValue<number>; children: (alVerse: () => void) => React.ReactNode }) {
  const reducido = useReducedMotion();
  const avance = useSharedValue(reducido ? 1 : 0);
  const visible = useSharedValue(reducido ? 1 : 0);
  const empezar = useCallback(() => {
    if (visible.get() > 0) return;
    visible.set(withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }));
    palabras.set(withDelay(DEMORA_DE_LAS_PALABRAS_MS, withTiming(1, { duration: 260, easing: Easing.out(Easing.quad) })));
    avance.set(withTiming(1, { duration: SUBIDA_MS, easing: Easing.out(Easing.cubic) }));
  }, [avance, visible, palabras]);
  useEffect(() => {
    const reloj = setTimeout(empezar, ESPERA_MAXIMA_MS);
    return () => clearTimeout(reloj);
  }, [empezar]);
  const estilo = useAnimatedStyle(() => {
    const falta = 1 - avance.get();
    return {
      opacity: visible.get(),
      // De lado se corrige más tarde que de alto: por eso la subida es una curva y no una recta.
      transform: [
        { translateX: -lado * 0.42 * falta * (2 - falta) },
        { translateY: lado * 0.95 * falta },
        { rotate: `${9 * falta}deg` },
        { scale: 1 - 0.18 * falta },
      ],
    };
  });
  return <Animated.View style={estilo} testID="vuelo-de-llegada">{children(empezar)}</Animated.View>;
}
