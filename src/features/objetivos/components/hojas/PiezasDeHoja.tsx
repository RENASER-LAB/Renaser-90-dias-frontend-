import React from 'react';
import { Image, ImageBackground, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO, type IconName } from '../../../../components/Icon';
import { Presionable } from '../../../../components/Presionable';
import { LLENAR_EL_FONDO } from '../../../../theme/fondoDeImagen';
import { useTheme } from '../../../../theme/ThemeContext';
import { escenaDePlan, PIEZAS_DE_PLAN, type EscenaDePlan, type PiezaDePlan } from '../../arte/dibujosDePlan';
import type { EjeObjetivo } from '../../types/objetivos.types';
import { COLOR_DEL_EJE, letra, TINTA_DE_LA_FRANJA, usarNavidad } from './estiloDeHoja';

/** Las piezas que comparten las hojas de Plan. Solo dibujan: qué se muestra y a dónde lleva lo decide cada hoja. */

export function RotuloDeSeccion({ children, accessibilityLabel }: { children: string; accessibilityLabel?: string }) {
  const { c } = useTheme();
  return (
    <Text accessibilityRole="header" accessibilityLabel={accessibilityLabel} style={[letra.seccion, { color: c.textStrong }]}>
      {children}
    </Text>
  );
}

export function Pieza({ pieza, lado = 40 }: { pieza: PiezaDePlan; lado?: number }) {
  return <Image source={PIEZAS_DE_PLAN[pieza]} style={{ width: lado, height: lado }} resizeMode="contain" accessible={false} />;
}

/** «21 – 27 de diciembre», con su calendario. */
export function RangoDeFechas({ texto }: { texto: string }) {
  const { c } = useTheme();
  return (
    <View style={estilos.rango}>
      <Icon name="calendar" size={TAMANO_ICONO.chico} color={c.goldInk} />
      <Text style={[letra.detalle, { color: c.textSoft, flexShrink: 1 }]}>{texto}</Text>
    </View>
  );
}

/** Una fila sin tarjeta: dibujo o ícono, título, detalle y lo de la derecha, con una línea abajo. Sin `onPress` no parece tocable. */
export function FilaDeHoja({
  pieza,
  icono,
  titulo,
  detalle,
  derecha,
  onPress,
  accessibilityLabel,
  sinLinea = false,
}: {
  pieza?: PiezaDePlan;
  icono?: IconName;
  titulo: string;
  detalle?: string | null;
  /** Lo que va a la derecha. Sin nada y con `onPress`, la flecha. */
  derecha?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  sinLinea?: boolean;
}) {
  const { c } = useTheme();
  const contenido = (
    <>
      {pieza ? <Pieza pieza={pieza} /> : icono ? <Icon name={icono} size={TAMANO_ICONO.normal} color={c.goldInk} /> : null}
      <View style={estilos.textos}>
        <Text style={[letra.fila, { color: c.textStrong }]}>{titulo}</Text>
        {detalle ? <Text style={[letra.detalle, { color: c.textSoft }]}>{detalle}</Text> : null}
      </View>
      {derecha ?? (onPress ? <Icon name="chevron" size={TAMANO_ICONO.normal} color={c.textSoft} /> : null)}
    </>
  );
  const estilo = [estilos.fila, !sinLinea && { borderBottomWidth: 1, borderBottomColor: c.divider }];
  const etiqueta = accessibilityLabel ?? [titulo, detalle].filter(Boolean).join('. ');
  return onPress ? (
    <Presionable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} style={estilo}>
      {contenido}
    </Presionable>
  ) : (
    <View accessible accessibilityLabel={etiqueta} style={estilo}>
      {contenido}
    </View>
  );
}

