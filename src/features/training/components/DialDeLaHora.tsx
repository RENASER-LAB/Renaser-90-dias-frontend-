import React, { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';
import {
  CAJA_DEL_DIAL,
  RADIO_DEL_PUNTO,
  RAYAS_DEL_DIAL,
  minutosDesdeElDial,
  posicionEnElDial,
  tocaElPunto,
} from '../utils/filaDeLaDimension';

const MITAD = CAJA_DEL_DIAL / 2;
/** Las 96 rayas. Aparte y memorizadas: al arrastrar el punto cambian cada 15 minutos, no en cada paso. */
const Rayas = React.memo(function Rayas({ encendidas, color, apagada }: { encendidas: number; color: string; apagada: string }) {
  return (
    <>
      {Array.from({ length: RAYAS_DEL_DIAL }, (_, i) => (
        <Path
          key={i}
          d={`M0 -132v${i % 4 ? 7 : 14}`}
          transform={`rotate(${i * (360 / RAYAS_DEL_DIAL)})`}
          stroke={i < encendidas ? color : apagada}
          strokeWidth={i % 4 ? 2 : 3}
          strokeLinecap="round"
        />
      ))}
    </>
  );
});

/** Cuánto hay que deslizar la ilustración para pasar a otro hábito. */
const DESLIZAR_PARA_PASAR = 28;

/**
 * El dial del Horario (rediseño de Entrenar, 2026-12-21, mockup `entrenar-nuevo-habito.html`): un reloj de 24 horas alrededor de la
 * ilustración del hábito, con las rayas encendidas hasta la hora elegida y un punto dorado sobre ella.
 *
 * - **Arrastrar el punto** cambia la hora de 5 en 5 minutos, con un toque háptico al pasar cada cuarto de hora. Solo se agarra DESDE el punto:
 *   el resto del dial sigue desplazando la pantalla.
 * - **Deslizar la ilustración** a un lado pasa al hábito anterior o al siguiente, igual que las flechas.
 *
 * El lector de pantalla lo salta: la hora la dicen (y la cambian) los dígitos grandes de abajo, y los hábitos, las flechas.
 */
export function DialDeLaHora({
  hora,
  minuto,
  lado = 188,
  alCambiar,
  alSoltar,
  alPasar,
  children,
}: {
  hora: number;
  minuto: number;
  lado?: number;
  /** Mientras se arrastra el punto: los minutos del día. */
  alCambiar?: (minutos: number) => void;
  alSoltar?: () => void;
  /** Deslizó la ilustración: `1` = el siguiente, `-1` = el anterior. */
  alPasar?: (sentido: 1 | -1) => void;
  children?: React.ReactNode;
}) {
  const { c } = useTheme();
  const { grados, rayasEncendidas } = posicionEnElDial(hora, minuto);

  /* Lo que el gesto necesita leer al momento: el `PanResponder` se crea una sola vez. */
  const vivo = useRef({ minutos: 0, lado, alCambiar, alSoltar, alPasar });
  vivo.current = { minutos: hora * 60 + minuto, lado, alCambiar, alSoltar, alPasar };
  const arrastrandoElPunto = useRef(false);
  /**
   * Dónde está el dial en la pantalla, tomado al apoyar el dedo. Al arrastrar se mide desde ahí con `pageX/Y`: en Android, `locationX/Y` pasa a ser
   * respecto de la vista que quede debajo del dedo, y al salirse del dial (el punto está a 12 px del borde) la hora saltaba.
   */
  const origen = useRef({ x: 0, y: 0 });

  const gestos = useMemo(() => {
    const mover = (x: number, y: number) => {
      const { minutos, lado: ancho, alCambiar: avisar } = vivo.current;
      const nuevos = minutosDesdeElDial(x, y, ancho);
      if (nuevos === null || nuevos === minutos) return;
      if (Math.floor(nuevos / 15) !== Math.floor(minutos / 15)) tacto.seleccion();
      avisar?.(nuevos);
    };
    return PanResponder.create({
      // Regla §3 de `.arnes/AGENTS.md`: una vez agarrado el punto, el desplazamiento de la pantalla no se lo roba.
      onStartShouldSetPanResponderCapture: e => {
        const { locationX, locationY, pageX, pageY } = e.nativeEvent;
        origen.current = { x: pageX - locationX, y: pageY - locationY };
        arrastrandoElPunto.current = Boolean(vivo.current.alCambiar) && tocaElPunto(locationX, locationY, vivo.current.minutos, vivo.current.lado);
        return arrastrandoElPunto.current;
      },
      // El resto del dial toma el toque al apoyar el dedo, no al moverlo: el `Modal` de React Native se lo queda desde el inicio y, si no, nunca llegaría
      // a preguntarle a este. Como no bloquea lo nativo, deslizar hacia arriba o abajo sigue desplazando la pantalla (Android se lo quita).
      onStartShouldSetPanResponder: () => Boolean(vivo.current.alPasar),
      onPanResponderTerminationRequest: () => !arrastrandoElPunto.current,
      onShouldBlockNativeResponder: () => arrastrandoElPunto.current,
      onPanResponderGrant: () => {
        if (arrastrandoElPunto.current) tacto.seleccion();
      },
      onPanResponderMove: e => {
        if (arrastrandoElPunto.current) mover(e.nativeEvent.pageX - origen.current.x, e.nativeEvent.pageY - origen.current.y);
      },
      onPanResponderRelease: (_e, g) => {
        if (arrastrandoElPunto.current) {
          arrastrandoElPunto.current = false;
          vivo.current.alSoltar?.();
          return;
        }
        if (Math.abs(g.dx) > DESLIZAR_PARA_PASAR && Math.abs(g.dx) > Math.abs(g.dy)) vivo.current.alPasar?.(g.dx < 0 ? 1 : -1);
      },
      onPanResponderTerminate: () => {
        if (arrastrandoElPunto.current) vivo.current.alSoltar?.();
        arrastrandoElPunto.current = false;
      },
    });
  }, []);

  return (
    <View
      testID="dial-de-la-hora"
      style={{ width: lado, height: lado, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={lado} height={lado} viewBox={`${-MITAD} ${-MITAD} ${CAJA_DEL_DIAL} ${CAJA_DEL_DIAL}`}>
          <Rayas encendidas={rayasEncendidas} color={c.gold} apagada={c.border} />
          <G transform={`rotate(${grados})`}>
            <Circle cx={0} cy={-RADIO_DEL_PUNTO} r={16} fill={c.bg} />
            <Circle cx={0} cy={-RADIO_DEL_PUNTO} r={12.5} fill={c.gold} />
            <Circle cx={0} cy={-RADIO_DEL_PUNTO} r={4.25} fill={c.bg} />
          </G>
        </Svg>
      </View>
      <View pointerEvents="none">{children}</View>
      {/* Encima de todo y sin hijos: así, al apoyar el dedo, `locationX/Y` son las del dial entero. */}
      <View style={StyleSheet.absoluteFill} {...gestos.panHandlers} />
    </View>
  );
}
