import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../../components/Icon';
import { Presionable } from '../../../../components/Presionable';
import { fuentes } from '../../../../theme/fuentes';
import { useResponsive } from '../../../../theme/responsive';
import { useTheme } from '../../../../theme/ThemeContext';
import { PIEZAS_DE_NAVIDAD } from '../../arte/dibujosDePlan';
import { coloresPropiosDePlan, esNavidadEnPlan } from '../../arte/paletaDePlan';

/**
 * «Plan» con el acebo (solo en Navidad) y la pastilla «Planificar» (spec 058 FR-003, piel del 2026-12-22). No trae el botón de claro u
 * oscuro del mockup: el modo se elige en Yo y Plan lo sigue solo.
 */
export function CabeceraDePlan({ rotuloRight, etiquetaRight, onPressRight }: { rotuloRight: string; etiquetaRight: string; onPressRight: () => void }) {
  const { c, mode } = useTheme();
  const { horizontalPadding } = useResponsive();
  const navidad = esNavidadEnPlan();
  const propios = coloresPropiosDePlan(mode, navidad);
  return (
    <View style={[estilos.cabecera, { paddingHorizontal: horizontalPadding }]}>
      <View style={estilos.titulo}>
        <Text style={[estilos.texto, { color: c.textStrong }]} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">
          Plan
        </Text>
        {navidad ? <Image source={PIEZAS_DE_NAVIDAD.acebo} style={estilos.acebo} resizeMode="contain" accessible={false} /> : null}
      </View>
      <Presionable
        onPress={onPressRight}
        accessibilityRole="button"
        accessibilityLabel={etiquetaRight}
        hitSlop={5}
        style={[estilos.boton, { backgroundColor: propios.botonFondo }]}
      >
        <Icon name="settings" size={TAMANO_ICONO.normal} color={propios.botonTinta} />
        <Text style={[estilos.rotulo, { color: propios.botonTinta }]} numberOfLines={1}>
          {rotuloRight}
        </Text>
      </Presionable>
    </View>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12, paddingBottom: 6 },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  texto: { fontFamily: fuentes.redondaFuerte, fontSize: 30, lineHeight: 36, letterSpacing: -1, flexShrink: 1 },
  acebo: { width: 28, height: 28 },
  boton: { minHeight: 40, borderRadius: 100, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 15 },
  rotulo: { fontFamily: fuentes.redondaFuerte, fontSize: 15, letterSpacing: -0.3 },
});
