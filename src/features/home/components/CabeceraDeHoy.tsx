import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { entradaPendiente } from '../../../components/EntradaDePantalla';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';
import { Aureo } from '../../fenix/components/Aureo';
import { useGestoMomentaneo } from '../../fenix/hooks/useGestoMomentaneo';
import { BotonDeSerEnLaCabecera } from '../../renasia/components/BotonDeSerEnLaCabecera';
import type { FaseDeVoz } from '../../renasia/hooks/useConversacionPorVoz';
import { gestoDeLaVoz, ETIQUETA_DE_LA_FASE } from '../utils/vozEnHoy';
import { letraDeHoy } from './estiloDeHoy';

/**
 * La cabecera de Hoy (spec 063 FR-005): Áureo, «Hoy», la fecha, los hábitos registrados de hoy sobre el total y el chat de SER.
 *
 * Áureo se mueve por algo: saluda al entrar a Hoy (una vez por apertura de la app) y cuando lo tocan, celebra al cumplir un hábito o una
 * acción, y escucha, piensa o habla con la voz de SER. El resto del tiempo está quieto. Con la voz activa, tocarlo y mantenerlo hacen lo
 * mismo que hacía el orbe.
 */
export function CabeceraDeHoy({
  fecha,
  cifra,
  onAbrirHabitos,
  fase,
  animado,
  onTocarVoz,
  onMantenerVoz,
  accionesCumplidas = null,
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
  /** Acciones de hoy ya cumplidas; `null` = todavía no se leyeron. */
  accionesCumplidas?: number | null;
}) {
  const { c } = useTheme();
  const [gesto, mostrar] = useGestoMomentaneo(animado);
  const [alEntrar] = useState(() => entradaPendiente('hoy'));
  useEffect(() => {
    if (alEntrar) mostrar('saluda');
  }, [alEntrar, mostrar]);
  const [hechos, total] = cifra ? cifra.split('/') : [];
  useAlSubir(cifra ? Number(hechos) : null, () => mostrar('celebra'));
  useAlSubir(accionesCumplidas, () => mostrar('celebra'));

  const conVoz = fase !== 'reposo';
  const tocar = () => {
    if (conVoz) {
      onTocarVoz();
      return;
    }
    tacto.seleccion();
    mostrar('saluda');
  };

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
          gesto={conVoz ? gestoDeLaVoz(fase) : (gesto ?? 'reposo')}
          size={69}
          quieto={!animado || (!conVoz && !gesto)}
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

/** Avisa cuando un número conocido sube. La primera lectura no cuenta: no es algo que se acabe de cumplir. */
function useAlSubir(valor: number | null, alSubir: () => void) {
  const anterior = useRef<number | null>(null);
  useEffect(() => {
    if (valor === null) return;
    if (anterior.current !== null && valor > anterior.current) alSubir();
    anterior.current = valor;
    // Solo por el número: el aviso cambia de identidad en cada dibujo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor]);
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
