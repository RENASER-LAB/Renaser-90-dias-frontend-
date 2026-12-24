import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import type { DiaDeLaSemana } from '../utils/semanaDeHoy';
import { LlamaDeHoy } from './LlamaDeHoy';
import { letraDeHoy } from './estiloDeHoy';

/**
 * La tira de la semana (spec 063 FR-006): lunes a domingo, la llama en hoy y una marca en los días con todo cumplido. La marca tiene forma
 * (llama, visto bueno o número), no solo color. Tocar un día lleva a Entrenar.
 */
export function TiraDeLaSemana({ semana, onElegir }: { semana: DiaDeLaSemana[]; onElegir: (fecha: string) => void }) {
  const { c } = useTheme();
  return (
    <View style={estilos.tira}>
      <View pointerEvents="none" style={[estilos.linea, { backgroundColor: c.discoNeutro }]} />
      {semana.map(dia => (
        <Presionable
          key={dia.fecha}
          onPress={() => onElegir(dia.fecha)}
          accessibilityRole="button"
          accessibilityLabel={`${dia.etiqueta}. Abrir Entrenar`}
          contenedorStyle={estilos.columna}
          style={estilos.dia}
        >
          <Text maxFontSizeMultiplier={1.2} style={[estilos.rotulo, { color: dia.esHoy ? c.goldInk : c.textStrong }]}>
            {dia.rotulo}
          </Text>
          <View style={[estilos.disco, { backgroundColor: dia.esHoy || dia.completo ? c.goldWash : c.discoNeutro }]}>
            {dia.esHoy ? (
              /* Asoma por arriba del disco, como en el mockup. */
              <View style={estilos.llama}>
                <LlamaDeHoy />
              </View>
            ) : dia.completo ? (
              <Icon name="check" size={TAMANO_ICONO.normal} color={c.goldInk} />
            ) : (
              <Text maxFontSizeMultiplier={1.2} style={[estilos.numero, letraDeHoy.cifras, { color: c.textSoft }]}>
                {dia.numero}
              </Text>
            )}
          </View>
          <View style={[estilos.punto, dia.esHoy && { backgroundColor: c.gold }]} />
        </Presionable>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  tira: { flexDirection: 'row' },
  /* La raya gris que une los días: a la altura del centro de los discos (rótulo 18 + separación 8 + 20). */
  linea: { position: 'absolute', left: '7%', right: '7%', top: 40, height: 12 },
  columna: { flex: 1 },
  dia: { alignItems: 'center', gap: 8, minHeight: 72 },
  rotulo: { fontFamily: fuentes.redondaFuerte, fontSize: 14, lineHeight: 18, letterSpacing: -0.2 },
  disco: { width: '82%', maxWidth: 40, aspectRatio: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  llama: { position: 'absolute', bottom: 0 },
  numero: { fontFamily: fuentes.redondaFuerte, fontSize: 14 },
  punto: { width: 6, height: 6, borderRadius: 3, marginTop: -4 },
});
