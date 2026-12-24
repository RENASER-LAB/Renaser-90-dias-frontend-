import { fuentes } from '../../../theme/fuentes';
import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeContext';
import { useResponsive } from '../../../theme/responsive';

/** Los códigos del alta y de la recuperación son ambos de 6 dígitos (backend: `\d{6}`). */
export const LARGO_CODIGO = 6;

type Props = {
  codigo: string;
  onChange: (codigo: string) => void;
  /** El `TextInput` real está oculto; la pantalla lo enfoca al entrar al paso. */
  inputRef: React.RefObject<TextInput | null>;
  /** Segundos que faltan para poder reenviar. Con `puedeReenviar` en true se ignora. */
  segundosParaReenviar: number;
  puedeReenviar: boolean;
  onReenviar: () => void;
  deshabilitado?: boolean;
  /** Lo que va en la misma línea después de «Reenviar»: la opción de WhatsApp (spec 043). */
  otraOpcion?: React.ReactNode;
  /** Lo que oye el lector de pantalla en «Reenviar»: por defecto, el correo (el código del alta y de la recuperación); Yo → WhatsApp (spec 051) dice otra cosa. */
  etiquetaReenviar?: string;
  /** El aspecto del ingreso (mockup del 2026-12-24). Sin él, el de Yo → WhatsApp, que no cambió. */
  variante?: 'ingreso';
  /** Las casillas en rojo: el código no entró (solo en el ingreso). */
  conError?: boolean;
};

/**
 * Las seis casillas del código, el input oculto que las alimenta y la fila de reenvío. Antes
 * vivía inline en `LoginScreen` para el OTP del alta; se extrajo (D-102) cuando la recuperación
 * de contraseña necesitó exactamente la misma pantalla. El temporizador NO vive acá: lo maneja
 * la pantalla, porque es ella la que sabe cuándo se pidió el código.
 */
export function CodigoOtpInput({
  codigo,
  onChange,
  inputRef,
  segundosParaReenviar,
  puedeReenviar,
  onReenviar,
  deshabilitado = false,
  otraOpcion,
  etiquetaReenviar = 'Reenviar el código al correo',
  variante,
  conError = false,
}: Props) {
  const { c, t } = useTheme();
  const { isSmall } = useResponsive();
  const ingreso = variante === 'ingreso';
  const enlace = ingreso ? styles.enlaceDelIngreso : { fontFamily: fuentes.media };

  return (
    <>
      <Pressable onPress={() => inputRef.current?.focus()} style={[styles.casillas, ingreso && styles.casillasDelIngreso, ingreso && isSmall && styles.casillasAngostas]}>
        {Array.from({ length: LARGO_CODIGO }, (_, index) => {
          const digito = codigo[index] || '';
          const esLaActual = codigo.length === index;
          const tieneDigito = digito.length > 0;

          return (
            <View
              key={index}
              style={[
                styles.casilla,
                ingreso
                  ? [
                      styles.casillaDelIngreso,
                      {
                        borderColor: conError ? c.danger : esLaActual ? c.gold : 'transparent',
                        backgroundColor: esLaActual ? c.bg : c.discoNeutro,
                      },
                    ]
                  : {
                      borderColor: esLaActual ? c.gold : tieneDigito ? c.borderStrong : c.border,
                      backgroundColor: c.cardBgAlt,
                      transform: [{ scale: esLaActual ? 1.05 : 1 }],
                    },
              ]}
            >
              <Text
                style={{
                  fontSize: ingreso ? 24 : 22,
                  fontFamily: ingreso ? fuentes.redondaFuerte : fuentes.media,
                  color: tieneDigito ? c.textStrong : c.tabInactive,
                }}
              >
                {digito}
              </Text>
            </View>
          );
        })}
      </Pressable>

      <TextInput
        ref={inputRef}
        value={codigo}
        onChangeText={texto => onChange(texto.replace(/[^0-9]/g, '').slice(0, LARGO_CODIGO))}
        keyboardType="number-pad"
        maxLength={LARGO_CODIGO}
        style={styles.inputOculto}
        autoFocus
      />

      {/* Una sola línea chica, en tipo oración (pedido del dueño del 06/11: «mucho texto, más limpio»): «¿No te llegó? Reenviar» y, a los
          60 s, «· Por WhatsApp». Cada opción mide 48 de alto táctil. */}
      <View style={styles.reenvio}>
        <Text style={[t.small, styles.textoReenvio, { color: c.textSoft }]}>¿No te llegó?</Text>
        {puedeReenviar ? (
          <Pressable
            onPress={onReenviar}
            disabled={deshabilitado}
            accessibilityRole="button"
            accessibilityLabel={etiquetaReenviar}
            style={styles.opcion}
          >
            <Text style={[t.small, styles.textoReenvio, enlace, { color: c.goldInk }]}>Reenviar</Text>
          </Pressable>
        ) : (
          <View style={styles.opcion}>
            <Text style={[t.small, styles.textoReenvio, ingreso && enlace, { color: c.tabInactive, fontVariant: ['tabular-nums'] }]}>
              Reenviar en {segundosParaReenviar} s
            </Text>
          </View>
        )}
        {otraOpcion ? <Text style={[t.small, styles.textoReenvio, { color: c.textSoft }]}>·</Text> : null}
        {otraOpcion}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  casillas: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 10,
    gap: 6,
  },
  casilla: {
    flex: 1,
    height: 52,
    borderWidth: 1.5,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  casillasDelIngreso: { marginTop: 26, marginBottom: 8, gap: 8 },
  casillasAngostas: { gap: 6 },
  casillaDelIngreso: { height: 58, borderRadius: 14 },
  enlaceDelIngreso: { fontFamily: fuentes.redondaFuerte },
  inputOculto: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  reenvio: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 6,
  },
  opcion: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 4 },
  textoReenvio: { fontSize: 15 },
});
