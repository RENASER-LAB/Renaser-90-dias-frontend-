import { fuentes } from '../../../theme/fuentes';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO, type IconName } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { useTheme } from '../../../theme/ThemeContext';

/** Medidas de una fila de Ajustes (spec 063 FR-013, mockup «Pasos»): sin caja ni disco, una línea entre filas. */
export const ALTO_FILA_AJUSTE = 73;
export const LADO_DEL_ICONO = 26;
const SEPARACION = 14;

/**
 * Un grupo de Ajustes: su rótulo en dorado de texto y las filas, con una línea ENTRE dos y ninguna caja alrededor.
 *
 * Las filas que no se muestran (`null`, `false`) no cuentan: no dejan líneas dobles ni una al final, y un grupo sin filas no dibuja
 * ni su rótulo.
 */
export function GrupoDeAjustes({ titulo, children }: { titulo?: string; children?: React.ReactNode }) {
  const { c } = useTheme();
  const filas = React.Children.toArray(children).filter(React.isValidElement);
  if (filas.length === 0) return null;
  return (
    <View>
      {titulo ? (
        <Text accessibilityRole="header" style={[estilos.titulo, { color: c.goldInk }]}>
          {titulo}
        </Text>
      ) : null}
      {filas.map((fila, i) => (
        <React.Fragment key={fila.key ?? i}>
          {i > 0 ? <View testID="separador-de-ajuste" style={[estilos.separador, { backgroundColor: c.divider }]} /> : null}
          {fila}
        </React.Fragment>
      ))}
      <View style={[estilos.separador, { backgroundColor: c.divider }]} />
    </View>
  );
}

/**
 * Una fila de Ajustes: el ícono suelto en la tinta fuerte (sin círculo detrás, pedido del dueño), el título, un detalle solo cuando es un
 * DATO de la persona (su sobrenombre, cuántas evidencias) y «›».
 *
 * - **`peligro`** (cerrar sesión, eliminar la cuenta): ícono y texto en rojo.
 * - **`sinChevron`**: la fila HACE algo en vez de abrir otra pantalla (cerrar sesión).
 * - **`accesorio`** (un `Interruptor`): la fila no se toca, se toca el accesorio. Envolver un interruptor en algo tocable hace que un
 *   toque lo cambie dos veces y vuelva a donde estaba.
 * - **`dibujo`**: algo propio en lugar de un ícono (Áureo en SER, el ícono oficial de Salud de Apple).
 *
 * Las filas que se tocan responden al dedo (`Presionable`) y se anuncian como un botón con su título y su detalle.
 */
export function FilaDeAjuste({
  icono,
  dibujo,
  titulo,
  detalle,
  onPress,
  peligro = false,
  sinChevron = false,
  accesorio,
  etiqueta,
}: {
  icono?: IconName;
  dibujo?: React.ReactNode;
  titulo: string;
  detalle?: string | null;
  onPress?: () => void;
  peligro?: boolean;
  sinChevron?: boolean;
  accesorio?: React.ReactNode;
  /** Lo que oye el lector de pantalla, si tiene que decir más que el título y el detalle. */
  etiqueta?: string;
}) {
  const { c, t } = useTheme();
  const contenido = (
    <>
      <View testID="icono-de-ajuste" style={estilos.icono}>
        {dibujo ?? (icono ? <Icon name={icono} size={TAMANO_ICONO.normal} color={peligro ? c.danger : c.textStrong} /> : null)}
      </View>
      <View style={estilos.textos}>
        <Text style={[t.body, estilos.tituloFila, { color: peligro ? c.danger : c.textStrong }]}>{titulo}</Text>
        {detalle ? <Text style={[t.small, estilos.detalle, { color: c.textSoft }]}>{detalle}</Text> : null}
      </View>
      {accesorio ?? (sinChevron || !onPress ? null : <Icon name="chevron" size={TAMANO_ICONO.normal} color={c.textSoft} />)}
    </>
  );

  if (accesorio || !onPress) {
    return <View style={estilos.fila}>{contenido}</View>;
  }
  return (
    <Presionable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? (detalle ? `${titulo}. ${detalle}` : titulo)}
      style={estilos.fila}
    >
      {contenido}
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: fuentes.seminegrita, fontSize: 13, lineHeight: 19, paddingTop: 14, paddingBottom: 2 },
  /* 1 px y no `hairlineWidth`: en un Android de densidad alta la línea de pelo en `divider` claro no se ve. */
  separador: { height: 1 },
  fila: { minHeight: ALTO_FILA_AJUSTE, flexDirection: 'row', alignItems: 'center', gap: SEPARACION, paddingVertical: 12 },
  icono: { width: LADO_DEL_ICONO, height: LADO_DEL_ICONO, alignItems: 'center', justifyContent: 'center' },
  textos: { flex: 1, minWidth: 0, gap: 1 },
  tituloFila: { fontFamily: fuentes.seminegrita, fontSize: 15, lineHeight: 20, letterSpacing: -0.3 },
  detalle: { fontSize: 13, lineHeight: 18 },
});
