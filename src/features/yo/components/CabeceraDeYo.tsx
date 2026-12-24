import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useResponsive } from '../../../theme/responsive';
import { useTheme } from '../../../theme/ThemeContext';
import { PIEZAS_DE_NAVIDAD } from '../../objetivos/arte/dibujosDePlan';
import { esNavidadEnPlan } from '../../objetivos/arte/paletaDePlan';

/**
 * Las cabeceras de Yo (spec 063, mockup «Pasos»): el título grande en Nunito, como el de Plan.
 * La de la pantalla principal lleva el globo de SER y el engranaje de Ajustes; la de cada sub-vista, la flecha de volver
 * (Ajustes, la X a la derecha). El acebo sale solo en Navidad, donde el mockup pone su adorno.
 */
export function CabeceraDeYo({ antes, onAjustes }: { antes?: React.ReactNode; onAjustes: () => void }) {
  const { c } = useTheme();
  const { horizontalPadding } = useResponsive();
  return (
    <View style={[estilos.cabecera, { paddingHorizontal: horizontalPadding }]}>
      <Text accessibilityRole="header" style={[estilos.tituloPrincipal, { color: c.textStrong }]} numberOfLines={1} adjustsFontSizeToFit>
        Yo
      </Text>
      <View style={estilos.acciones}>
        {antes}
        <Presionable onPress={onAjustes} accessibilityRole="button" accessibilityLabel="Ajustes" style={estilos.boton}>
          <Icon name="settings" size={TAMANO_ICONO.grande} color={c.textStrong} />
        </Presionable>
      </View>
    </View>
  );
}

export function CabeceraDeVista({
  titulo,
  onVolver,
  cerrar = false,
  conAdorno = false,
}: {
  titulo: string;
  onVolver: () => void;
  /** Ajustes: título más chico y una X a la derecha en lugar de la flecha. Hace lo mismo y se llama igual: «Volver». */
  cerrar?: boolean;
  conAdorno?: boolean;
}) {
  const { c } = useTheme();
  const { horizontalPadding } = useResponsive();
  const boton = (
    <Presionable
      onPress={onVolver}
      accessibilityRole="button"
      accessibilityLabel="Volver"
      style={[estilos.boton, cerrar ? estilos.botonDeCerrar : estilos.botonDeVolver]}
    >
      <Icon name={cerrar ? 'close' : 'arrowLeft'} size={TAMANO_ICONO.grande} color={c.textStrong} />
    </Presionable>
  );
  return (
    <View style={[estilos.cabecera, { paddingHorizontal: horizontalPadding }]}>
      {cerrar ? null : boton}
      <View style={estilos.fila}>
        <Text accessibilityRole="header" style={[cerrar ? estilos.tituloDeAjustes : estilos.titulo, { color: c.textStrong }]} numberOfLines={2}>
          {titulo}
        </Text>
        {conAdorno && esNavidadEnPlan() ? <Image source={PIEZAS_DE_NAVIDAD.acebo} style={estilos.acebo} resizeMode="contain" accessible={false} /> : null}
      </View>
      {cerrar ? boton : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8, paddingBottom: 6, minHeight: 56 },
  tituloPrincipal: { fontFamily: fuentes.redondaFuerte, fontSize: 31, lineHeight: 38, letterSpacing: -1.4, flex: 1 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  boton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  botonDeVolver: { marginLeft: -12 },
  botonDeCerrar: { marginRight: -12 },
  fila: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 27, lineHeight: 32, letterSpacing: -1.2, flexShrink: 1 },
  tituloDeAjustes: { fontFamily: fuentes.seminegrita, fontSize: 21, lineHeight: 26, letterSpacing: -0.8, flexShrink: 1 },
  acebo: { width: 26, height: 26 },
});
