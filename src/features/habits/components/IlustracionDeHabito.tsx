import React from 'react';
import { Image, type ImageSourcePropType, type StyleProp, type ImageStyle } from 'react-native';

import {
  ilustracionDeHabito,
  type DatosDeLaIlustracion,
  type IdDeIlustracion,
} from '../utils/ilustracionDeHabito';

/**
 * Las ilustraciones del rediseño de Entrenar (2026-12-21). Son PNG con fondo transparente de 220 px de ancho: sobre el fondo
 * claro y sobre `#181714` se ven igual, así que no llevan disco ni borde (el mockup tampoco).
 */
const FUENTES: Readonly<Record<IdDeIlustracion, ImageSourcePropType>> = {
  despertar: require('../../../../assets/practicas/despertar.png'),
  'agua-tibia-con-limon': require('../../../../assets/practicas/agua-tibia-con-limon.png'),
  gimnasio: require('../../../../assets/practicas/gimnasio.png'),
  'jugo-verde': require('../../../../assets/practicas/jugo-verde.png'),
  'primera-comida': require('../../../../assets/practicas/primera-comida.png'),
  'kilometros-diarios': require('../../../../assets/practicas/kilometros-diarios.png'),
  'ultima-comida': require('../../../../assets/practicas/ultima-comida.png'),
  dormir: require('../../../../assets/practicas/dormir.png'),
  'dia-sin-celular': require('../../../../assets/practicas/dia-sin-celular.png'),
  'clase-diaria': require('../../../../assets/practicas/clase-diaria.png'),
  meditar: require('../../../../assets/practicas/meditar.png'),
  'escritura-nocturna': require('../../../../assets/practicas/escritura-nocturna.png'),
  'post-diario': require('../../../../assets/practicas/post-diario.png'),
  'ritual-manana': require('../../../../assets/practicas/ritual-manana.png'),
  'pastilla-renacer': require('../../../../assets/practicas/pastilla-renacer.png'),
  audioterapia: require('../../../../assets/practicas/audioterapia.png'),
  'ritual-mediodia': require('../../../../assets/practicas/ritual-mediodia.png'),
  'ritual-noche': require('../../../../assets/practicas/ritual-noche.png'),
  'ducha-fria': require('../../../../assets/practicas/ducha-fria.png'),
  'descanso-profundo': require('../../../../assets/practicas/descanso-profundo.png'),
  'ritual-manana-domingo': require('../../../../assets/practicas/ritual-manana-domingo.png'),
  'agua-hidratacion-domingo': require('../../../../assets/practicas/agua-hidratacion-domingo.png'),
  gratitud: require('../../../../assets/practicas/gratitud.png'),
  'dimension-cuerpo': require('../../../../assets/practicas/dimension-cuerpo.png'),
  'dimension-mente': require('../../../../assets/practicas/dimension-mente.png'),
  'dimension-emociones': require('../../../../assets/practicas/dimension-emociones.png'),
  'dimension-espiritu': require('../../../../assets/practicas/dimension-espiritu.png'),
  'dimension-vida-y-negocio': require('../../../../assets/practicas/dimension-vida-y-negocio.png'),
  'dimension-mis-habitos': require('../../../../assets/practicas/dimension-mis-habitos.png'),
  evento: require('../../../../assets/practicas/evento.png'),
  accion: require('../../../../assets/practicas/accion.png'),
};

/** La proporción de los PNG (330 × 300). */
const PROPORCION = 330 / 300;

/**
 * El dibujo de un hábito (o el emblema de una dimensión), solo decorativo: el nombre ya lo dice el texto de al lado, así que
 * el lector de pantalla lo salta. Se da el `ancho`; el alto sale de la proporción.
 */
export function IlustracionDeHabito({
  habito,
  id,
  ancho = 48,
  style,
}: {
  /** Lo que se sabe del hábito: la ilustración se elige con `ilustracionDeHabito`. */
  habito?: DatosDeLaIlustracion;
  /** O el ID ya elegido (galería, emblemas de dimensión). */
  id?: IdDeIlustracion;
  ancho?: number;
  style?: StyleProp<ImageStyle>;
}) {
  const elegida = id ?? ilustracionDeHabito(habito ?? {});
  return (
    <Image
      source={FUENTES[elegida]}
      style={[{ width: ancho, height: Math.round(ancho / PROPORCION) }, style]}
      resizeMode="contain"
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
