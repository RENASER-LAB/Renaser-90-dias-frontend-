import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { BotonPrincipal, BotonSecundario } from '../../../components/Legible';
import { useTheme } from '../../../theme/ThemeContext';
import { CORREO_DE_SOPORTE } from '../utils/motivosDeDenuncia';
import { TEXTOS_DE_NORMAS } from '../utils/normasAceptadas';
import { TextoDeLasNormas } from './TextoDeLasNormas';

/**
 * «Normas y contacto» (spec 061, FR-031): las normas, el correo de contacto —que Apple pide a la vista— con «Escribir a soporte»
 * (lleva a Tribu, donde está el chat de soporte) y la entrada a «Personas bloqueadas». Se abre desde la cabecera de Comunidad.
 */
export function HojaDeNormasYContacto({
  visible,
  alCerrar,
  alIrASoporte,
  alVerBloqueadas,
  conBloqueos,
}: {
  visible: boolean;
  alCerrar: () => void;
  alIrASoporte: () => void;
  alVerBloqueadas: () => void;
  /** Si el servidor ofrece bloquear: sin eso no hay «Personas bloqueadas». */
  conBloqueos: boolean;
}) {
  const { c, t } = useTheme();
  return (
    <HojaDesdeAbajo visible={visible} alCerrar={alCerrar} titulo={TEXTOS_DE_NORMAS.entrada} tamano="grande" etiquetaCerrar="Cerrar normas y contacto">
      <ScrollView contentContainerStyle={estilos.cuerpo} keyboardShouldPersistTaps="handled">
        <TextoDeLasNormas />
        <View style={estilos.contacto}>
          <Text style={[t.body, { color: c.text, fontSize: 16, lineHeight: 23 }]}>
            Escríbenos a{' '}
            <Text
              accessibilityRole="link"
              onPress={() => void Linking.openURL(`mailto:${CORREO_DE_SOPORTE}`).catch(() => undefined)}
              style={{ color: c.goldInk }}
            >
              {CORREO_DE_SOPORTE}
            </Text>
            .
          </Text>
          <BotonPrincipal etiqueta={TEXTOS_DE_NORMAS.escribirASoporte} onPress={alIrASoporte} />
          {conBloqueos ? <BotonSecundario etiqueta={TEXTOS_DE_NORMAS.bloqueadas} onPress={alVerBloqueadas} /> : null}
        </View>
      </ScrollView>
    </HojaDesdeAbajo>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { paddingHorizontal: 20, paddingBottom: 24, gap: 16 },
  contacto: { gap: 12 },
});
