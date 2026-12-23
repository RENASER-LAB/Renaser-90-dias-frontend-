import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { PIEZAS_DE_NAVIDAD } from '../../objetivos/arte/dibujosDePlan';
import { esNavidadEnPlan } from '../../objetivos/arte/paletaDePlan';

const AUREO = require('../../../../assets/rive/phoenix_alegre.png');

/** El celeste de invierno del mockup: solo de día y en Navidad (spec 058 FR-022). */
export const TARJETA_DE_INVIERNO = { fondo: '#E3F3FD', texto: '#11354C' } as const;

/**
 * La recomendación de Áureo en «Tu 80/20» con el diseño del mockup `renaser-inicio.html` (2026-12-22): su nombre, lo que dice, él al
 * costado (con gorro solo en Navidad) y, si hay algo que hacer, un botón. No sabe qué dice ni a dónde lleva el botón.
 */
export function TarjetaDeAureo({
  rotulo,
  texto,
  boton,
  alTocarElBoton,
}: {
  rotulo?: string;
  texto: string;
  boton?: string;
  alTocarElBoton?: () => void;
}) {
  const { c, mode } = useTheme();
  const navidad = esNavidadEnPlan();
  const invierno = navidad && mode === 'light';
  const fondo = invierno ? TARJETA_DE_INVIERNO.fondo : navidad ? c.cardBgAlt : c.goldWash;
  const tinta = invierno ? TARJETA_DE_INVIERNO.texto : c.textStrong;
  return (
    <View style={[estilos.tarjeta, { backgroundColor: fondo }]}>
      <View style={estilos.fila}>
        <View style={estilos.textos}>
          <View style={estilos.firma}>
            <Icon name="sparkles" size={TAMANO_ICONO.chico} color={tinta} />
            <Text style={[estilos.nombre, { color: tinta }]}>Áureo</Text>
          </View>
          {rotulo ? <Text style={[estilos.rotulo, { color: tinta }]}>{rotulo}</Text> : null}
          <Text style={[estilos.dicho, { color: tinta }]}>{texto}</Text>
        </View>
        <Image source={navidad ? PIEZAS_DE_NAVIDAD.aureo : AUREO} style={estilos.aureo} resizeMode="contain" accessible={false} />
      </View>
      {boton && alTocarElBoton ? (
        <Presionable onPress={alTocarElBoton} accessibilityRole="button" accessibilityLabel={boton} style={[estilos.boton, { backgroundColor: c.goldGrad[0] }]}>
          <Text style={[estilos.textoDelBoton, { color: c.onGold }]}>{boton}</Text>
          <Icon name="arrow" size={TAMANO_ICONO.chico} color={c.onGold} />
        </Presionable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { borderRadius: 17, padding: 14, gap: 12 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  textos: { flex: 1, minWidth: 0, gap: 3 },
  firma: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nombre: { fontFamily: fuentes.redondaFuerte, fontSize: 13, lineHeight: 17 },
  rotulo: { fontFamily: fuentes.redonda, fontSize: 13, lineHeight: 18 },
  dicho: { fontFamily: fuentes.redondaFuerte, fontSize: 15, lineHeight: 20 },
  aureo: { width: 72, height: 72 },
  boton: { minHeight: 48, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  textoDelBoton: { fontFamily: fuentes.redondaFuerte, fontSize: 15, lineHeight: 20, flexShrink: 1, textAlign: 'center' },
});
