import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../../components/Icon';
import { fuentes } from '../../../../theme/fuentes';
import { useTheme } from '../../../../theme/ThemeContext';
import { tacto } from '../../../../utils/tacto';
import { ETIQUETA_CORTA_EJE, ETIQUETA_EJE, type EjeObjetivo } from '../../types/objetivos.types';
import { iconoDelEje } from '../../utils/iconoDelEje';

/** Cuerpo · Negocio · Relaciones, subrayadas (2026-12-22). Cambiar de eje es frecuente: sin animación, con el «tic» de selección. */
export function PestanasDeEje({ ejes, valor, onCambiar }: { ejes: readonly EjeObjetivo[]; valor: EjeObjetivo; onCambiar: (eje: EjeObjetivo) => void }) {
  const { c } = useTheme();
  return (
    <View style={[estilos.pista, { borderBottomColor: c.divider }]} accessibilityRole="tablist" accessibilityLabel="Eje de tu plan">
      {ejes.map(eje => {
        const elegido = eje === valor;
        const color = elegido ? c.goldInk : c.textSoft;
        return (
          <Pressable
            key={eje}
            onPress={() => {
              if (elegido) return;
              tacto.seleccion();
              onCambiar(eje);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: elegido }}
            accessibilityLabel={ETIQUETA_EJE[eje]}
            style={[estilos.pestana, eje === 'RELACIONES' && estilos.ancha]}
          >
            <View style={estilos.contenido} importantForAccessibility="no-hide-descendants">
              <Icon name={iconoDelEje(eje)} size={TAMANO_ICONO.chico} color={color} />
              <Text style={[estilos.texto, { color, fontFamily: elegido ? fuentes.redondaFuerte : fuentes.redonda }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {ETIQUETA_CORTA_EJE[eje]}
              </Text>
            </View>
            <View style={[estilos.raya, elegido && { backgroundColor: c.gold }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  pista: { flexDirection: 'row', gap: 6, borderBottomWidth: 1 },
  pestana: { flex: 1, minHeight: 48 },
  ancha: { flex: 1.25 },
  contenido: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 2 },
  texto: { fontSize: 15, letterSpacing: -0.4, flexShrink: 1 },
  raya: { height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
});
