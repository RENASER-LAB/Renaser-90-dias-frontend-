import React, { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { GoldButton } from '../../../components/GoldButton';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { cargarNotificaciones, HAY_RECORDATORIOS_LOCALES } from '../../habits/notificaciones/recordatoriosDeHabito';
import { pantallaCompleta, permisosQueFaltan } from '../pantalla/pantallaCompleta';
import { alPedirLaPantalla, ofrecerAQuienYaTieneAlarmas } from '../pantalla/permisoDePantalla';

/**
 * «Que tu alarma aparezca en la pantalla» (spec 062 FR-014). Solo aparece si falta el permiso, al guardar o prender una
 * alarma (`ofrecerPantallaCompleta`), y una sola vez al abrir para quien ya tenía alarmas. Son hasta dos ajustes del teléfono (bloqueado y en uso en otra app):
 * al volver del primero, si falta el otro, la hoja sale de nuevo. Con «Ahora no» la alarma suena como siempre, en una notificación.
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
    const alAbrir = setTimeout(() => {
      if (HAY_RECORDATORIOS_LOCALES) void ofrecerAQuienYaTieneAlarmas(async () => (await cargarNotificaciones()?.getAllScheduledNotificationsAsync()) ?? []);
    }, ESPERA_AL_ABRIR_MS);
    return () => {
      quitar();
      clearTimeout(alAbrir);
      if (espera) clearTimeout(espera);
    };
  }, []);

  const cerrar = () => setVisible(false);

  const activar = () => {
    const faltaban = permisosQueFaltan().length;
    cerrar();
    pantallaCompleta.abrirAjuste();
    if (faltaban < 2) return;
    const vuelta = AppState.addEventListener('change', estado => {
      if (estado !== 'active') return;
      vuelta.remove();
      const faltan = permisosQueFaltan().length;
      // Solo si dio el primero: a quien no lo quiso no se le insiste.
      if (faltan > 0 && faltan < faltaban) setVisible(true);
    });
  };

  return (
    <HojaDesdeAbajo visible={visible} alCerrar={cerrar} titulo="Que tu alarma aparezca en la pantalla">
      <View style={estilos.cuerpo}>
        <Text style={[t.body, { color: c.textSoft }]}>
          Para que se abra sola apenas suena, también cuando estás en otra app, activa Renaser en el ajuste de tu teléfono. Solo se usa para tus alarmas.
        </Text>
        <GoldButton
          label="Activar"
          onPress={activar}
        />
        <Presionable onPress={cerrar} accessibilityRole="button" style={estilos.ahoraNo}>
          <Text style={[estilos.textoDeAhoraNo, { color: c.textSoft }]}>Ahora no</Text>
        </Presionable>
      </View>
    </HojaDesdeAbajo>
  );
}

/** Deja terminar la entrada (Código Renaser, Bienvenida) antes de ofrecer. */
const ESPERA_AL_ABRIR_MS = 6000;

const estilos = StyleSheet.create({
  cuerpo: { gap: 12, paddingBottom: 8 },
  ahoraNo: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  textoDeAhoraNo: { fontFamily: fuentes.redonda, fontSize: 16 },
});
