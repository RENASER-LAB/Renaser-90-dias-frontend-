import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';

import { enTemporada } from '../../alarmas/temporadas';
import { DURACION_DEL_GESTO_MS } from '../utils/gestosDeAureo';

/** Lo que Áureo puede estar haciendo. Los nombres dicen el gesto, no la pantalla que lo pide. */
export type GestoDeAureo = 'reposo' | 'saluda' | 'escucha' | 'piensa' | 'habla' | 'celebra';

type Dibujo = { animado: ImageSource; quieto: ImageSource };

const DIBUJOS: Record<GestoDeAureo, Dibujo> = {
  reposo: { animado: require('../../../../assets/aureo/reposo.webp'), quieto: require('../../../../assets/aureo/reposo-quieto.webp') },
  saluda: { animado: require('../../../../assets/aureo/saluda.webp'), quieto: require('../../../../assets/aureo/saluda-quieto.webp') },
  escucha: { animado: require('../../../../assets/aureo/escucha.webp'), quieto: require('../../../../assets/aureo/escucha-quieto.webp') },
  piensa: { animado: require('../../../../assets/aureo/piensa.webp'), quieto: require('../../../../assets/aureo/piensa-quieto.webp') },
  habla: { animado: require('../../../../assets/aureo/habla.webp'), quieto: require('../../../../assets/aureo/habla-quieto.webp') },
  celebra: { animado: require('../../../../assets/aureo/celebra.webp'), quieto: require('../../../../assets/aureo/celebra-quieto.webp') },
};

const DIBUJOS_DE_NAVIDAD: Record<GestoDeAureo, Dibujo> = {
  reposo: { animado: require('../../../../assets/aureo/reposo-navidad.webp'), quieto: require('../../../../assets/aureo/reposo-navidad-quieto.webp') },
  saluda: { animado: require('../../../../assets/aureo/saluda-navidad.webp'), quieto: require('../../../../assets/aureo/saluda-navidad-quieto.webp') },
  escucha: { animado: require('../../../../assets/aureo/escucha-navidad.webp'), quieto: require('../../../../assets/aureo/escucha-navidad-quieto.webp') },
  piensa: { animado: require('../../../../assets/aureo/piensa-navidad.webp'), quieto: require('../../../../assets/aureo/piensa-navidad-quieto.webp') },
  habla: { animado: require('../../../../assets/aureo/habla-navidad.webp'), quieto: require('../../../../assets/aureo/habla-navidad-quieto.webp') },
  celebra: { animado: require('../../../../assets/aureo/celebra-navidad.webp'), quieto: require('../../../../assets/aureo/celebra-navidad-quieto.webp') },
};

/**
 * Áureo, el fénix dorado de la app (2026-12-23, mockup `aureo-dorado.html` aprobado por el dueño). Cada gesto es una animación en bucle que
 * reproduce la imagen nativa: no gasta el hilo de JS ni el de la interfaz. En Navidad lleva su gorro (la misma temporada que Plan).
 *
 * - `quieto`: foto fija. Úsalo en tamaños chicos, en listas y donde ya haya otro Áureo vivo: uno solo se mueve por pantalla.
 * - Con «reducir movimiento» (en Android basta la escala de animación en 0, que varias marcas ponen solas) hace cada gesto UNA vez en su
 *   sitio y se queda en la foto (#364, 28/12: con foto siempre, toda la app se veía plana).
 * - Sin `etiqueta` es un adorno y el lector de pantalla no lo nombra.
 */
export function Aureo({
  gesto = 'reposo',
  size,
  quieto = false,
  etiqueta,
  style,
  testID = 'aureo',
  ahora,
}: {
  gesto?: GestoDeAureo;
  size: number;
  quieto?: boolean;
  etiqueta?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Solo para probar la temporada. */
  ahora?: Date;
}) {
  const reducido = useReducedMotion();
  const dibujo = (enTemporada('navidad', ahora ?? new Date()) ? DIBUJOS_DE_NAVIDAD : DIBUJOS)[gesto];
  const unaSolaVez = reducido && !quieto;
  const [terminado, setTerminado] = useState<GestoDeAureo | null>(null);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contarUnaVuelta = useCallback(() => {
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setTerminado(gesto), DURACION_DEL_GESTO_MS);
  }, [gesto]);
  useEffect(() => {
    if (!unaSolaVez) return;
    contarUnaVuelta();
    return () => {
      if (reloj.current) clearTimeout(reloj.current);
      setTerminado(null);
    };
  }, [unaSolaVez, contarUnaVuelta]);
  const fijo = quieto || (reducido && terminado === gesto);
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
      <Image
        source={fijo ? dibujo.quieto : dibujo.animado} style={{ width: size, height: size }} contentFit="contain" autoplay={!fijo} transition={120}
        // La vuelta se cuenta desde que el dibujo está en pantalla: en un teléfono lento tarda en cargar.
        onLoad={unaSolaVez && !fijo ? contarUnaVuelta : undefined}
      />
    </View>
  );
}
