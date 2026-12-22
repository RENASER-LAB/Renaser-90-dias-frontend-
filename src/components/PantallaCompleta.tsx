import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fuentes } from '../theme/fuentes';
import { useTheme } from '../theme/ThemeContext';
import { useResponsive } from '../theme/responsive';
import { CabeceraConSerifa } from './CabeceraConSerifa';
import { Icon, TAMANO_ICONO } from './Icon';
import { Presionable } from './Presionable';
import { ModalConZonaSegura } from './ModalConZonaSegura';

/**
 * Una pantalla completa que se abre encima de la actual (rediseño de Entrenar, 2026-12-21): cabecera con la flecha de volver y el
 * título con serifa, el cuerpo y, si hace falta, un pie fijo (el botón dorado). Reemplaza a la hoja que subía desde abajo en
 * «Planificar <dimensión>», el Horario y el Nuevo hábito.
 *
 * El gesto de volver del sistema (regla §6 de `.arnes/AGENTS.md`) hace lo mismo que la flecha: `alVolver` si hay un paso anterior y
 * `alCerrar` si no. Nunca deja que cierre la app desde acá. Un modal de pantalla completa ya tapa la barra de pestañas: las pantallas
 * de «Tus prácticas» que deben mostrarla no usan este componente.
 */
type PropsDePantalla = {
  visible: boolean;
  /** Cierra la pantalla entera. */
  alCerrar: () => void;
  /** Vuelve un paso (de un hábito a la lista). Con él, la flecha y el atrás del sistema hacen esto en vez de cerrar. */
  alVolver?: () => void;
  titulo: string;
  etiquetaVolver?: string;
  derecha?: React.ReactNode;
  pie?: React.ReactNode;
  /** `serifa`: flecha y título con serifa. `formulario`: título en negrita a la izquierda y × a la derecha (el «Nuevo hábito» del mockup). */
  variante?: 'serifa' | 'formulario';
  children: React.ReactNode;
};

export function PantallaCompleta(props: PropsDePantalla) {
  const volver = props.alVolver ?? props.alCerrar;
  return (
    <ModalConZonaSegura
      visible={props.visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={volver}
    >
      <ContenidoDeLaPantalla {...props} volver={volver} />
    </ModalConZonaSegura>
  );
}

/** Va adentro del `Modal` para leer los márgenes de SU zona segura (en iOS el `Modal` es otra ventana). */
function ContenidoDeLaPantalla({
  titulo,
  etiquetaVolver,
  derecha,
  pie,
  variante = 'serifa',
  children,
  volver,
}: PropsDePantalla & { volver: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  return (
    <View style={[estilos.raiz, { backgroundColor: c.bg, paddingTop: insets.top }]} accessibilityViewIsModal>
      {/* En tablet, la columna centrada de 560 de toda la app (regla §2): sin esto las filas iban de lado a lado. */}
      <View style={[estilos.columna, { maxWidth: contentMaxWidth }]}>
      {variante === 'formulario' ? (
        <View style={[estilos.barraDeFormulario, { paddingHorizontal: horizontalPadding }]}>
          <Text accessibilityRole="header" numberOfLines={1} style={[estilos.tituloDeFormulario, { color: c.textStrong }]}>
            {titulo}
          </Text>
          <Presionable
            onPress={volver}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={etiquetaVolver ?? 'Cerrar'}
            style={estilos.cerrar}
          >
            <Icon name="close" size={TAMANO_ICONO.normal} color={c.textStrong} />
          </Presionable>
        </View>
      ) : (
        <CabeceraConSerifa titulo={titulo} onVolver={volver} etiquetaVolver={etiquetaVolver} derecha={derecha} />
      )}
      <View style={estilos.cuerpo}>{children}</View>
      {pie ? (
        <View style={[estilos.pie, { paddingHorizontal: horizontalPadding, paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>{pie}</View>
      ) : (
        <View style={{ height: Math.max(insets.bottom, 8) }} />
      )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1 },
  columna: { flex: 1, width: '100%', alignSelf: 'center' },
  cuerpo: { flex: 1 },
  pie: { paddingTop: 10 },
  barraDeFormulario: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 60, gap: 8, paddingTop: 6 },
  tituloDeFormulario: { flex: 1, fontFamily: fuentes.redondaFuerte, fontSize: 23.5, lineHeight: 30, letterSpacing: -0.9 },
  cerrar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -12 },
});
