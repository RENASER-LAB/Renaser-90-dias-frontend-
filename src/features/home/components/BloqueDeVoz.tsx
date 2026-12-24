import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { AvisoDeMantenimiento } from '../../plataforma/components/AvisoDeMantenimiento';
import type { useFuncionalidad } from '../../plataforma/estado/useFuncionalidad';
import { BotonTerminarConversacion } from '../../renasia/components/BotonTerminarConversacion';
import type { useVozDelOrbe } from '../../renasia/hooks/useVozDelOrbe';
import { muestraTerminar, rotuloDelOrbe } from '../../renasia/utils/rotuloDelOrbe';
import { ETIQUETA_DE_LA_FASE } from '../utils/vozEnHoy';

/**
 * Todo lo que la voz de SER tiene para mostrar (spec 063 FR-009), igual que antes bajo el orbe: la fase dicha con texto (y tocable, como el
 * orbe), «Terminar», el aviso de mantenimiento, lo que dijiste, la respuesta, el aviso, el error y «Ver en el chat». Sin nada que decir no
 * ocupa lugar.
 */
export function BloqueDeVoz({
  voz,
  chatDeSer,
  onTocar,
  onMantener,
  onVerEnElChat,
}: {
  voz: ReturnType<typeof useVozDelOrbe>;
  chatDeSer: ReturnType<typeof useFuncionalidad>;
  onTocar: () => void;
  onMantener?: () => void;
  onVerEnElChat: () => void;
}) {
  const { c, t } = useTheme();
  /* SER que todavía no le toca a esta cuenta no muestra nada: ni rótulo ni aviso de mantenimiento (no está en arreglo). */
  const enMantenimiento = chatDeSer.disponible && !chatDeSer.prendida;
  const conRotulo = chatDeSer.disponible && chatDeSer.prendida && voz.fase !== 'reposo';
  const hayConversacion = Boolean(voz.loQueDijiste || voz.respuesta || voz.error || voz.aviso);
  if (!enMantenimiento && !conRotulo && !hayConversacion) return null;

  return (
    <View style={estilos.bloque}>
      {enMantenimiento ? (
        <>
          <Text style={[t.small, estilos.centrado, { color: c.textSoft }]}>En mantenimiento</Text>
          <AvisoDeMantenimiento aviso={chatDeSer.aviso} />
        </>
      ) : null}
      {conRotulo ? (
        <Pressable
          onPress={onTocar}
          onLongPress={onMantener}
          accessibilityRole="button"
          accessibilityLabel={ETIQUETA_DE_LA_FASE[voz.fase]}
          style={estilos.rotulo}
        >
          <Text accessibilityLiveRegion="polite" style={[t.small, estilos.centrado, { color: c.textSoft }]}>
            {rotuloDelOrbe(voz.fase, voz.disponible, voz.terminar !== undefined)}
          </Text>
        </Pressable>
      ) : null}
      {voz.terminar && muestraTerminar(voz.fase, voz.terminar) ? <BotonTerminarConversacion onPress={voz.terminar} /> : null}
      {hayConversacion ? (
        <View style={[estilos.caja, { borderColor: c.divider, backgroundColor: c.cardBg }]}>
          {voz.loQueDijiste ? (
            <Text style={[t.small, { color: c.textSoft }]} numberOfLines={2}>
              Tú: {voz.loQueDijiste}
            </Text>
          ) : null}
          {voz.respuesta ? (
            <Text style={[t.body, { color: c.text }]} numberOfLines={6}>
              {voz.respuesta.replace(/[*_#`]+/g, '')}
            </Text>
          ) : null}
          {voz.aviso ? <Text style={[t.small, { color: c.textSoft }]}>{voz.aviso}</Text> : null}
          {voz.error ? <Text style={[t.small, { color: c.danger }]}>{voz.error}</Text> : null}
          <Pressable
            onPress={onVerEnElChat}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [estilos.enlace, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[t.small, { color: c.goldInk, fontFamily: fuentes.negrita, fontSize: 14 }]}>Ver en el chat</Text>
            <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.goldInk} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: { gap: 8 },
  centrado: { textAlign: 'center' },
  rotulo: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  caja: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  enlace: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, paddingHorizontal: 8 },
});
