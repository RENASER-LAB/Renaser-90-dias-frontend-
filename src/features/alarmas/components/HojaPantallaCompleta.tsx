import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GoldButton } from '../../../components/GoldButton';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { pantallaCompleta } from '../pantalla/pantallaCompleta';
import { alPedirLaPantalla } from '../pantalla/permisoDePantalla';

/**
 * «Que tu alarma aparezca en la pantalla» (spec 062 FR-014). Solo aparece si falta el permiso, al guardar o prender una
 * alarma (`ofrecerPantallaCompleta`). Con «Ahora no» la alarma suena como siempre, en una notificación.
 */
export function HojaPantallaCompleta() {
  const { c, t, mode } = useTheme();
  const [visible, setVisible] = useState(false);

  // Está montada siempre (`App.tsx`): es quien le avisa a la alarma en qué modo dibujarse, al abrir la app y al cambiarlo en Yo.
  useEffect(() => pantallaCompleta.usarTema(mode === 'dark'), [mode]);

  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined;
    const quitar = alPedirLaPantalla(() => {
      // Quien guarda suele estar cerrando otra hoja: una ventana encima de otra se come los toques en Android.
      espera = setTimeout(() => setVisible(true), 450);
    });
    return () => {
      quitar();
      if (espera) clearTimeout(espera);
    };
  }, []);

  const cerrar = () => setVisible(false);

  return (
    <HojaDesdeAbajo visible={visible} alCerrar={cerrar} titulo="Que tu alarma aparezca en la pantalla">
      <View style={estilos.cuerpo}>
        <Text style={[t.body, { color: c.textSoft }]}>
          Tu teléfono te va a pedir un permiso. Actívalo una sola vez y vale para todas tus alarmas.
        </Text>
        <GoldButton
          label="Activar"
          onPress={() => {
            cerrar();
            pantallaCompleta.abrirAjuste();
          }}
        />
        <Presionable onPress={cerrar} accessibilityRole="button" style={estilos.ahoraNo}>
          <Text style={[estilos.textoDeAhoraNo, { color: c.textSoft }]}>Ahora no</Text>
        </Presionable>
      </View>
    </HojaDesdeAbajo>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { gap: 12, paddingBottom: 8 },
  ahoraNo: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  textoDeAhoraNo: { fontFamily: fuentes.redonda, fontSize: 16 },
});
