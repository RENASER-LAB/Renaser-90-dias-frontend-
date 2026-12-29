import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { marcarSerEnLaCabecera } from '../features/renasia/state/serEnLaCabecera';
import { useTheme } from '../theme/ThemeContext';

/** El ancho del logo en el arranque nativo (`imageWidth` de `expo-splash-screen` en `app.json`): el relevo no se nota. */
const ANCHO_DEL_LOGO = 180;

/**
 * Lo que se ve mientras la app averigua quién entra y qué le toca: el mismo logo, en el mismo sitio, del arranque nativo (dueño, 2026-12-29: la
 * espera en blanco aburre). Sin ruedita ni texto: dura lo que dura una lectura. El botón de SER no se dibuja encima.
 */
export function PantallaDeArranque() {
  const { c, mode } = useTheme();
  useEffect(() => marcarSerEnLaCabecera(), []);
  return (
    <View testID="pantalla-de-arranque" accessibilityLabel="Abriendo la app" style={[estilos.pantalla, { backgroundColor: c.bg }]}>
      <Image source={require('../../assets/splash-icon.png')} style={estilos.logo} resizeMode="contain" fadeDuration={0} tintColor={mode === 'dark' ? c.textStrong : undefined} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  logo: { width: ANCHO_DEL_LOGO, height: ANCHO_DEL_LOGO },
});