/** La franja con dibujo de arriba de una hoja. En Navidad cambia sola de dibujo. */
export function FranjaDeHoja({
  escena,
  rotulo,
  titulo,
  children,
  accessibilityLabel,
}: {
  escena: EscenaDePlan;
  rotulo: string;
  titulo: string;
  children?: React.ReactNode;
  accessibilityLabel?: string;
}) {
  const navidad = usarNavidad();
  const tinta = TINTA_DE_LA_FRANJA[escena];
  return (
    <ImageBackground
      source={escenaDePlan(escena, navidad)}
      style={estilos.franja}
      imageStyle={[LLENAR_EL_FONDO, estilos.imagenDeLaFranja]}
      resizeMode="cover"
      accessible
      accessibilityLabel={accessibilityLabel ?? `${rotulo}. ${titulo}`}
    >
      <View style={estilos.textoDeLaFranja}>
        <Text style={[letra.detalle, { color: tinta }]}>{rotulo}</Text>
        <Text style={[letra.grande, { color: tinta }]}>{titulo}</Text>
        {children}
      </View>
    </ImageBackground>
  );
}

export interface DiaDeLaTira {
  iso: string;
  /** «Lu», «Ma»… o «Lun». */
  nombre: string;
  numero: number;
  elegido?: boolean;
  bloqueado?: boolean;
  /** Ejes con acciones ese día. */
  ejes?: readonly EjeObjetivo[];
  /** Lo que oye el lector de pantalla. */
  etiqueta: string;
}

/** Los siete días de una semana. Con `alElegir` se tocan (48 de alto); sin él solo se miran. */
export function TiraDeDias({ dias, alElegir }: { dias: readonly DiaDeLaTira[]; alElegir?: (iso: string) => void }) {
  const { c } = useTheme();
  return (
    <View style={estilos.tira}>
      {dias.map(d => {
        const tinta = d.elegido ? c.goldInk : c.textSoft;
        const contenido = (
          <>
            <Text maxFontSizeMultiplier={1} numberOfLines={1} style={[letra.detalle, { color: tinta, fontSize: 12 }]}>
              {d.nombre}
            </Text>
            <Text maxFontSizeMultiplier={1.1} style={[letra.fila, { color: d.elegido ? c.goldInk : d.bloqueado ? c.textSoft : c.textStrong, fontVariant: ['tabular-nums'] }]}>
              {d.numero}
            </Text>
            <View style={estilos.puntos}>
              {d.bloqueado ? (
                <Icon name="lock" size={11} color={c.chevron} />
              ) : (
                (d.ejes ?? []).map(eje => <View key={eje} style={[estilos.punto, { backgroundColor: COLOR_DEL_EJE[eje] }]} />)
              )}
            </View>
          </>
        );
        const estilo = [estilos.dia, d.elegido && { backgroundColor: c.goldWash }];
        return alElegir ? (
          <Presionable
            key={d.iso}
            onPress={() => alElegir(d.iso)}
            accessibilityRole="button"
            accessibilityState={{ selected: !!d.elegido, disabled: !!d.bloqueado }}
            accessibilityLabel={d.etiqueta}
            disabled={d.bloqueado}
            contenedorStyle={estilos.columnaDelDia}
            style={estilo}
          >
            {contenido}
          </Presionable>
        ) : (
          <View key={d.iso} accessible accessibilityLabel={d.etiqueta} style={[estilos.columnaDelDia, estilo]}>
            {contenido}
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  rango: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10 },
  textos: { flex: 1, minWidth: 0, gap: 2 },
  franja: { minHeight: 104, justifyContent: 'center', borderRadius: 16, overflow: 'hidden' },
  imagenDeLaFranja: { borderRadius: 16 },
  textoDeLaFranja: { paddingHorizontal: 16, paddingVertical: 12, gap: 2, maxWidth: '68%' },
  tira: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -4 },
  columnaDelDia: { flex: 1, minWidth: 0 },
  dia: { alignItems: 'center', gap: 2, minHeight: 60, paddingVertical: 6, borderRadius: 14 },
  puntos: { flexDirection: 'row', gap: 3, height: 11, alignItems: 'center' },
  punto: { width: 5, height: 5, borderRadius: 3 },
});
