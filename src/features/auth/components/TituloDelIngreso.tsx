import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import { useResponsive } from '../../../theme/responsive';
import { fuentes } from '../../../theme/fuentes';
import { useTecladoAbierto } from '../hooks/useTecladoAbierto';

/** El título grande de cada pantalla del ingreso y, si hay, la línea que lo explica (mockup del 2026-12-24). */
export function TituloDelIngreso({ titulo, linea, centrado = false }: { titulo: string; linea?: string; centrado?: boolean }) {
  const { c, t } = useTheme();
  const { isSmall, isShort } = useResponsive();
  const tecladoAbierto = useTecladoAbierto();
  const tamano = tecladoAbierto && isShort ? 26 : isSmall ? 27 : 31;

  return (
    <>
      <Text
        accessibilityRole="header"
        textBreakStrategy="balanced"
        style={[styles.titulo, centrado && styles.centrado, { color: c.textStrong, fontSize: tamano, lineHeight: Math.round(tamano * 1.18) }]}
      >
        {titulo}
      </Text>
      {linea ? <Text style={[t.body, styles.linea, centrado && styles.centrado, { color: c.textSoft }]}>{linea}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  titulo: { fontFamily: fuentes.redondaFuerte, letterSpacing: -0.6 },
  linea: { marginTop: 8 },
  centrado: { textAlign: 'center' },
});
