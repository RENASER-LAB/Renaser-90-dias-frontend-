import React from 'react';
import { Image, StyleSheet, Text, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { Icon, TAMANO_ICONO } from '../../../../components/Icon';
import { Presionable } from '../../../../components/Presionable';
import { useTheme } from '../../../../theme/ThemeContext';
import { fuentes } from '../../../../theme/fuentes';
import { coloresPropiosDePlan, esNavidadEnPlan } from '../../arte/paletaDePlan';

/**
 * La fila de Plan del mockup (2026-12-22): un dibujo de 47, título, detalle y, si se puede tocar, su flecha. La usan la lista de la semana,
 * «Cierra tu día», «Tu 80/20» y «Lo que viene». El dibujo es un adorno: todo lo que dice el estado está también escrito.
 */
export type SelloDeFila = 'cumplido' | 'candado' | 'mas';

export function FilaDePlan({
  dibujo,
  titulo,
  detalle,
  colorTitulo,
  colorDetalle,
  sello,
  apagado = false,
  separador = false,
  alTocar,
  etiqueta,
  estiloDibujo,
  estiloSello,
  alto = 76,
}: {
  dibujo: ImageSourcePropType;
  titulo: string;
  detalle?: string;
  colorTitulo?: string;
  colorDetalle?: string;
  sello?: SelloDeFila;
  /** El dibujo se ve apagado (con candado). */
  apagado?: boolean;
  /** La línea de arriba, desde donde empieza el texto. */
  separador?: boolean;
  /** Sin él, la fila no se toca (y no lleva flecha). */
  alTocar?: () => void;
  /** Lo que oye el lector de pantalla; por defecto, título y detalle. */
  etiqueta?: string;
  estiloDibujo?: StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>;
  estiloSello?: StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>;
  alto?: number;
}) {
  const { c, mode } = useTheme();
  const propios = coloresPropiosDePlan(mode, esNavidadEnPlan());
  const rotulo = etiqueta ?? [titulo, detalle].filter(Boolean).join(', ');
  const contenido = (
    <View style={[estilos.fila, { minHeight: alto }]}>
      {separador ? <View style={[estilos.separador, { backgroundColor: c.divider }]} /> : null}
      <Animated.View style={[estilos.arte, estiloDibujo]}>
        <Image source={dibujo} style={[estilos.imagen, apagado && estilos.apagada]} resizeMode="contain" accessible={false} />
        {sello ? (
          <Animated.View
            style={[
              estilos.sello,
              { borderColor: c.bg, backgroundColor: sello === 'cumplido' ? propios.selloCumplido : sello === 'mas' ? '#FFC14C' : c.placeholderB },
              estiloSello,
            ]}
          >
            <Icon name={sello === 'cumplido' ? 'check' : sello === 'mas' ? 'plus' : 'lock'} size={12} color={sello === 'cumplido' ? '#FFFFFF' : sello === 'mas' ? '#342209' : c.textStrong} />
          </Animated.View>
        ) : null}
      </Animated.View>
      <View style={estilos.texto}>
        <Text style={[estilos.titulo, { color: colorTitulo ?? c.textStrong }]} numberOfLines={3}>
          {titulo}
        </Text>
        {detalle ? (
          <Text style={[estilos.detalle, { color: colorDetalle ?? c.textSoft }]} numberOfLines={3}>
            {detalle}
          </Text>
        ) : null}
      </View>
      {alTocar ? <Icon name="chevron" size={TAMANO_ICONO.chico} color={colorTitulo === c.goldInk ? c.goldInk : c.chevron} /> : null}
    </View>
  );
  return alTocar ? (
    <Presionable onPress={alTocar} accessibilityRole="button" accessibilityLabel={rotulo}>
      {contenido}
    </Presionable>
  ) : (
    <View accessible accessibilityLabel={rotulo}>
      {contenido}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 10 },
  separador: { position: 'absolute', top: 0, right: 0, left: 60, height: 1 },
  arte: { width: 47, height: 47 },
  imagen: { width: 47, height: 47 },
  apagada: { opacity: 0.4 },
  sello: { position: 'absolute', right: -3, bottom: -2, width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  texto: { flex: 1, minWidth: 0, gap: 4 },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 16.5, lineHeight: 21, letterSpacing: -0.3 },
  detalle: { fontFamily: fuentes.redonda, fontSize: 13.6, lineHeight: 17, fontVariant: ['tabular-nums'] },
});
