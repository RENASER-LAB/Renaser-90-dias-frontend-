import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';

import { enTemporada } from '../../alarmas/temporadas';
import { duracionDelGesto } from '../utils/gestosDeAureo';

/** Lo que Áureo puede estar haciendo. Los nombres dicen el gesto, no la pantalla que lo pide. */
export type GestoDeAureo = 'llega' | 'reposo' | 'saluda' | 'escucha' | 'piensa' | 'habla' | 'celebra';

type Dibujo = { animado: ImageSource; quieto: ImageSource };

const DIBUJOS: Record<GestoDeAureo, Dibujo> = {
  llega: { animado: require('../../../../assets/aureo/llega.avif'), quieto: require('../../../../assets/aureo/reposo-quieto.webp') },
  reposo: { animado: require('../../../../assets/aureo/reposo.avif'), quieto: require('../../../../assets/aureo/reposo-quieto.webp') },
  saluda: { animado: require('../../../../assets/aureo/saluda.avif'), quieto: require('../../../../assets/aureo/saluda-quieto.webp') },
  escucha: { animado: require('../../../../assets/aureo/escucha.avif'), quieto: require('../../../../assets/aureo/escucha-quieto.webp') },
  piensa: { animado: require('../../../../assets/aureo/piensa.avif'), quieto: require('../../../../assets/aureo/piensa-quieto.webp') },
  habla: { animado: require('../../../../assets/aureo/habla.avif'), quieto: require('../../../../assets/aureo/habla-quieto.webp') },
  celebra: { animado: require('../../../../assets/aureo/celebra.avif'), quieto: require('../../../../assets/aureo/celebra-quieto.webp') },
};

const DIBUJOS_DE_NAVIDAD: Record<GestoDeAureo, Dibujo> = {
  llega: { animado: require('../../../../assets/aureo/llega-navidad.avif'), quieto: require('../../../../assets/aureo/reposo-navidad-quieto.webp') },
  reposo: { animado: require('../../../../assets/aureo/reposo-navidad.avif'), quieto: require('../../../../assets/aureo/reposo-navidad-quieto.webp') },
  saluda: { animado: require('../../../../assets/aureo/saluda-navidad.avif'), quieto: require('../../../../assets/aureo/saluda-navidad-quieto.webp') },
  escucha: { animado: require('../../../../assets/aureo/escucha-navidad.avif'), quieto: require('../../../../assets/aureo/escucha-navidad-quieto.webp') },
  piensa: { animado: require('../../../../assets/aureo/piensa-navidad.avif'), quieto: require('../../../../assets/aureo/piensa-navidad-quieto.webp') },
  habla: { animado: require('../../../../assets/aureo/habla-navidad.avif'), quieto: require('../../../../assets/aureo/habla-navidad-quieto.webp') },
  celebra: { animado: require('../../../../assets/aureo/celebra-navidad.avif'), quieto: require('../../../../assets/aureo/celebra-navidad-quieto.webp') },
};

/** `llega` se dibujó en un lienzo de 300 (los demás, de 260) para que quepan las alas abiertas: se pinta más grande y corrido, y calza con el reposo. */
const LIENZO_DE_LA_LLEGADA = { lado: 300 / 260, izquierda: -20 / 260, arriba: -38 / 260 };

/**
 * Áureo, el fénix dorado de la app (2026-12-23, mockup `aureo-dorado.html` aprobado por el dueño). Cada gesto es una animación en bucle que
 * reproduce la imagen nativa: no gasta el hilo de JS ni el de la interfaz. En Navidad lleva su gorro (la misma temporada que Plan).
 *
 * - `quieto`: foto fija. Úsalo en tamaños chicos, en listas y donde ya haya otro Áureo vivo: uno solo se mueve por pantalla.
 * - Con «reducir movimiento» (en Android basta la escala de animación en 0, que varias marcas ponen solas) hace cada gesto UNA vez en su
 *   sitio y se queda en la foto (#364, 28/12: con foto siempre, toda la app se veía plana).
 * - Las animaciones son AVIF (2026-12-29): la cuarta parte de lo que pesaban en WebP con la misma nitidez. Las fotos siguen en WebP a propósito: si
 *   un teléfono no pudiera leer la animación, queda la foto y nunca un hueco.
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
  const enNavidad = enTemporada('navidad', ahora ?? new Date());
  const dibujo = (enNavidad ? DIBUJOS_DE_NAVIDAD : DIBUJOS)[gesto];
  const unaSolaVez = reducido && !quieto;
  const [terminado, setTerminado] = useState<GestoDeAureo | null>(null);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contarUnaVuelta = useCallback(() => {
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setTerminado(gesto), duracionDelGesto(gesto));
  }, [gesto]);
  useEffect(() => {
    if (!unaSolaVez) return;
    contarUnaVuelta();
    return () => {
      if (reloj.current) clearTimeout(reloj.current);
      setTerminado(null);
    };
  }, [unaSolaVez, contarUnaVuelta]);
  const [sinAnimacion, setSinAnimacion] = useState(false);
  const alFallar = useCallback(() => setSinAnimacion(true), []);
  const fijo = quieto || sinAnimacion || (reducido && terminado === gesto);
  const enVuelo = gesto === 'llega' && !fijo;
  /* La llegada tiene otro lienzo: se queda en su último cuadro hasta que el gesto que sigue está dibujado. Con una sola imagen se encogía. */
  const [quedaLaLlegada, setQuedaLaLlegada] = useState(enVuelo);
  if (enVuelo && !quedaLaLlegada) setQuedaLaLlegada(true);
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
      {(enVuelo || quedaLaLlegada) && !sinAnimacion ? (
        <Image
          key="llegada"
          testID="dibujo-de-la-llegada"
          source={(enNavidad ? DIBUJOS_DE_NAVIDAD : DIBUJOS).llega.animado}
          style={[
            estilos.llegada,
            { left: size * LIENZO_DE_LA_LLEGADA.izquierda, top: size * LIENZO_DE_LA_LLEGADA.arriba, width: size * LIENZO_DE_LA_LLEGADA.lado, height: size * LIENZO_DE_LA_LLEGADA.lado },
          ]}
          contentFit="contain"
          autoplay
          onDisplay={enVuelo ? onVisible : undefined}
          onLoad={unaSolaVez && enVuelo ? contarUnaVuelta : undefined}
          onError={alFallar}
        />
      ) : null}
      {enVuelo ? null : (
        <Image
          key="gesto"
          source={fijo ? dibujo.quieto : dibujo.animado} style={{ width: size, height: size }} contentFit="contain" autoplay={!fijo}
          transition={quedaLaLlegada ? 0 : 120}
          onDisplay={() => {
            setQuedaLaLlegada(false);
            onVisible?.();
          }}
          // La vuelta se cuenta desde que el dibujo está en pantalla: en un teléfono lento tarda en cargar.
          onLoad={unaSolaVez && !fijo ? contarUnaVuelta : undefined}
          onError={fijo ? undefined : alFallar}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({ llegada: { position: 'absolute' } });
