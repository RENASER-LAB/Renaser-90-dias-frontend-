import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeContext';

/**
 * Lo que se ve de Plan mientras todavía no se sabe qué interfaz toca (#269): la silueta de la ruta (franja de la semana y tres
 * niveles), con el fondo y el borde del tema. Sin animación propia, sin texto y sin toques: dura lo que tarda una lectura.
 * `accessibilityState.busy` le dice al lector de pantalla que está cargando.
 */
export function EsqueletoDeLaRuta() {
  const { c } = useTheme();
  const bloque = { backgroundColor: c.border };
  const tarjeta = { borderColor: c.border, backgroundColor: c.cardBg };
  return (
    <View testID="plan-esqueleto-de-la-ruta" accessible accessibilityLabel="Cargando tu plan" accessibilityState={{ busy: true }} style={estilos.columna}>
      <View style={[estilos.franja, tarjeta]}>
        <View style={[estilos.linea, bloque, { width: '35%' }]} />
        <View style={[estilos.linea, bloque, { width: '70%', height: 18 }]} />
      </View>
      {[0, 1, 2].map(n => (
        <View key={n} style={[estilos.nivel, tarjeta]}>
          <View style={[estilos.circulo, bloque]} />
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
  franja: { borderWidth: 1, borderRadius: 16, padding: 17, gap: 10, opacity: 0.7 },
  nivel: { borderWidth: 1, borderRadius: 16, padding: 17, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: 0.7 },
  circulo: { width: 48, height: 48, borderRadius: 24 },
  textos: { flex: 1, gap: 8 },
  linea: { height: 12, borderRadius: 6 },
});
