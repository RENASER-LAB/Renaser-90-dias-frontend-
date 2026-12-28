import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldButton } from '../../../components/GoldButton';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { ModalConZonaSegura } from '../../../components/ModalConZonaSegura';
import { Presionable } from '../../../components/Presionable';
import { useAuth } from '../../../context/AuthContext';
import { fuentes } from '../../../theme/fuentes';
import { useResponsive } from '../../../theme/responsive';
import { useTheme } from '../../../theme/ThemeContext';
import { activarPermisoDeAlarma, darPorActivado, NOMBRE_DEL_PERMISO, permisosDeAlarmaQueFaltan, type PermisoDeAlarma } from '../permisosDeLasAlarmas';
import { olvidarUltimaPuestaAlDia, ponerAlDiaLasAlarmas } from '../ponerAlDiaLasAlarmas';
import { olvidarUltimaCorrida } from '../rearmarAlarmas';

/** Algunos teléfonos guardan el ajuste un instante después de volver a la app. */
const SEGUNDA_MIRADA_MS = 700;
/** Tanto tiempo fuera cuenta como volver a abrir la app. */
const ES_ABRIR_DE_NUEVO_MS = 30 * 60 * 1000;

/**
 * Si falta un permiso de las alarmas, esta pantalla sale CADA vez que se abre Renaser (spec 062 FR-029, dueño, 2026-12-24); apenas están todos, la app sigue
 * sola. Solo Android. «Ahora no» vale hasta la próxima vez que se abra: Google Play no deja forzar un permiso que no sea esencial.
 *
 * Volver de la cámara o de un rato en otra app no es abrirla de nuevo (`ES_ABRIR_DE_NUEVO_MS`): si no, saldría a mitad de un registro.
 */
export function PuertaDeAlarmas() {
  const { isAuthenticated, isOnboardingCompleted, user } = useAuth();
  const userId = isAuthenticated && isOnboardingCompleted ? (user?.id ?? null) : null;
  const [faltan, setFaltan] = useState<PermisoDeAlarma[]>([]);
  // Los que faltaban al aparecer: se quedan en la lista y se van marcando.
  const [pedidos, setPedidos] = useState<PermisoDeAlarma[]>([]);
  const cerrada = useRef(false);
  const [despues, setDespues] = useState(false);
  // Fue al ajuste y volvió, y el teléfono sigue diciendo que falta: se le ofrece «Ya lo activé» (issue #362).
  const [visitados, setVisitados] = useState<PermisoDeAlarma[]>([]);
  const vigente = useRef(0);
  const salio = useRef<number | null>(null);

  const revisar = useCallback(async () => {
    const vuelta = ++vigente.current;
    let ahora: PermisoDeAlarma[] = userId ? await permisosDeAlarmaQueFaltan().catch(() => []) : [];
    // Recién abierta, un teléfono puede contestar «falta» un instante antes de saberlo: para aparecer hace falta que lo diga dos veces.
    if (ahora.length > 0 && !cerrada.current) {
      await new Promise(listo => setTimeout(listo, SEGUNDA_MIRADA_MS));
      const otraVez: PermisoDeAlarma[] = await permisosDeAlarmaQueFaltan().catch(() => []);
      ahora = ahora.filter(p => otraVez.includes(p));
    }
    if (vuelta !== vigente.current) return;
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
      if (estado === 'background') salio.current = Date.now();
      if (estado !== 'active') return;
      if (salio.current !== null && Date.now() - salio.current >= ES_ABRIR_DE_NUEVO_MS) setDespues(false);
      salio.current = null;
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
    setVisitados(antes => (antes.includes(permiso) ? antes : [...antes, permiso]));
    await revisar();
  };

  const yaEsta = async (permiso: PermisoDeAlarma) => {
    await darPorActivado(permiso);
    await revisar();
  };

  const dejar = () => setDespues(true);

  return (
    <ModalConZonaSegura visible={faltan.length > 0 && !despues} animationType="fade" statusBarTranslucent onRequestClose={dejar}>
      <Contenido pedidos={pedidos} faltan={faltan} visitados={visitados} activar={p => void activar(p)} yaEsta={p => void yaEsta(p)} dejar={dejar} />
    </ModalConZonaSegura>
  );
}

interface PropsDelContenido {
  pedidos: PermisoDeAlarma[];
  faltan: PermisoDeAlarma[];
  visitados: PermisoDeAlarma[];
  activar: (permiso: PermisoDeAlarma) => void;
  yaEsta: (permiso: PermisoDeAlarma) => void;
  dejar: () => void;
}

function Contenido({ pedidos, faltan, visitados, activar, yaEsta, dejar }: PropsDelContenido) {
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
        {faltan[0] && visitados.includes(faltan[0]) ? (
          <Presionable onPress={() => yaEsta(faltan[0])} accessibilityRole="button" accessibilityLabel={`Ya activé ${NOMBRE_DEL_PERMISO[faltan[0]]}`} style={estilos.ahoraNo}>
            <Text style={[estilos.textoDeAhoraNo, { color: c.goldInk }]}>Ya lo activé</Text>
          </Presionable>
        ) : (
          <Presionable onPress={dejar} accessibilityRole="button" style={estilos.ahoraNo}>
            <Text style={[estilos.textoDeAhoraNo, { color: c.textSoft }]}>Ahora no</Text>
          </Presionable>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  ahoraNo: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  textoDeAhoraNo: { fontFamily: fuentes.media, fontSize: 14, lineHeight: 20 },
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
