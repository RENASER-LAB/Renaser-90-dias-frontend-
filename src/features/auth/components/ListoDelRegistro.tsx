import { fuentes } from '../../../theme/fuentes';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import { Presionable } from '../../../components/Presionable';
import { Aureo } from '../../fenix/components/Aureo';
import { tamanoDeAureo } from '../hooks/useMargenDelIngreso';
import { BotonDelIngreso } from './BotonDelIngreso';
import { EntradaEscalonada } from './EntradaEscalonada';
import { MarcoDelIngreso } from './MarcoDelIngreso';
import { TituloDelIngreso } from './TituloDelIngreso';

/**
 * El final de «Solicitar acceso» (spec 051; aspecto del mockup del 2026-12-24): Áureo celebra, «Listo, <nombre>», una línea y «Ir al
 * inicio». «Ver el estado de mi solicitud» es la única forma de saber si la aprobaron mientras no hay sesión; el resultado se dice bajo el texto.
 */
export function ListoDelRegistro({
  nombre,
  aviso,
  error,
  consultando,
  puedeConsultar,
  alIrAlInicio,
  alConsultarEstado,
}: {
  nombre: string;
  aviso: string | null;
  error: string | null;
  consultando: boolean;
  puedeConsultar: boolean;
  alIrAlInicio: () => void;
  alConsultarEstado: () => void;
}) {
  const { c, t } = useTheme();
  const { height } = useWindowDimensions();

  return (
    <MarcoDelIngreso
      centrado
      pie={
        <View>
          {puedeConsultar ? (
            <Presionable
              accessibilityRole="button"
              accessibilityLabel="Consultar el estado de tu solicitud"
              onPress={alConsultarEstado}
              disabled={consultando}
              style={styles.enlace}
            >
              {consultando ? (
                <ActivityIndicator color={c.goldInk} size="small" />
              ) : (
                <Text style={[styles.textoDelEnlace, { color: c.goldInk }]}>Ver el estado de mi solicitud</Text>
              )}
            </Presionable>
          ) : null}
          <BotonDelIngreso etiqueta="Ir al inicio" cargando={false} onPress={alIrAlInicio} />
        </View>
      }
    >
      <EntradaEscalonada indice={0}>
        <Aureo gesto="celebra" size={tamanoDeAureo('celebra', height)} etiqueta="Áureo celebra" style={styles.aureo} />
        <View style={styles.titulo}>
          <TituloDelIngreso titulo={nombre ? `Listo, ${nombre}` : 'Listo'} linea="Te avisaremos cuando aprueben tu acceso." centrado />
        </View>
        {error ? (
          <Text accessibilityLiveRegion="polite" style={[t.small, styles.aviso, { color: c.danger }]}>{error}</Text>
        ) : aviso ? (
          <Text accessibilityLiveRegion="polite" style={[t.small, styles.aviso, { color: c.goldInk }]}>{aviso}</Text>
        ) : null}
      </EntradaEscalonada>
    </MarcoDelIngreso>
  );
}

const styles = StyleSheet.create({
  aureo: { alignSelf: 'center' },
  titulo: { marginTop: 20 },
  aviso: { textAlign: 'center', marginTop: 12 },
  enlace: { alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  textoDelEnlace: { fontFamily: fuentes.redondaFuerte, fontSize: 14, textDecorationLine: 'underline' },
});
