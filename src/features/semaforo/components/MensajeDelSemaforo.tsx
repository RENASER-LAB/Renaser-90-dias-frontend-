import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { CURVA_SALIDA } from '../../../theme/movimiento';
import type { MensajeDelSemaforo as MensajeDelSemaforoDto } from '../types/semaforo.types';

/** Lo que dura el fundido de entrada: un cambio de aire, no un efecto (la guía manda < 300 ms). */
export const FUNDIDO_DEL_MENSAJE_MS = 180;

/**
 * La entrada es una animación de montaje de Reanimated (`entering`), no un valor compartido animado en un `useEffect`: así la vista nunca
 * puede quedar en opacidad 0 (corregido 2026-10-19, E2E de la spec 006: en Android el mensaje quedaba montado e invisible).
 */
const ENTRADA = FadeIn.duration(FUNDIDO_DEL_MENSAJE_MS).easing(CURVA_SALIDA).reduceMotion(ReduceMotion.System);

/**
 * El mensaje del día (spec 006 del backend), como cita con su línea dorada bajo la franja de «Tu semáforo» (spec 063, mockup «Pasos»).
 * **El texto es del servidor y no se toca.** Ya no lleva el sticker del búho: el único pájaro de la app es Áureo, y está en la franja.
 * Quien lo monte le pone `key={mensaje.id}`.
 */
export function MensajeDelSemaforo({ mensaje }: { mensaje: MensajeDelSemaforoDto }) {
  const { c } = useTheme();
  return (
    <Animated.View style={[estilos.cita, { borderLeftColor: c.gold }]} entering={ENTRADA}>
      <Text style={[estilos.texto, { color: c.text }]}>{mensaje.texto}</Text>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  cita: { borderLeftWidth: 3, paddingLeft: 13, paddingVertical: 6 },
  texto: { fontFamily: fuentes.redonda, fontSize: 16, lineHeight: 21, letterSpacing: -0.4 },
});
