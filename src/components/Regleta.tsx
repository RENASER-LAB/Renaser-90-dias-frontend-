import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeContext';
import type { Palette } from '../theme/tokens';

const RAYAS = 51;

/**
 * La regleta de avance (2026-12-14, mockup `aprendiz.html`): 51 rayas, una larga cada cinco, llenas hasta donde va. Es un dibujo: la cifra la
 * dice el texto de al lado.
 */
export function Regleta({ avance, paleta }: { avance: number; paleta?: Palette }) {
  const tema = useTheme();
  const c = paleta ?? tema.c;
  const hasta = Math.min(1, Math.max(0, avance)) * (RAYAS - 1);
  return (
    <View style={estilos.regleta} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: RAYAS }, (_, i) => (
        <View
          key={i}
          style={[estilos.raya, i % 5 === 0 && estilos.larga, { backgroundColor: i <= hasta ? c.gold : c.borderStrong, opacity: i <= hasta ? 1 : 0.55 }]}
        />
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  regleta: { flex: 1, height: 21, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  raya: { width: 1.6, height: 11, borderRadius: 1 },
  larga: { height: 18 },
});
