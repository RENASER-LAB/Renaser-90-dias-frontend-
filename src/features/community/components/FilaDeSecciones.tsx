import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { Icon, TAMANO_ICONO, type IconName } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';

/**
 * Las secciones de Comunidad (2026-12-14, mockup `aprendiz.html` del dueño): ícono y nombre en una sola línea, repartidas a todo el ancho, y
 * una línea dorada bajo la abierta. Reemplaza la fila de medallones.
 *
 * - **Entran las seis sin deslizar** en un teléfono de 360 px con la letra normal. Con la letra del sistema grande no entran: la fila se
 *   desliza y lleva la elegida a la vista, en lugar de cortar los nombres.
 * - Cada una mide 56 de alto y al menos 44 de ancho. Vibra solo al CAMBIAR de sección.
 */
export function FilaDeSecciones<Id extends string>({
  secciones,
  activa,
  margen,
  onElegir,
  onLayout,
}: {
  secciones: readonly { id: Id; icon: IconName; label: string }[];
  activa: Id;
  /** El margen lateral de la pantalla. */
  margen: number;
  onElegir: (id: Id) => void;
  /** Para el encabezado que se esconde al desplazar: dónde queda la fila. */
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  const { c, t } = useTheme();
  const fila = useRef<ScrollView>(null);
  const ancho = useRef(0);
  const desde = useRef(0);
  const lugares = useRef<Partial<Record<Id, { x: number; width: number }>>>({});

  useEffect(() => {
    const lugar = lugares.current[activa];
    if (!lugar || ancho.current <= 0) return;
    const entra = lugar.x >= desde.current && lugar.x + lugar.width <= desde.current + ancho.current;
    if (!entra) fila.current?.scrollTo({ x: Math.max(0, lugar.x - margen), animated: true });
  }, [activa, margen]);

  return (
    <ScrollView
      ref={fila}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityRole="tablist"
      scrollEventThrottle={32}
      onScroll={e => {
        desde.current = e.nativeEvent.contentOffset.x;
      }}
      onLayout={e => {
        ancho.current = e.nativeEvent.layout.width;
        onLayout?.(e);
      }}
      contentContainerStyle={[estilos.contenido, { paddingHorizontal: Math.max(0, margen - AIRE) }]}
    >
      {secciones.map(s => {
        const abierta = s.id === activa;
        const color = abierta ? c.goldInk : c.textSoft;
        return (
          <Presionable
            key={s.id}
            onLayout={e => {
              lugares.current[s.id] = e.nativeEvent.layout;
            }}
            onPress={() => {
              if (!abierta) tacto.seleccion();
              onElegir(s.id);
            }}
            accessibilityRole="tab"
            accessibilityLabel={s.label}
            accessibilityState={{ selected: abierta }}
            style={estilos.seccion}
          >
            <Icon name={s.icon} size={TAMANO_ICONO.normal} color={color} />
            <Text numberOfLines={1} style={[t.tab, { color, fontFamily: abierta ? fuentes.seminegrita : fuentes.media }]}>
              {s.label}
            </Text>
            {abierta ? <View testID="linea-de-la-seccion-abierta" pointerEvents="none" style={[estilos.linea, { backgroundColor: c.gold }]} /> : null}
          </Presionable>
        );
      })}
    </ScrollView>
  );
}

/** Lo que cada sección agrega a los lados de su nombre. */
const AIRE = 5;

const estilos = StyleSheet.create({
  // `flexGrow` + `space-between`: si sobra ancho se reparte; si falta, la fila se desliza.
  contenido: { flexGrow: 1, justifyContent: 'space-between' },
  seccion: { minHeight: 56, minWidth: 44, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: AIRE },
  linea: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 },
});
