import React, { useEffect, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { useEntradaAsentada } from '../features/auth/hooks/useEntradaAsentada';
import { entradaDelBloque } from '../features/auth/utils/movimientoDelIngreso';
import { CURVA_SALIDA } from '../theme/movimiento';

/** Cuánto queda abierta la entrada desde que se dibuja el primer bloque: los que llegan con los datos todavía entran; después, ya no. */
export const VENTANA_DE_ENTRADA_MS = 1200;
/** Del sexto en adelante entran con el sexto: la cola no se alarga. */
const ULTIMO_ESCALON = 5;
const VISIBLE: ViewStyle = { opacity: 1, transform: [{ translateY: 0 }] };

export type PantallaConEntrada = 'hoy' | 'plan' | 'entrenar';

const vistas = new Set<PantallaConEntrada>();
const abiertas = new Map<PantallaConEntrada, { bloques: number; reloj: ReturnType<typeof setTimeout> }>();

/** ¿Esta pantalla todavía no se mostró desde que se abrió la app? */
export const entradaPendiente = (pantalla: PantallaConEntrada) => !vistas.has(pantalla);

/** Solo para las pruebas: como si la app se acabara de abrir. */
export function reiniciarEntradas() {
  abiertas.forEach(a => clearTimeout(a.reloj));
  abiertas.clear();
  vistas.clear();
}

/** Si todos los bloques se van antes de que cierre la ventana (la Bienvenida reemplazó a Hoy), la pantalla no cuenta como vista. */
function sujetar(pantalla: PantallaConEntrada) {
  const abierta = abiertas.get(pantalla) ?? {
    bloques: 0,
    reloj: setTimeout(() => {
      vistas.add(pantalla);
      abiertas.delete(pantalla);
    }, VENTANA_DE_ENTRADA_MS),
  };
  abierta.bloques += 1;
  abiertas.set(pantalla, abierta);
  return () => {
    abierta.bloques -= 1;
    if (abierta.bloques === 0 && abiertas.get(pantalla) === abierta) {
      clearTimeout(abierta.reloj);
      abiertas.delete(pantalla);
    }
  };
}

/**
 * Un bloque de Hoy, Plan o Entrenar que entra escalonado (28/12: «aparecen de golpe»): opacidad y 8 px hacia arriba, SOLO la primera vez que
 * se muestra la pantalla al abrir la app. Ni al volver a la pestaña ni al refrescar. Los números y «reducir movimiento» (solo un fundido corto)
 * son los del login (`entradaDelBloque`), y como allá el contenido queda visible aunque la animación no corra (issue #317).
 */
export function EntradaDePantalla({
  pantalla,
  indice,
  lista = true,
  style,
  children,
}: {
  pantalla: PantallaConEntrada;
  indice: number;
  /** En falso mientras la pantalla todavía esconde su contenido: la entrada espera. */
  lista?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const [entra] = useState(() => entradaPendiente(pantalla));
  return entra ? (
    <Bloque pantalla={pantalla} indice={indice} lista={lista} style={style}>
      {children}
    </Bloque>
  ) : (
    <View style={style}>{children}</View>
  );
}

function Bloque({ pantalla, indice, lista, style, children }: Required<Pick<React.ComponentProps<typeof EntradaDePantalla>, 'pantalla' | 'indice' | 'lista'>> & { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const { retardo, duracion, recorrido } = entradaDelBloque(Math.min(indice, ULTIMO_ESCALON), useReducedMotion());
  const progreso = useSharedValue(0);
  const [empezo, setEmpezo] = useState(lista);
  if (lista && !empezo) setEmpezo(true);

  useEffect(() => {
    if (!empezo) return;
    const soltar = sujetar(pantalla);
    progreso.set(withDelay(retardo, withTiming(1, { duration: duracion, easing: CURVA_SALIDA, reduceMotion: ReduceMotion.Never })));
    return soltar;
    // Una sola vez: cuando el contenido queda a la vista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empezo]);

  const asentada = useEntradaAsentada(progreso, retardo + duracion, empezo);
  const estilo = useAnimatedStyle(() => ({ opacity: progreso.get(), transform: [{ translateY: (1 - progreso.get()) * recorrido }] }));
  // El animado nunca se quita: ver `useEntradaAsentada`.
  return <Animated.View style={[style, asentada && VISIBLE, estilo]}>{children}</Animated.View>;
}
