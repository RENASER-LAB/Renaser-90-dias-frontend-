import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { fraseDelDia } from '../utils/fraseDelDia';

/**
 * La frase de confrontación del día, en Hoy, como la «hoja de papel» del mockup `hoy-fenix.html` (spec 063): la cita grande y, dentro, lo que
 * Hoy le ponga debajo (el botón de hablar con SER).
 *
 * Sale SIEMPRE, también a quien no tiene día de programa (personal sin programa, Día 0, sin Día 1 elegido): entonces la frase se elige por
 * la fecha del calendario (`fechaDeHoy`). Solo no dibuja nada —tampoco su encabezado— mientras todavía no se sabe ni el día ni la fecha
 * (`fraseDelDia` da `null`).
 *
 * > **Corregido 2026-12-23.** Antes no era una tarjeta: una regla dorada corta y el texto suelto, arriba de Hoy.
 */
export function TarjetaConfrontacion({
  diaPrograma,
  fechaDeHoy,
  encabezado,
  children,
}: {
  diaPrograma: number | null | undefined;
  /** `YYYY-MM-DD`, la fecha de hoy en el teléfono. Solo se usa si no hay día de programa. `null` = todavía no se sabe. */
  fechaDeHoy?: string | null;
  /** El título del bloque, que aparece y desaparece con la frase. */
  encabezado?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const { c } = useTheme();
  const frase = fraseDelDia(diaPrograma, fechaDeHoy);

  if (!frase) return null;
  const larga = frase.texto.length > 49;

  return (
    <View style={estilos.bloque}>
      {encabezado}
      <View style={[estilos.hoja, { backgroundColor: c.cardBg, borderColor: c.divider }]}>
        <Text style={[estilos.cita, larga && estilos.citaLarga, { color: c.textStrong }]}>{frase.texto}</Text>
        {children}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: { gap: 4 },
  hoja: { borderWidth: 1, borderRadius: 26, paddingHorizontal: 19, paddingTop: 19, paddingBottom: 12, gap: 8 },
  cita: { fontFamily: fuentes.redondaFuerte, fontSize: 23, lineHeight: 27, letterSpacing: -0.9 },
  citaLarga: { fontSize: 20, lineHeight: 24 },
});
