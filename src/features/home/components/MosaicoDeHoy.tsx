import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO, type IconName } from '../../../components/Icon';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { letraDeHoy } from './estiloDeHoy';

/**
 * Un mosaico de «Mi día» (spec 063 FR-008, mockup): el ícono con su rótulo, la cifra grande y una línea corta. Sin `onPress` es solo
 * información. Con la letra grande (`apilado`) ocupa todo el ancho; si queda solo en su fila, también: no deja hueco.
 */
export function MosaicoDeHoy({
  apilado,
  icono,
  rotulo,
  valor,
  sobre,
  linea,
  tono = 'dorado',
  destacado = false,
  onPress,
  accesibilidad,
}: {
  apilado: boolean;
  icono: IconName;
  rotulo: string;
  valor: string | null;
  /** «de 12», junto a la cifra. */
  sobre?: string | null;
  linea: string | null;
  tono?: 'dorado' | 'ok' | 'suave';
  destacado?: boolean;
  onPress?: () => void;
  accesibilidad: string;
}) {
  const { c } = useTheme();
  const colorDelIcono = tono === 'ok' ? c.success : tono === 'suave' ? c.textSoft : c.goldInk;
  const contenido = (
    <>
      <View style={estilos.rotulo}>
        <Icon name={icono} size={TAMANO_ICONO.chico} color={colorDelIcono} />
        <Text style={[estilos.textoDelRotulo, estilos.texto, { color: c.textSoft }]}>{rotulo}</Text>
      </View>
      {valor ? (
        <Text style={[estilos.valor, estilos.texto, letraDeHoy.cifras, { color: c.textStrong }]}>
          {valor}
          {sobre ? <Text style={estilos.sobre}>{` ${sobre}`}</Text> : null}
        </Text>
      ) : null}
      {linea ? (
        <Text numberOfLines={3} style={[letraDeHoy.nota, estilos.linea, estilos.texto, { color: c.textSoft }]}>
          {linea}
        </Text>
      ) : null}
    </>
  );
  const caja = [estilos.mosaico, apilado ? estilos.entero : estilos.medio, { borderColor: c.divider }];
  const fondo = destacado ? c.goldWash : c.cardBg;
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={accesibilidad} style={[caja, { backgroundColor: fondo }]}>
        {contenido}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accesibilidad}
      style={({ pressed }) => [caja, { backgroundColor: pressed ? c.goldWash : fondo }]}
    >
      {contenido}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  mosaico: { borderWidth: 1, borderRadius: 22, minHeight: 100, paddingVertical: 12, paddingHorizontal: 14, gap: 3, alignItems: 'stretch', justifyContent: 'flex-start' },
  medio: { flexBasis: '47%', flexGrow: 1 },
  entero: { width: '100%' },
  rotulo: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  textoDelRotulo: { fontFamily: fuentes.redondaFuerte, fontSize: 13.2, lineHeight: 17, letterSpacing: -0.3, flexShrink: 1 },
  valor: { fontFamily: fuentes.redondaFuerte, fontSize: 29, lineHeight: 33, letterSpacing: -1, marginTop: 3 },
  sobre: { fontSize: 14, letterSpacing: -0.3 },
  linea: { fontSize: 12.5, lineHeight: 16 },
  /* Un padding mínimo en todo texto: el reciclado de vistas de Android con Fabric arrastra el de otro (E-419, `Legible`). */
  texto: { textAlign: 'left', paddingHorizontal: 1 },
});
