import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { aireDebajoDeLaBarra } from '../../../components/TabBar';
import { CURVA_SALIDA } from '../../../theme/movimiento';
import { useTheme } from '../../../theme/ThemeContext';
import { leerDibujos } from '../../alarmas/pantalla/dibujosDeHabito';
import { MOMENTO_MS } from '../../habits/celebracion/momentoDelHabito';
import { alCumplirUnHabito } from '../../habits/eventos/habitoCumplido';
import { gestoAlCumplir } from '../utils/gestosDeAureo';
import { Aureo, type GestoDeAureo } from './Aureo';

const LADO = 118;
/** El disco de atrás, del color del fondo: sin él se mezcla con los íconos y las horas de la lista. Áureo sobresale por arriba. */
const DISCO = 104;
/** Alto de la píldora de pestañas, con el aire que la separa del contenido. */
const SOBRE_LA_BARRA = 64;
/** Alcanza para el saludo entero o los dos saltos. */
const A_LA_VISTA_MS = 3000;
const SALIDA_MS = 220;
/** Sube cuando el dibujo ya está; si tarda más que esto, sube igual. */
const ESPERA_DEL_DIBUJO_MS = 500;

/**
 * Al registrar un hábito, Áureo se asoma por la esquina, celebra y se va (pedido del dueño, 2026-12-29: «más animaciones, aprovechar las
 * poses que tenemos para registrar»). Sale donde se haya registrado (Entrenar, Hoy, la foto, SER), va a la izquierda para no pisar el botón
 * de SER, no recibe toques ni tapa la barra, y no dice nada: los puntos ya los muestra la fila.
 *
 * Varios seguidos no se apilan: el último empieza de nuevo. Los que confirma la cola al volver la señal no lo despiertan (llegan juntos y
 * la persona ya los vio hechos). Si toca la pantalla de «¡Día completo!», el anfitrión la muestra en su lugar.
 */
export function AureoQueAsoma() {
  const { c, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const reducido = useReducedMotion();
  const [asomo, setAsomo] = useState<{ vez: number; gesto: GestoDeAureo } | null>(null);
  const dentro = useSharedValue(0);

  useEffect(() => {
    let vigente = true;
    let vez = 0;
    let espera: ReturnType<typeof setTimeout> | null = null;
    const quitar = alCumplirUnHabito(cumplido => {
      if (cumplido.desdeLaCola) return;
      const esta = ++vez;
      if (espera) clearTimeout(espera);
      void leerDibujos().then(dibujos => {
        if (!vigente || esta !== vez) return;
        const gesto = gestoAlCumplir(cumplido.habitoId ? dibujos[cumplido.habitoId] : undefined);
        espera = setTimeout(() => setAsomo({ vez: esta, gesto }), MOMENTO_MS.esperaHoja);
      });
    });
    return () => {
      vigente = false;
      quitar();
      if (espera) clearTimeout(espera);
    };
  }, []);

  /* Sube cuando el dibujo ya está en pantalla (si no, asoma el disco vacío) y se va solo. Uno nuevo reinicia la cuenta. */
  const subir = useCallback(() => {
    dentro.set(reducido ? withTiming(1, { duration: MOMENTO_MS.fundido }) : withSpring(1, { duration: 460, dampingRatio: 0.72 }));
  }, [dentro, reducido]);
  useEffect(() => {
    if (!asomo) return;
    const alFin = setTimeout(subir, ESPERA_DEL_DIBUJO_MS);
    const irse = setTimeout(() => dentro.set(withTiming(0, { duration: SALIDA_MS, easing: CURVA_SALIDA })), A_LA_VISTA_MS);
    const quitar = setTimeout(() => setAsomo(null), A_LA_VISTA_MS + SALIDA_MS);
    return () => {
      clearTimeout(alFin);
      clearTimeout(irse);
      clearTimeout(quitar);
    };
  }, [asomo, dentro, subir]);

  const estilo = useAnimatedStyle(() => {
    const d = dentro.get();
    if (reducido) return { opacity: d };
    return { opacity: Math.min(1, d * 3), transform: [{ translateY: (1 - d) * LADO }, { rotate: `${(1 - d) * -10}deg` }] };
  });

  if (!asomo) return null;
  return (
    <View
      testID="aureo-que-asoma"
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[estilos.caja, { bottom: aireDebajoDeLaBarra(insets.bottom) + SOBRE_LA_BARRA }]}
    >
      <Animated.View style={estilo}>
        <View style={[estilos.disco, { backgroundColor: c.bg, borderColor: c.gold }, mode === 'light' && estilos.sombra]} />
        <Aureo key={asomo.vez} gesto={asomo.gesto} size={LADO} testID="aureo-asomado" onVisible={subir} />
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { position: 'absolute', left: 14, width: LADO, height: LADO },
  disco: { position: 'absolute', bottom: -4, left: (LADO - DISCO) / 2, width: DISCO, height: DISCO, borderRadius: DISCO / 2, borderWidth: 2 },
  sombra: { shadowColor: '#3B2A10', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
});
