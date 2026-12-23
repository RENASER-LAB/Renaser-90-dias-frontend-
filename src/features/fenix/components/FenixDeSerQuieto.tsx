import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { Aureo } from './Aureo';

/**
 * Áureo como ícono de SER (2026-10-06; desde el 2026-12-23, el dorado de toda la app): donde va chico dentro de otro control — el botón
 * flotante, el panel, «Pregúntale a SER» del curso, la hoja de acción de la voz y el recorrido de bienvenida. Foto fija: a ese tamaño el
 * movimiento no se ve. Hasta ese día era el fénix de la entrega Rive con el ánimo del semáforo; el color del semáforo ya se dice en Yo.
 *
 * Decorativo: el control que lo contiene ya dice qué hace, así que el lector de pantalla no lo nombra.
 */
export function FenixDeSerQuieto({ size, style }: { size: number; style?: StyleProp<ViewStyle> }) {
  return <Aureo quieto size={size} style={style} testID="fenix-de-ser-quieto" />;
}
