import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';
import { Aureo } from '../../fenix/components/Aureo';
import { BotonDeSerEnLaCabecera } from '../../renasia/components/BotonDeSerEnLaCabecera';
import type { FaseDeVoz } from '../../renasia/hooks/useConversacionPorVoz';
import { gestoDeLaVoz, ETIQUETA_DE_LA_FASE } from '../utils/vozEnHoy';
import { letraDeHoy } from './estiloDeHoy';

export const DURACION_DEL_SALUDO_MS = 2400;

/**
 * La cabecera de Hoy (spec 063 FR-005): Áureo, «Hoy», la fecha, los hábitos registrados de hoy sobre el total y el chat de SER.
 *
 * Áureo está quieto salvo cuando la voz de SER está activa (escucha, piensa, habla) o cuando lo tocan, que saluda un momento. Con la voz
 * activa, tocarlo y mantenerlo hacen lo mismo que hacía el orbe.
 */
export function CabeceraDeHoy({
  fecha,
  cifra,
  onAbrirHabitos,
  fase,
  animado,
  onTocarVoz,
  onMantenerVoz,
}: {
  fecha: string;
  /** `4/12`, o `null` si todavía no hay día de programa que contar. */
  cifra: string | null;
  onAbrirHabitos: () => void;
  fase: FaseDeVoz;
  /** `false` cuando otra cosa se mueve en la pantalla o Hoy no está a la vista. */
  animado: boolean;
  onTocarVoz: () => void;
  onMantenerVoz?: () => void;
}) {
  const { c } = useTheme();
  const [saludando, setSaludando] = useState(false);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (reloj.current && clearTimeout(reloj.current)), []);

  const conVoz = fase !== 'reposo';
  const tocar = () => {
    if (conVoz) {
      onTocarVoz();
      return;
    }
    tacto.seleccion();
    if (reloj.current) clearTimeout(reloj.current);
    setSaludando(true);
    reloj.current = setTimeout(() => setSaludando(false), DURACION_DEL_SALUDO_MS);
  };
  const [hechos, total] = cifra ? cifra.split('/') : [];

  return (
    <View style={estilos.fila}>
      <Pressable
        onPress={tocar}
        onLongPress={conVoz ? onMantenerVoz : undefined}
        accessibilityRole="button"
        accessibilityLabel={conVoz ? ETIQUETA_DE_LA_FASE[fase] : 'Saludar a Áureo'}
        accessibilityHint={conVoz && onMantenerVoz ? 'Mantén presionado para cerrar la conversación' : undefined}
        style={estilos.aureo}
      >
        <Aureo
          gesto={conVoz ? gestoDeLaVoz(fase) : saludando ? 'saluda' : 'reposo'}
          size={69}
          quieto={!animado || (!conVoz && !saludando)}
        />
      </Pressable>
      <View style={estilos.textos}>
        <Text accessibilityRole="header" style={[estilos.titulo, { color: c.textStrong }]}>
          Hoy
        </Text>
        <Text style={[letraDeHoy.nota, { color: c.textSoft }]}>{fecha}</Text>
      </View>
      {cifra ? (
        <Presionable
          onPress={onAbrirHabitos}
          accessibilityRole="button"
          accessibilityLabel={`Hábitos de hoy, ${hechos} de ${total}. Abrir Entrenar`}
          style={estilos.avance}
        >
          <Icon name="checkCheck" size={TAMANO_ICONO.normal} color={c.goldInk} />
          <Text maxFontSizeMultiplier={1.2} style={[estilos.hechos, letraDeHoy.cifras, { color: c.goldInk }]}>
            {hechos}
          </Text>
          <Text maxFontSizeMultiplier={1.2} style={[estilos.total, letraDeHoy.cifras, { color: c.textSoft }]}>
            /{total}
          </Text>
        </Presionable>
      ) : null}
      <BotonDeSerEnLaCabecera />
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  aureo: { marginLeft: -6 },
  textos: { flex: 1, gap: 4 },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 30, lineHeight: 34, letterSpacing: -1.2 },
  avance: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 4 },
  hechos: { fontFamily: fuentes.redondaFuerte, fontSize: 19, marginLeft: 5 },
  total: { fontFamily: fuentes.redondaFuerte, fontSize: 14, marginTop: 4 },
});
