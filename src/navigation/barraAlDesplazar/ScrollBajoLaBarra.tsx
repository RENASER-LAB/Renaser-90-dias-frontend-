import React from 'react';
import { FlatList, ScrollView, StyleSheet, type FlatListProps, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';

import { useEspacioDeLaBarra } from './espacioDeLaBarra';

/**
 * Las listas que pasan por detrás de la barra de pestañas (pedido del dueño, 2026-12-29: «el fondo que se transparente como Uber, para no
 * bloquear lo que viene más abajo»). La barra es solo su píldora, flotando: la lista llega hasta el borde del teléfono y suma ese mismo espacio
 * a su relleno final, así lo último siempre se puede ver y tocar.
 *
 * Se usan igual que un `ScrollView` o un `FlatList`, en la lista PRINCIPAL de una pantalla (la que lleva `useOcultarBarraAlDesplazar`) y siempre
 * que sea lo último de abajo. Con algo fijo debajo (un pie, la caja de escribir) va el `ScrollView` de siempre: la pantalla ya le reserva el lugar;
 * si el pie aparece y se va, `conPie`.
 */
function bajoLaBarra(espacio: number, style: StyleProp<ViewStyle>, contenido: StyleProp<ViewStyle>) {
  const plano = StyleSheet.flatten(contenido) ?? {};
  const propio = plano.paddingBottom ?? plano.paddingVertical ?? plano.padding;
  return {
    style: [style, { marginBottom: -espacio }],
    contentContainerStyle: [contenido, { paddingBottom: (typeof propio === 'number' ? propio : 0) + espacio }],
    scrollIndicatorInsets: { bottom: espacio },
  };
}

export function ScrollBajoLaBarra({ style, contentContainerStyle, conPie = false, ...resto }: ScrollViewProps & { ref?: React.Ref<ScrollView>; conPie?: boolean }) {
  const espacio = useEspacioDeLaBarra();
  return <ScrollView {...resto} {...bajoLaBarra(conPie ? 0 : espacio, style, contentContainerStyle)} />;
}

export function FlatListBajoLaBarra<T>({ style, contentContainerStyle, ...resto }: FlatListProps<T> & { ref?: React.Ref<FlatList<T>> }) {
  return <FlatList {...resto} {...bajoLaBarra(useEspacioDeLaBarra(), style, contentContainerStyle)} />;
}
