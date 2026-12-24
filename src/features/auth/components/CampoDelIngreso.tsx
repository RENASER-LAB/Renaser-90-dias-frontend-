import { fuentes } from '../../../theme/fuentes';
import React from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import { Icon, type IconName } from '../../../components/Icon';

/**
 * Un campo del login, de «Solicitar acceso» y de la recuperación, como el mockup aprobado el 2026-12-24: rótulo, recuadro relleno gris
 * de 56 sin borde a la vista; al enfocarlo, borde dorado sobre el fondo; con error, borde rojo y el mensaje justo debajo.
 *
 * El borde cambia al instante, sin transición: se enfoca un campo decenas de veces por sesión y eso no se anima.
 */
export function CampoDelIngreso({
  etiqueta,
  icono,
  enfocado,
  conError = false,
  accesorio,
  debajo,
  ref,
  editable = true,
  ...propsDelCampo
}: TextInputProps & {
  etiqueta: string;
  icono: IconName;
  enfocado: boolean;
  conError?: boolean;
  /** Lo que va a la derecha dentro del recuadro (el ojo de la contraseña). */
  accesorio?: React.ReactNode;
  /** Lo que va debajo: el mensaje de error, el aviso de disponibilidad del correo. */
  debajo?: React.ReactNode;
  /** El campo de verdad, para pasar al siguiente con la tecla del teclado. */
  ref?: React.Ref<TextInput>;
}) {
  const { c } = useTheme();
  const colorDelBorde = conError ? c.danger : enfocado ? c.gold : 'transparent';

  return (
    <View style={styles.grupo}>
      <Text style={[styles.rotulo, { color: c.textStrong }]}>{etiqueta}</Text>
      <View
        style={[
          styles.recuadro,
          { borderColor: colorDelBorde, backgroundColor: enfocado ? c.bg : c.discoNeutro, opacity: editable ? 1 : 0.65 },
        ]}
      >
        <Icon name={icono} size={20} color={enfocado ? c.goldInk : c.textSoft} />
        <TextInput
          ref={ref}
          accessibilityLabel={etiqueta}
          placeholderTextColor={c.textSoft}
          editable={editable}
          {...propsDelCampo}
          style={[styles.texto, { color: editable ? c.text : c.textSoft }]}
        />
        {accesorio}
      </View>
      {debajo}
    </View>
  );
}

/** El mensaje de error bajo un campo. Se anuncia solo al lector de pantalla cuando aparece. */
export function MensajeBajoElCampo({ texto }: { texto: string }) {
  const { c } = useTheme();
  return (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.mensaje, { color: c.danger }]}
    >
      {texto}
    </Text>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 6 },
  rotulo: { fontFamily: fuentes.redondaFuerte, fontSize: 14 },
  recuadro: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 16, paddingLeft: 16, paddingRight: 4, height: 56, gap: 10 },
  texto: { flex: 1, fontSize: 16, fontFamily: fuentes.regular, height: '100%', paddingVertical: 0, paddingRight: 10 },
  mensaje: { fontFamily: fuentes.regular, fontSize: 13.5, lineHeight: 19 },
});
