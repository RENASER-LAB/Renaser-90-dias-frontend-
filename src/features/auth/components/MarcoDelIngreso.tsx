import React from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme/ThemeContext';
import { useTecladoAbierto } from '../hooks/useTecladoAbierto';
import { ANCHO_DEL_INGRESO, useMargenDelIngreso } from '../hooks/useMargenDelIngreso';
import { EncabezadoDePaso } from './EncabezadoDePaso';

/**
 * El marco de las pantallas del ingreso que no son el login (mockup del 2026-12-24): fondo liso, la flecha arriba (con los segmentos si
 * hay pasos), el contenido con su único scroll y el pie FUERA del scroll, así el botón sube con el teclado y nunca queda tapado.
 */
export function MarcoDelIngreso({
  alVolver,
  etiquetaVolver,
  actual,
  total,
  centrado = false,
  pie,
  listaRef,
  alAcomodar,
  alDesplazar,
  children,
}: {
  alVolver?: () => void;
  etiquetaVolver?: string;
  actual?: number;
  total?: number;
  /** El contenido va al medio de la pantalla («Listo»). */
  centrado?: boolean;
  pie?: React.ReactNode;
  listaRef?: React.Ref<ScrollView>;
  alAcomodar?: (evento: LayoutChangeEvent) => void;
  alDesplazar?: (evento: NativeSyntheticEvent<NativeScrollEvent>) => void;
  children: React.ReactNode;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const tecladoAbierto = useTecladoAbierto();
  const { horizontalPadding } = useMargenDelIngreso();

  return (
    <View style={[styles.raiz, { backgroundColor: c.bg, paddingTop: insets.top }]}>
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={0} style={styles.raiz}>
        {alVolver ? (
          <EncabezadoDePaso
            actual={actual}
            total={total}
            alVolver={alVolver}
            accesibilidadVolver={etiquetaVolver}
            horizontalPadding={horizontalPadding}
          />
        ) : null}
        <ScrollView
          ref={listaRef}
          style={styles.raiz}
          contentContainerStyle={[styles.contenido, centrado && styles.alMedio, { paddingHorizontal: horizontalPadding }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onLayout={alAcomodar}
          onScroll={alDesplazar}
          scrollEventThrottle={16}
        >
          <View style={styles.columna}>{children}</View>
        </ScrollView>
        {pie ? (
          <View style={[styles.pie, { paddingHorizontal: horizontalPadding, paddingBottom: tecladoAbierto ? 12 : Math.max(insets.bottom, 20) }]}>
            <View style={styles.columna}>{pie}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1 },
  contenido: { flexGrow: 1, paddingTop: 16, paddingBottom: 16 },
  alMedio: { justifyContent: 'center' },
  columna: { width: '100%', maxWidth: ANCHO_DEL_INGRESO, alignSelf: 'center' },
  pie: { paddingTop: 8 },
});
