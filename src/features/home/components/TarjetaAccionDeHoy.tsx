import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import type { ContenidoDeSiguienteAccion } from '../utils/contenidoDeSiguienteAccion';
import { letraDeHoy } from './estiloDeHoy';
import { TituloDeSeccionDeHoy } from './TituloDeSeccionDeHoy';

/** El botón «Hablar con SER» de la tarjeta; `null` = a esta cuenta todavía no le toca SER y no se dibuja. */
export type BotonDeVozDeLaTarjeta = { apagado: boolean; onTocar: () => void; onMantener?: () => void } | null;

/**
 * «Siguiente acción» de Hoy (spec 063 FR-007, mockup `hoy-fenix.html`): la acción que sigue (o por qué no hay), su meta y dos botones: empezar
 * (o el paso que corresponde) y hablar con SER. «Agenda» y la fila de arriba llevan a Plan. Qué dice lo decide `contenidoDeSiguienteAccion`.
 */
export function TarjetaAccionDeHoy({
  contenido,
  voz,
  alEmpezar,
  alIrAPlan,
}: {
  contenido: ContenidoDeSiguienteAccion;
  voz: BotonDeVozDeLaTarjeta;
  alEmpezar: () => void;
  alIrAPlan: () => void;
}) {
  const { c } = useTheme();
  const esAccion = contenido.destino === 'empezar';
  const resumen = [contenido.titulo, contenido.detalle, contenido.hora, contenido.meta].filter(Boolean).join('. ');

  return (
    <View style={estilos.bloque}>
      <TituloDeSeccionDeHoy titulo={contenido.encabezado} enlace="Agenda" onPress={alIrAPlan} />
      <View style={[estilos.caja, { backgroundColor: c.cardBg, borderColor: c.divider }]}>
        <Presionable onPress={alIrAPlan} accessibilityRole="button" accessibilityLabel={`${resumen}. Abrir Plan`} style={estilos.cita}>
          <View style={estilos.textos}>
            <Text style={[estilos.titulo, { color: c.goldInk }]}>{contenido.titulo}</Text>
            <Text style={[letraDeHoy.nota, { color: c.textSoft }]}>{contenido.detalle}</Text>
          </View>
          {contenido.hora ? (
            <Text maxFontSizeMultiplier={1} style={[estilos.hora, letraDeHoy.cifras, { color: c.textStrong }]}>
              {contenido.hora}
            </Text>
          ) : !esAccion ? (
            <Icon name="calendar" size={TAMANO_ICONO.grande} color={c.textSoft} />
          ) : null}
        </Presionable>
        {contenido.meta ? (
          <Text numberOfLines={2} style={[letraDeHoy.nota, estilos.meta, { color: c.textSoft }]}>
            {contenido.meta}
          </Text>
        ) : null}
        <View style={estilos.botones}>
          <Presionable
            onPress={esAccion ? alEmpezar : alIrAPlan}
            accessibilityRole="button"
            accessibilityLabel={contenido.boton}
            contenedorStyle={estilos.mitad}
            style={[estilos.boton, { backgroundColor: c.goldWash }]}
          >
            <Text style={[letraDeHoy.boton, { color: c.textStrong }]}>{contenido.boton}</Text>
            <View style={estilos.adorno}>
              {/* Dos tarjetas dobladas, como en el mockup: la de atrás es solo adorno. */}
              <View style={[estilos.cuadro, estilos.cuadroDeAtras, { backgroundColor: c.goldGrad[0] }]} />
              <View style={[estilos.cuadro, estilos.cuadroDeAdelante, { backgroundColor: c.goldInk }]}>
                <Icon name={esAccion ? 'play' : 'arrow'} size={TAMANO_ICONO.grande} color={c.bg} />
              </View>
            </View>
          </Presionable>
          {voz ? (
            <Presionable
              onPress={voz.onTocar}
              onLongPress={voz.onMantener}
              disabled={voz.apagado}
              accessibilityRole="button"
              accessibilityLabel="Hablar con SER"
              accessibilityHint={voz.onMantener ? 'Mantén presionado para cerrar la conversación' : undefined}
              accessibilityState={{ disabled: voz.apagado }}
              contenedorStyle={estilos.mitad}
              style={[estilos.boton, { backgroundColor: c.discoNeutro, opacity: voz.apagado ? 0.5 : 1 }]}
            >
              <Text style={[letraDeHoy.boton, { color: c.textStrong }]}>Hablar con SER</Text>
              <View style={estilos.adorno}>
                <View style={[estilos.disco, { backgroundColor: c.bg }]}>
                  <Icon name="audioLines" size={TAMANO_ICONO.grande} color={c.goldInk} />
                </View>
              </View>
            </Presionable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: { gap: 4 },
  caja: { borderWidth: 1, borderRadius: 26, padding: 8, gap: 8 },
  cita: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingTop: 8, minHeight: 60 },
  textos: { flexGrow: 1, flexShrink: 1, flexBasis: 160, gap: 3 },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 19, lineHeight: 22, letterSpacing: -0.7 },
  hora: { fontFamily: fuentes.redondaFuerte, fontSize: 40, lineHeight: 44, letterSpacing: -1.6 },
  meta: { paddingHorizontal: 8 },
  botones: { flexDirection: 'row', gap: 7 },
  mitad: { flex: 1 },
  boton: { flexGrow: 1, minHeight: 88, borderRadius: 18, padding: 13, gap: 8, justifyContent: 'space-between' },
  adorno: { alignItems: 'flex-end' },
  cuadro: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cuadroDeAtras: { position: 'absolute', right: 20, top: -1, transform: [{ rotate: '-9deg' }] },
  cuadroDeAdelante: { transform: [{ rotate: '9deg' }] },
  disco: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
