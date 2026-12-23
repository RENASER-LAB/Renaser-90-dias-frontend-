import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeContext';

/**
 * Lo que se ve de Plan mientras todavía no se sabe qué interfaz toca (#269): la silueta de la ruta (la franja de la fase, la cabecera de la
 * semana y tres filas), con los colores del tema. Sin animación propia, sin texto y sin toques: dura lo que tarda una lectura.
 * `accessibilityState.busy` le dice al lector de pantalla que está cargando.
 */
export function EsqueletoDeLaRuta() {
  const { c } = useTheme();
  const bloque = { backgroundColor: c.border };
  return (
    <View testID="plan-esqueleto-de-la-ruta" accessible accessibilityLabel="Cargando tu plan" accessibilityState={{ busy: true }} style={estilos.columna}>
      <View style={[estilos.franja, bloque]} />
      <View style={estilos.textos}>
        <View style={[estilos.linea, bloque, { width: '35%' }]} />
        <View style={[estilos.linea, bloque, { width: '70%', height: 20 }]} />
      </View>
      <EsqueletoDeLasFilas />
    </View>
  );
}

/** Tres filas mientras la semana se lee: ocupan lo mismo que la lista, sin salto. */
export function EsqueletoDeLasFilas() {
  const { c } = useTheme();
  const bloque = { backgroundColor: c.border };
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants">
      {[0, 1, 2].map(n => (
        <View key={n} style={estilos.fila}>
          <View style={[estilos.dibujo, bloque]} />
          <View style={estilos.textos}>
            <View style={[estilos.linea, bloque, { width: '60%', height: 16 }]} />
            <View style={[estilos.linea, bloque, { width: '40%' }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  columna: { gap: 14 },
  franja: { width: '100%', aspectRatio: 969 / 198, borderRadius: 16, opacity: 0.6 },
  fila: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 13, opacity: 0.6 },
  dibujo: { width: 47, height: 47, borderRadius: 14 },
  textos: { flex: 1, gap: 8 },
  linea: { height: 12, borderRadius: 6 },
});
