import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import { fuentes } from '../../../theme/fuentes';
import { Icon } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';

/** «Acepto los términos» del último paso de «Solicitar acceso» (mockup del 2026-12-24). La fila entera se toca. */
export function CasillaDeTerminos({ marcada, conError, alCambiar }: { marcada: boolean; conError: boolean; alCambiar: (marcada: boolean) => void }) {
  const { c } = useTheme();
  return (
    <Presionable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcada }}
      accessibilityLabel="Acepto los términos"
      onPress={() => alCambiar(!marcada)}
      style={[styles.fila, { borderColor: conError ? c.danger : marcada ? c.gold : c.divider }]}
    >
      <View style={[styles.caja, { borderColor: marcada ? c.gold : c.textSoft, backgroundColor: marcada ? c.gold : 'transparent' }]}>
        {marcada ? <Icon name="check" size={16} color={c.onGold} /> : null}
      </View>
      <Text style={[styles.texto, { color: c.textStrong }]}>Acepto los términos</Text>
    </Presionable>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingHorizontal: 16, borderWidth: 1.5, borderRadius: 16 },
  caja: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  texto: { flex: 1, fontFamily: fuentes.redondaFuerte, fontSize: 15.5 },
});
