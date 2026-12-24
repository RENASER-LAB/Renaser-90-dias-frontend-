import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldButton } from '../../../components/GoldButton';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { ModalConZonaSegura } from '../../../components/ModalConZonaSegura';
import { Presionable } from '../../../components/Presionable';
import { useAuth } from '../../../context/AuthContext';
import { fuentes } from '../../../theme/fuentes';
import { useResponsive } from '../../../theme/responsive';
import { useTheme } from '../../../theme/ThemeContext';
import { activarPermisoDeAlarma, NOMBRE_DEL_PERMISO, permisosDeAlarmaQueFaltan, type PermisoDeAlarma } from '../permisosDeLasAlarmas';
import { olvidarUltimaPuestaAlDia, ponerAlDiaLasAlarmas } from '../ponerAlDiaLasAlarmas';
import { olvidarUltimaCorrida } from '../rearmarAlarmas';

/** Algunos teléfonos guardan el ajuste un instante después de volver a la app. */
const SEGUNDA_MIRADA_MS = 700;

/**
 * Sin los permisos de las alarmas no se entra a Renaser (spec 062 FR-029, dueño, 2026-12-24). Se revisa al abrir la app y en cada regreso; apenas están
 * todos, la app sigue sola. Solo Android: Apple no deja exigir un permiso para usar una app.
 *
 * El gesto de volver sale de la app, a propósito: detrás de esta puerta no hay nada que usar todavía.
 */
export function PuertaDeAlarmas() {
  const { isAuthenticated, isOnboardingCompleted, user } = useAuth();
  const userId = isAuthenticated && isOnboardingCompleted ? (user?.id ?? null) : null;
  const [faltan, setFaltan] = useState<PermisoDeAlarma[]>([]);
  // Los que faltaban al aparecer: se quedan en la lista y se van marcando.
  const [pedidos, setPedidos] = useState<PermisoDeAlarma[]>([]);
  const cerrada = useRef(false);

  const revisar = useCallback(async () => {
    const ahora = userId ? await permisosDeAlarmaQueFaltan().catch(() => []) : [];
    setFaltan(ahora);
    if (ahora.length > 0) {
      setPedidos(antes => (cerrada.current ? [...antes, ...ahora.filter(p => !antes.includes(p))] : ahora));
      cerrada.current = true;
      return;
    }
    if (cerrada.current && userId) {
      // Lo que no se pudo programar sin permiso se programa ahora, sin esperar el intervalo de siempre.
      olvidarUltimaCorrida();
      olvidarUltimaPuestaAlDia();
      void ponerAlDiaLasAlarmas(userId).catch(() => {});
    }
    cerrada.current = false;
  }, [userId]);

  useEffect(() => {
    let otra: ReturnType<typeof setTimeout> | undefined;
    void revisar();
    const suscripcion = AppState.addEventListener('change', estado => {
      if (estado !== 'active') return;
      void revisar();
      clearTimeout(otra);
      otra = setTimeout(() => void revisar(), SEGUNDA_MIRADA_MS);
    });
    return () => {
      suscripcion.remove();
      clearTimeout(otra);
    };
  }, [revisar]);

  const activar = async (permiso: PermisoDeAlarma) => {
    await activarPermisoDeAlarma(permiso);
    await revisar();
  };

  return (
    <ModalConZonaSegura visible={faltan.length > 0} animationType="fade" statusBarTranslucent onRequestClose={() => BackHandler.exitApp()}>
      <Contenido pedidos={pedidos} faltan={faltan} activar={p => void activar(p)} />
    </ModalConZonaSegura>
  );
}

function Contenido({ pedidos, faltan, activar }: { pedidos: PermisoDeAlarma[]; faltan: PermisoDeAlarma[]; activar: (permiso: PermisoDeAlarma) => void }) {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  return (
    <View style={[estilos.raiz, { backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 12) + 4 }]} accessibilityViewIsModal>
      <ScrollView
        style={{ width: '100%', maxWidth: contentMaxWidth }}
        contentContainerStyle={[estilos.cuerpo, { paddingHorizontal: horizontalPadding }]}
      >
        <View style={[estilos.disco, { backgroundColor: c.goldWash }]}>
          <Icon name="alarmClock" size={TAMANO_ICONO.grande} color={c.goldInk} />
        </View>
        <Text accessibilityRole="header" style={[t.screenTitle, estilos.centrado, { color: c.textStrong }]}>Activa tus alarmas</Text>
        <Text style={[t.body, estilos.centrado, { color: c.textSoft }]}>Renaser las necesita para que suenen a su hora y se abran solas.</Text>
        <View style={estilos.lista}>
          {pedidos.map(p => {
            const listo = !faltan.includes(p);
            return (
              <Presionable
                key={p}
                disabled={listo}
                onPress={() => activar(p)}
                accessibilityRole="button"
                accessibilityLabel={`${NOMBRE_DEL_PERMISO[p]}, ${listo ? 'activado' : 'falta activar'}`}
                style={[estilos.fila, { borderBottomColor: c.divider }]}
              >
                <View style={estilos.textos}>
                  <Text style={[estilos.nombre, { color: c.textStrong }]}>{NOMBRE_DEL_PERMISO[p]}</Text>
                  {/* Es el único cuyo ajuste no abre directo en la app: Android muestra la lista de todas. */}
                  {p === 'encima' && !listo ? <Text style={[estilos.ayuda, { color: c.textSoft }]}>Elige «renaser» en la lista y actívalo</Text> : null}
                </View>
                <Icon name={listo ? 'checkCircle' : 'chevron'} size={TAMANO_ICONO.normal} color={listo ? c.goldInk : c.textSoft} />
              </Presionable>
            );
          })}
        </View>
      </ScrollView>
      <View style={{ width: '100%', maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding }}>
        <GoldButton label="Activar" accessibilityLabel={faltan[0] ? `Activar ${NOMBRE_DEL_PERMISO[faltan[0]]}` : 'Activar'} onPress={() => faltan[0] && activar(faltan[0])} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, alignItems: 'center' },
  cuerpo: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 12, paddingVertical: 24 },
  disco: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  centrado: { textAlign: 'center' },
  lista: { width: '100%', marginTop: 12 },
  fila: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1 },
  textos: { flex: 1, paddingVertical: 10 },
  nombre: { fontFamily: fuentes.media, fontSize: 16, lineHeight: 22 },
  ayuda: { fontFamily: fuentes.regular, fontSize: 13.5, lineHeight: 19 },
});
