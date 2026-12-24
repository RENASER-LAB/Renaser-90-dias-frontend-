import { LLENAR_EL_FONDO } from '../../../theme/fondoDeImagen';
import { fuentes } from '../../../theme/fuentes';
import React, { useEffect, useState } from 'react';
import { ImageBackground, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../../theme/ThemeContext';
import { dark, type Palette } from '../../../theme/tokens';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { tacto } from '../../../utils/tacto';
import { dibujoDeLaFase, fondoDeLaFase, type FaseConDibujo } from '../../objetivos/arte/dibujosDePlan';
import { esNavidadEnPlan } from '../../objetivos/arte/paletaDePlan';
import { TINTAS_DE_FASE } from '../../objetivos/arte/tintasDeFase';
import { AnimalDeAdministracion } from '../../objetivos/components/plan/AnimalDeAdministracion';
import { fasesEnOrden, type DiasDeLaFase } from '../../home/utils/faseEnCurso';
import type { AnimalParaLaTarjeta } from '../utils/animalConfigurado';

const ENTRADA = { damping: 14, stiffness: 170, reduceMotion: ReduceMotion.System } as const;
/** La proporción de las tarjetas de «Mi recorrido» (975 × 357), que es el dibujo que se usa. */
const PROPORCION = 357 / 975;
const ALTO_MINIMO = 118;
/** El mismo lugar que ocupa el animal dibujado, a la derecha; el texto se queda en el resto. */
export const LUGAR_DEL_ANIMAL = { right: '1%', top: '8.3%', width: '34%', height: '91.7%' } as const;
export const ANCHO_DEL_TEXTO = '64%';

/**
 * La franja de tu fase en Yo (spec 063 FR-012, mockup «Pasos»): el dibujo de la fase con su animal a la derecha, «Fase 2 de 4», el nombre y
 * «El Método →»; debajo, «Día N de M» con un tramo por fase (cada uno tan ancho como sus días).
 *
 * Los dibujos son los de Plan (`dibujoDeLaFase('recorrido', …)`), con su versión de Navidad y de noche. Si Administración puso la imagen de la
 * fase, va el fondo sin animal y encima la suya; si no carga, vuelve el dibujo de la app.
 *
 * **Es la misma que ve el administrador al previsualizar** (`AnimalDeFaseDetalleScreen`): por eso recibe todo por props, y la paleta opcional
 * para dibujarla en claro y en oscuro. `rango` y lo que queda de la fase los dice la etiqueta del lector de pantalla y El Método.
 * `celebrar` (solo la primera vez que se entra en una fase): aterriza desde un 92 % con un resorte corto y una vibración.
 */
export function TarjetaDeFase({
  numero,
  totalDeFases,
  nombreDeLaFase,
  rango,
  animal,
  diasDeLaFase,
  diaDelPrograma,
  diasDelPrograma,
  celebrar = false,
  paleta,
  onAbrir,
}: {
  numero: number;
  totalDeFases: number;
  nombreDeLaFase: string;
  /** «Días 8–34», de `FASES_EN_ORDEN`: el mismo rótulo de Plan. */
  rango: string;
  animal: AnimalParaLaTarjeta;
  diasDeLaFase?: DiasDeLaFase | null;
  diaDelPrograma?: number | null;
  diasDelPrograma: number;
  celebrar?: boolean;
  paleta?: Palette;
  onAbrir?: () => void;
}) {
  const tema = useTheme();
  const c = paleta ?? tema.c;
  const oscuro = paleta ? paleta === dark : tema.mode === 'dark';
  const navidad = esNavidadEnPlan();
  const fase = (Math.min(4, Math.max(1, numero)) as FaseConDibujo);
  const tinta = TINTAS_DE_FASE[fase][oscuro ? 'noche' : 'dia'];
  const [fallo, setFallo] = useState(false);
  const [ancho, setAncho] = useState(0);
  const configurado = !fallo && animal.imagen !== animal.imagenDeRespaldo ? animal.imagen : null;
  const escala = useSharedValue(1);

  useEffect(() => setFallo(false), [animal.imagen]);
  useEffect(() => {
    if (!celebrar) return;
    escala.set(0.92);
    escala.set(withSpring(1, ENTRADA));
    tacto.logro();
  }, [celebrar, escala]);
  const estiloDeEntrada = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));

  const dichoDelDia = diaDelPrograma != null ? `Día ${diaDelPrograma} de ${diasDelPrograma}` : null;
  const loQueQueda = diasDeLaFase ? queQuedaDeLaFase(diasDeLaFase) : null;
  const etiqueta =
    `Fase ${numero} de ${totalDeFases}, ${nombreDeLaFase}, ${rango.toLowerCase()}. Tu animal: ${animal.nombre}.` +
    (dichoDelDia ? ` ${dichoDelDia}.` : '') +
    (loQueQueda ? ` ${loQueQueda}.` : '');
  const contenido = (
    <>
      <Animated.View style={estiloDeEntrada}>
        <ImageBackground
          source={configurado ? fondoDeLaFase('recorrido', fase, { navidad, oscuro }) : dibujoDeLaFase('recorrido', fase, { navidad, oscuro })}
          onLayout={(e: LayoutChangeEvent) => setAncho(e.nativeEvent.layout.width)}
          style={[estilos.franja, { minHeight: Math.max(ALTO_MINIMO, Math.round(ancho * PROPORCION)) }]}
          imageStyle={[LLENAR_EL_FONDO, estilos.imagen]}
          resizeMode="cover"
        >
          {configurado ? <AnimalDeAdministracion imagen={configurado} alFallar={() => setFallo(true)} lugar={LUGAR_DEL_ANIMAL} /> : null}
          <View style={estilos.textos}>
            <Text style={[estilos.rotulo, { color: tinta.rotulo }]}>
              {celebrar ? `¡Entraste en la Fase ${numero}!` : `Fase ${numero} de ${totalDeFases}`}
            </Text>
            <Text style={[estilos.nombre, nombreDeLaFase.length > 20 && estilos.nombreLargo, { color: tinta.titulo }]}>{nombreDeLaFase}</Text>
            <View style={estilos.enlace}>
              <Text style={[estilos.textoDelEnlace, { color: tinta.titulo }]}>El Método</Text>
              <Icon name="arrow" size={TAMANO_ICONO.chico} color={tinta.titulo} />
            </View>
          </View>
        </ImageBackground>
      </Animated.View>
      {diaDelPrograma != null ? <DiaDelPrograma dia={diaDelPrograma} duracion={diasDelPrograma} paleta={c} /> : null}
    </>
  );
  return onAbrir ? (
    <Presionable onPress={onAbrir} accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityHint="Abre El Método Renaser">
      {contenido}
    </Presionable>
  ) : (
    <View accessible accessibilityLabel={etiqueta}>
      {contenido}
    </View>
  );
}

