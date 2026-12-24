import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { fuentes } from '../../../theme/fuentes';
import { escenaDePlan } from '../../objetivos/arte/dibujosDePlan';
import { esNavidadEnPlan } from '../../objetivos/arte/paletaDePlan';

/** Desde cuántas rayitas se juntan más, para que sigan entrando en su ancho. */
const MUCHAS = 10;

/**
 * La cabecera ilustrada de «Cierra tu día» (mockup `renaser-inicio.html`, 2026-12-22): la escena de la noche, una línea chica,
 * la frase grande y, si hay acciones, una rayita por cada una (llenas las cumplidas). La escena trae sus colores: se ve igual en
 * claro y en oscuro, y el texto va en claro sobre la parte azul, con un velo que la protege en pantallas angostas.
 * Las rayitas no informan nada que la frase no diga. Con adornos solo en Navidad (spec 058 FR-022).
 */
export function BandaDelCierre({ linea, frase, rayitas }: { linea: string; frase: string; rayitas?: { llenas: number; total: number } }) {
  return (
    <View style={estilos.banda}>
      <Image source={escenaDePlan('cierre', esNavidadEnPlan())} style={estilos.escena} resizeMode="cover" accessible={false} />
      <LinearGradient
        colors={['rgba(18,46,80,0.96)', 'rgba(22,54,88,0.9)', 'rgba(22,54,88,0)']}
        locations={[0, 0.4, 0.72]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={estilos.velo}
      />
      <View style={estilos.texto}>
        <Text style={estilos.linea}>{linea}</Text>
        <Text style={estilos.frase}>{frase}</Text>
        {rayitas && rayitas.total > 0 ? (
          <View
            style={[estilos.rayitas, rayitas.total > MUCHAS && estilos.rayitasJuntas]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {Array.from({ length: rayitas.total }, (_, i) => (
              <View key={i} testID={i < rayitas.llenas ? 'rayita-llena' : 'rayita'} style={[estilos.rayita, i < rayitas.llenas && estilos.rayitaLlena]} />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  banda: { width: '100%', minHeight: 112, borderRadius: 20, overflow: 'hidden', justifyContent: 'center', backgroundColor: '#163658' },
  escena: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  velo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  texto: { paddingLeft: 16, paddingRight: 12, paddingVertical: 14, maxWidth: '76%' },
  linea: { color: '#D8EBFF', fontFamily: fuentes.redonda, fontSize: 13.5, lineHeight: 19, fontVariant: ['tabular-nums'] },
  frase: { color: '#FFFFFF', fontFamily: fuentes.redondaFuerte, fontSize: 22, lineHeight: 28, marginTop: 3, fontVariant: ['tabular-nums'] },
  rayitas: { flexDirection: 'row', gap: 4, marginTop: 11, width: 135 },
  rayitasJuntas: { gap: 2 },
  rayita: { flex: 1, height: 5, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.25)' },
  rayitaLlena: { backgroundColor: '#FFC65D' },
});
