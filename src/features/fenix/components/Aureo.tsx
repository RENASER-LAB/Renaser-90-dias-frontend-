import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { enTemporada } from '../../alarmas/temporadas';
import { useOrbeALaVista } from '../../renasia/hooks/useOrbeALaVista';
import type { GestoDeAureo } from '../ser/gestosDeSer';
import { SerQuieto } from '../ser/SerQuieto';
import { duracionDelGesto } from '../utils/gestosDeAureo';

export type { GestoDeAureo };

/** Skia se carga con cuidado, como el orbe (`cargarOrbes`): si un teléfono no lo tuviera, queda la foto fija y nunca un hueco. */
function cargarSerVivo(): typeof import('../ser/SerVivo').SerVivo | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('../ser/SerVivo') as typeof import('../ser/SerVivo')).SerVivo;
  } catch {
    return null;
  }
}
const SerVivo = cargarSerVivo();

/**
 * Áureo, el fénix de la app. Desde el 2027-01-02 es «Llama» (spec 067, elegido por el dueño): un dibujo de pocas piezas que se mueve con
 * resortes en vez de una grabación. Cambia de gesto desde la pose en la que esté. En Navidad lleva su gorro (la misma temporada que Plan).
 *
 * - `quieto`: foto fija. Úsalo en tamaños chicos, en listas y donde ya haya otro Áureo vivo: uno solo se mueve por pantalla.
 * - Con «reducir movimiento» (en Android basta la escala de animación en 0, que varias marcas ponen solas) hace cada gesto UNA vez en su
 *   sitio y se queda en la foto (#364, 28/12: con foto siempre, toda la app se veía plana).
 * - La foto fija está debajo hasta que el lienzo vivo pinta su primer cuadro: no hay parpadeo ni hueco.
 * - Con la pestaña o la app fuera de la vista se detiene.
 * - Sin `etiqueta` es un adorno y el lector de pantalla no lo nombra.
 */
export function Aureo({
  gesto = 'reposo',
  size,
  quieto = false,
  etiqueta,
  style,
  testID = 'aureo',
  onVisible,
  ahora,
}: {
  gesto?: GestoDeAureo;
  size: number;
  quieto?: boolean;
  etiqueta?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Cuando el dibujo ya está en pantalla. */
  onVisible?: () => void;
  /** Solo para probar la temporada. */
  ahora?: Date;
}) {
  const reducido = useReducedMotion();
  const aLaVista = useOrbeALaVista();
  const navidad = enTemporada('navidad', ahora ?? new Date());
  const [terminado, setTerminado] = useState<GestoDeAureo | null>(null);
  useEffect(() => {
    if (!reducido || quieto) return;
    const reloj = setTimeout(() => setTerminado(gesto), duracionDelGesto(gesto));
    return () => {
      clearTimeout(reloj);
      setTerminado(null);
    };
  }, [reducido, quieto, gesto]);

  const vivo = SerVivo !== null && !quieto && !(reducido && terminado === gesto);
  const [dibujado, setDibujado] = useState(false);
  if (!vivo && dibujado) setDibujado(false);
  const alVerse = useRef(onVisible);
  useEffect(() => {
    alVerse.current = onVisible;
  }, [onVisible]);
  const alDibujar = useCallback(() => {
    setDibujado(true);
    alVerse.current?.();
  }, []);
  useEffect(() => {
    if (!vivo) alVerse.current?.();
  }, [vivo]);

  return (
    <View
      testID={testID}
      accessible={!!etiqueta}
      accessibilityRole={etiqueta ? 'image' : undefined}
      accessibilityLabel={etiqueta}
      importantForAccessibility={etiqueta ? 'yes' : 'no-hide-descendants'}
      accessibilityElementsHidden={!etiqueta}
      style={[{ width: size, height: size }, style]}
    >
      {vivo && dibujado ? null : <SerQuieto gesto={vivo ? 'reposo' : gesto} size={size} navidad={navidad} />}
      {vivo ? <SerVivo gesto={gesto} size={size} navidad={navidad} activo={aLaVista} alDibujar={alDibujar} /> : null}
    </View>
  );
}
