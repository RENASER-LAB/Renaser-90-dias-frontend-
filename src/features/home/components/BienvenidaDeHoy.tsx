import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { useMinutoActual } from '../../../hooks/useMinutoActual';
import { useSystemBackHandler } from '../../../hooks/useSystemBackHandler';
import { fuentes } from '../../../theme/fuentes';
import { useResponsive } from '../../../theme/responsive';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';
import { fraseDelDia } from '../../confrontacion/utils/fraseDelDia';
import { Aureo, type GestoDeAureo } from '../../fenix/components/Aureo';
import { useGestoMomentaneo } from '../../fenix/hooks/useGestoMomentaneo';
import { DESCANSO_ENTRE_GESTOS_MS, gestoDeLaRonda } from '../../fenix/utils/gestosDeAureo';
import { IlustracionDeHabito } from '../../habits/components/IlustracionDeHabito';
import { marcarSerEnLaCabecera } from '../../renasia/state/serEnLaCabecera';
import type { FaseDeVoz } from '../../renasia/hooks/useConversacionPorVoz';
import { adornoDeLaHora } from '../utils/bienvenida';
import { fechaLarga } from '../utils/semanaDeHoy';
import { gestoDeLaVoz } from '../utils/vozEnHoy';
import { BotonHablarConSer } from './BotonHablarConSer';
import { DeslizarParaEmpezar } from './DeslizarParaEmpezar';
import { VueloDeLlegada } from './VueloDeLlegada';
import type { BotonDeVozDeLaTarjeta } from './TarjetaAccionDeHoy';

/**
 * La Bienvenida de Hoy (spec 063 FR-004, mockup `hoy-fenix.html`): la fecha, la hora, Áureo, la frase del día, «Hablar con SER» y «Desliza para
 * empezar». No es un `Modal`: es un estado de Hoy con la barra de pestañas escondida, para que las hojas de SER (consentimiento, propuestas)
 * salgan encima sin pelearse. El atrás del sistema la cierra.
 */
export function BienvenidaDeHoy({
  diaPrograma,
  fechaDeHoy,
  fase,
  voz,
  bloqueDeVoz,
  comentario = null,
  onCerrar,
}: {
  diaPrograma: number | null | undefined;
  fechaDeHoy: string | null;
  fase: FaseDeVoz;
  voz: BotonDeVozDeLaTarjeta;
  /** Lo que la voz tiene para mostrar (`BloqueDeVoz`). */
  bloqueDeVoz: React.ReactNode;
  /** El gesto que sigue al saludo, según el día (`comentarioDeLaBienvenida`). */
  comentario?: GestoDeAureo | null;
  onCerrar: () => void;
}) {
  const { c } = useTheme();
  const { rs, isShort, horizontalPadding } = useResponsive();
  const ahora = useMinutoActual();
  const frase = fraseDelDia(diaPrograma, fechaDeHoy);
  /* Llega volando y saluda, después comenta el día (si hay qué) y va alternando gestos con un descanso. El comentario se lee cuando termina de
     llegar: para entonces los datos ya están, sin que la Bienvenida los espere. Con la voz de SER abierta manda la voz, y con «reducir
     movimiento» no hay ronda. */
  const reducido = useReducedMotion();
  const [gesto, mostrar] = useGestoMomentaneo(true, 'llega');
  const comentado = useRef(false);
  const vuelta = useRef(0);
  useEffect(() => {
    if (gesto !== null) return;
    if (!comentado.current) {
      comentado.current = true;
      if (comentario) return mostrar(comentario);
    }
    if (reducido || fase !== 'reposo') return;
    const reloj = setTimeout(() => mostrar(gestoDeLaRonda(vuelta.current++)), DESCANSO_ENTRE_GESTOS_MS);
    return () => clearTimeout(reloj);
  }, [gesto, comentario, mostrar, reducido, fase]);
  /* La Bienvenida ya trae «Hablar con SER»: el botón flotante no se dibuja encima. */
  useEffect(() => marcarSerEnLaCabecera(), []);
  useSystemBackHandler(() => {
    onCerrar();
    return true;
  });

  const saludar = () => {
    tacto.seleccion();
    mostrar('saluda');
  };
  const palabras = useSharedValue(reducido ? 1 : 0);
  const estiloDeLasPalabras = useAnimatedStyle(() => ({ opacity: palabras.get(), transform: [{ translateY: (1 - palabras.get()) * 10 }] }));
  const hora = `${ahora.getHours()}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  const ladoDeAureo = rs(isShort ? 150 : 218);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[estilos.pantalla, { backgroundColor: c.bg }]} testID="bienvenida-de-hoy">
      <Animated.View entering={FadeIn.duration(140).reduceMotion(ReduceMotion.System)} style={estilos.pantalla}>
        <ScrollView
          contentContainerStyle={[estilos.contenido, { paddingHorizontal: horizontalPadding + 6 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={estilos.saludo}>
            <IlustracionDeHabito id={adornoDeLaHora(ahora.getHours())} ancho={rs(isShort ? 52 : 68)} />
            <Text style={[estilos.fecha, { color: c.textStrong }]}>{fechaLarga(ahora)}</Text>
            <Text maxFontSizeMultiplier={1} style={[estilos.hora, { color: c.textStrong, fontSize: rs(isShort ? 68 : 88), lineHeight: rs(isShort ? 78 : 100) }]}>
              {hora}
            </Text>
          </View>
          <Pressable onPress={saludar} accessibilityRole="button" accessibilityLabel="Saludar a Áureo" style={estilos.aureo}>
            <VueloDeLlegada lado={ladoDeAureo} palabras={palabras}>
              {alVerse => <Aureo gesto={fase !== 'reposo' ? gestoDeLaVoz(fase) : (gesto ?? 'reposo')} size={ladoDeAureo} onVisible={alVerse} />}
            </VueloDeLlegada>
          </Pressable>
          {/* Las palabras entran cuando Áureo ya pasó por ahí; el deslizador está desde el principio: nada hace esperar. */}
          <Animated.View style={[estilos.palabras, estiloDeLasPalabras]}>
            {frase ? <Text style={[estilos.cita, { color: c.textStrong }]}>{frase.texto}</Text> : null}
            <BotonHablarConSer voz={voz} centrado />
            {bloqueDeVoz}
          </Animated.View>
          <View style={estilos.abajo}>
            <DeslizarParaEmpezar onEmpezar={onCerrar} />
          </View>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-between', paddingTop: 20, paddingBottom: 16, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  saludo: { alignItems: 'center', gap: 6 },
  fecha: { fontFamily: fuentes.redondaFuerte, fontSize: 19, lineHeight: 24, letterSpacing: -0.6, textAlign: 'center' },
  hora: { fontFamily: fuentes.redondaFuerte, letterSpacing: -3, fontVariant: ['tabular-nums'] },
  aureo: { zIndex: 1 },
  palabras: { alignSelf: 'stretch', alignItems: 'stretch', gap: 8 },
  cita: { fontFamily: fuentes.redondaFuerte, fontSize: 28, lineHeight: 33, letterSpacing: -1.1, textAlign: 'center' },
  abajo: { alignSelf: 'stretch' },
});
