import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fuentes } from '../theme/fuentes';
import { useTheme } from '../theme/ThemeContext';
import { Presionable } from './Presionable';

export interface OpcionDePestana<T extends string> {
  valor: T;
  etiqueta: string;
  accessibilityLabel?: string;
}

/**
 * Dos o tres opciones como TEXTO, la elegida subrayada en dorado (rediseño de Entrenar, 2026-12-21: el «Siempre | Por semana» del Horario).
 * Mismas props que `ControlSegmentado` (`opciones`, `valor`, `onCambiar`, `rol`, `accessibilityLabel`): es el mismo control con otro dibujo.
 * Cada pestaña mide 48 de alto.
 */
export function PestanasDeTexto<T extends string>({
  opciones,
  valor,
  onCambiar,
  rol = 'radio',
  accessibilityLabel,
}: {
  opciones: readonly OpcionDePestana<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
  rol?: 'tab' | 'radio';
  accessibilityLabel?: string;
}) {
  const { c, t } = useTheme();
  return (
    <View style={estilos.fila} accessibilityRole={rol === 'tab' ? 'tablist' : 'radiogroup'} accessibilityLabel={accessibilityLabel}>
      {opciones.map(opcion => {
        const elegida = opcion.valor === valor;
        return (
          <Presionable
            key={opcion.valor}
            onPress={() => onCambiar(opcion.valor)}
            accessibilityRole={rol}
            accessibilityState={{ selected: elegida, checked: elegida }}
            accessibilityLabel={opcion.accessibilityLabel ?? opcion.etiqueta}
            style={estilos.pestana}
          >
            <Text style={[t.body, estilos.texto, { color: elegida ? c.textStrong : c.textSoft, fontFamily: elegida ? fuentes.redondaFuerte : fuentes.redonda }]}>
              {opcion.etiqueta}
            </Text>
            <View style={[estilos.raya, { backgroundColor: elegida ? c.goldGrad[0] : 'transparent' }]} />
          </Presionable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', gap: 22 },
  pestana: { minHeight: 48, justifyContent: 'center' },
  texto: { fontSize: 16.5, lineHeight: 22, letterSpacing: -0.4 },
  raya: { position: 'absolute', left: 0, right: 0, bottom: 4, height: 2, borderRadius: 2 },
});