/** «Día 16 de 90» y un tramo por fase: lleno lo que ya pasó. El día es el mismo que dicen Plan y Hoy. */
function DiaDelPrograma({ dia, duracion, paleta: c }: { dia: number; duracion: number; paleta: Palette }) {
  return (
    <View style={estilos.dia}>
      <Text style={[estilos.cifraDelDia, { color: c.textStrong }]}>
        {`Día ${dia} `}
        <Text style={[estilos.deCuantos, { color: c.textSoft }]}>{`de ${duracion}`}</Text>
      </Text>
      <View style={estilos.tramos} importantForAccessibility="no-hide-descendants">
        {fasesEnOrden(duracion).map(f => {
          const total = f.ultimoDia - f.primerDia + 1;
          const lleno = Math.min(1, Math.max(0, (dia - f.primerDia + 1) / total));
          return (
            <View key={f.clave} testID="tramo-de-fase" style={[estilos.tramo, { flexGrow: total, backgroundColor: c.divider }]}>
              <View testID="relleno-de-tramo" style={[estilos.relleno, { width: `${Math.round(lleno * 100)}%`, backgroundColor: c.gold }]} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  franja: { width: '100%', justifyContent: 'center' },
  imagen: { borderRadius: 21 },
  textos: { width: ANCHO_DEL_TEXTO, paddingLeft: 18, paddingVertical: 14, gap: 2 },
  rotulo: { fontFamily: fuentes.seminegrita, fontSize: 13, lineHeight: 18 },
  nombre: { fontFamily: fuentes.redondaFuerte, fontSize: 22.5, lineHeight: 26, letterSpacing: -1 },
  nombreLargo: { fontSize: 18, lineHeight: 22 },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 },
  textoDelEnlace: { fontFamily: fuentes.seminegrita, fontSize: 13, lineHeight: 17 },
  dia: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 16, rowGap: 6, marginTop: 14 },
  cifraDelDia: { fontFamily: fuentes.redondaFuerte, fontSize: 16, lineHeight: 20, fontVariant: ['tabular-nums'] },
  deCuantos: { fontFamily: fuentes.media, fontSize: 13 },
  tramos: { flex: 1, minWidth: 160, flexDirection: 'row', gap: 3 },
  tramo: { flexBasis: 0, height: 6, borderRadius: 3, overflow: 'hidden' },
  relleno: { height: 6, borderRadius: 3 },
});

/** Lo que falta de la fase, con las mismas cuentas que «Días 8–34» de Plan: el día 34 de esa fase es el último. */
export function queQuedaDeLaFase({ dia, total }: DiasDeLaFase): string {
  const quedan = total - dia;
  if (quedan <= 0) return 'Último día de esta fase';
  return quedan === 1 ? 'Te queda 1 día en esta fase' : `Te quedan ${quedan} días en esta fase`;
}
