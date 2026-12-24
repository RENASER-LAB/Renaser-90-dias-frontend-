import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';

import type { AnimalParaLaTarjeta } from '../../../yo/utils/animalConfigurado';

/** La imagen que configuró Administración, en el lugar del animal del dibujo. No recibe toques y el lector de pantalla no la dice. */
export function AnimalDeAdministracion({ imagen, alFallar, lugar }: { imagen: AnimalParaLaTarjeta['imagen']; alFallar: () => void; lugar: ViewStyle }) {
  return (
    <View pointerEvents="none" style={[estilos.lugar, lugar]} importantForAccessibility="no-hide-descendants">
      <Image source={imagen} onError={alFallar} contentFit="contain" contentPosition="bottom" style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
    </View>
  );
}

const estilos = StyleSheet.create({
  lugar: { position: 'absolute' },
});
