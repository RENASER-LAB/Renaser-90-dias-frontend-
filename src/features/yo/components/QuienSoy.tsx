import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';

/** Quién eres, arriba de Yo (spec 063 FR-012): la foto o las iniciales con su aro dorado, el nombre, «formación · rol» y el lápiz. */
export function QuienSoy({
  foto,
  iniciales,
  nombre,
  detalle,
  onEditar,
}: {
  foto: string | null;
  iniciales: string;
  nombre: string;
  /** «formación · rol», con lo que haya. Vacío no deja renglón. */
  detalle: string;
  onEditar: () => void;
}) {
  const { c } = useTheme();
  return (
    <View style={estilos.bloque}>
      <View style={[estilos.aro, { borderColor: c.gold }]}>
        <View style={[estilos.disco, { backgroundColor: c.goldWash }]}>
          {foto ? (
            <Image source={{ uri: foto }} style={estilos.foto} accessibilityLabel="Foto de perfil" />
          ) : (
            <Text maxFontSizeMultiplier={1} style={[estilos.iniciales, { color: c.goldInk }]}>
              {iniciales}
            </Text>
          )}
        </View>
      </View>
      <Text style={[estilos.nombre, { color: c.textStrong }]}>{nombre}</Text>
      {detalle ? <Text style={[estilos.detalle, { color: c.textSoft }]}>{detalle}</Text> : null}
      <Presionable onPress={onEditar} accessibilityRole="button" accessibilityLabel="Editar perfil" contenedorStyle={estilos.lapiz} style={estilos.botonDelLapiz}>
        <Icon name="pencil" size={TAMANO_ICONO.normal} color={c.textStrong} />
      </Presionable>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: { alignItems: 'center', gap: 3 },
  aro: { width: 62, height: 62, borderRadius: 31, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  disco: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  foto: { width: '100%', height: '100%', borderRadius: 27 },
  iniciales: { fontFamily: fuentes.seminegrita, fontSize: 18, lineHeight: 24, letterSpacing: -0.3 },
  nombre: { fontFamily: fuentes.redondaFuerte, fontSize: 24, lineHeight: 30, letterSpacing: -0.9, textAlign: 'center' },
  detalle: { fontFamily: fuentes.regular, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  lapiz: { position: 'absolute', right: -12, top: 12 },
  botonDelLapiz: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
