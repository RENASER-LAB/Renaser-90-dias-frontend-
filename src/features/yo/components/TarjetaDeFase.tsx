import { fuentes } from '../../../theme/fuentes';
import React, { useEffect, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../../theme/ThemeContext';
import { escalaDeLetra } from '../../../theme/topeDeLetra';
import type { Palette } from '../../../theme/tokens';
import { Presionable } from '../../../components/Presionable';
import { Regleta } from '../../../components/Regleta';
import { tacto } from '../../../utils/tacto';
import type { AnimalParaLaTarjeta } from '../utils/animalConfigurado';
import type { DiasDeLaFase } from '../../home/utils/faseEnCurso';
import { medidasDeLaTarjetaDeFase, PADDING_DE_LA_TARJETA, SALIDA_POR_LA_DERECHA } from '../utils/medidasDeLaTarjetaDeFase';

const ENTRADA = { damping: 14, stiffness: 170, reduceMotion: ReduceMotion.System } as const;
const ALTO = 154;
const ROMANOS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const enRomano = (n: number) => ROMANOS[n] ?? String(n);

/** Un nombre largo («Sistema de Alto Rendimiento») baja un punto para no pisar al animal. */
function tamanoDelTitulo(nombre: string) {
  return nombre.length > 20 ? { fontSize: 23, lineHeight: 26 } : { fontSize: 27, lineHeight: 30 };
}

/**
 * La tarjeta de tu fase en Yo (rediseño del 2026-12-14, mockup `aprendiz.html` del dueño): «Fase II de IV», el nombre con serifa, «Días 8 al
 * 34» y el animal a la derecha sobre un resplandor dorado; debajo, «Día 18 de 90» con su regleta. Claro y oscuro.
 *
 * > **Corregido 2026-12-14.** Era el diseño B (2026-10-06), más alto, con «Tu animal: Gorila», la barra de la fase y «Te quedan 19 días en
 * > esta fase». Lo que ya no se ve lo sigue diciendo la etiqueta para el lector de pantalla.
 *
 * **Es la misma que ve el administrador al previsualizar** (`AnimalDeFaseDetalleScreen`): por eso
 * recibe todo por props, la imagen incluida, y la paleta opcional para dibujarla en claro y en oscuro a
 * la vez.
 *
 * - `imagen` es la configurada o la de la app; si no carga (URL vencida, sin red) cae a
 *   `imagenDeRespaldo`.
 * - `rango` («Días 8–34») son los mismos días que muestra Plan (pedido del dueño, 2026-10-06); acá se leen «Días 8 al 34».
 * - `onAbrir`: al tocarla se abre El Método. Sin él (la vista previa de Administración) no es un botón.
 * - **El animal nunca tapa el texto** (2026-10-06): su tamaño y el ancho reservado a la columna de texto
 *   salen de `medidasDeLaTarjetaDeFase` con el ancho real de la tarjeta (`onLayout`) y la letra del sistema.
 *   A 360 px el gorila de 240 px quedaba encima de «de esta fase» y «en total».
 * - `celebrar` (sólo la primera vez que se entra en una fase): el animal aterriza desde un 82 % con un
 *   resorte corto y una sola vibración. Con «reducir movimiento» el sistema salta la animación.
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
  const { t } = tema;
  const [fallo, setFallo] = useState(false);
  const ventana = useWindowDimensions();
  /* Hasta el primer `onLayout` se estima con la ventana (Yo deja 18 px por lado); después manda el ancho real. */
  const [ancho, setAncho] = useState<number | null>(null);
  const { ladoDelAnimal, reservaDerecha } = medidasDeLaTarjetaDeFase(
    ancho ?? ventana.width - 36,
    // La letra de la app no crece más que el tope global: reservar más sería quitarle sitio al animal sin necesidad.
    escalaDeLetra(ventana.fontScale),
  );
  const escala = useSharedValue(1);

  useEffect(() => setFallo(false), [animal.imagen]);
  useEffect(() => {
    if (!celebrar) return;
    escala.set(0.82);
    escala.set(withSpring(1, ENTRADA));
    tacto.logro();
  }, [celebrar, escala]);
  const estiloAnimal = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));

  const dichoDelDia = diaDelPrograma != null ? `Día ${diaDelPrograma} de ${diasDelPrograma}` : null;
  const loQueQueda = diasDeLaFase ? queQuedaDeLaFase(diasDeLaFase) : null;
  const etiqueta =
    `Fase ${numero} de ${totalDeFases}, ${nombreDeLaFase}, ${rango.toLowerCase()}. Tu animal: ${animal.nombre}.` +
    (dichoDelDia ? ` ${dichoDelDia}.` : '') +
    (loQueQueda ? ` ${loQueQueda}.` : '');
  const contenido = (
    <>
      <View
        onLayout={e => setAncho(e.nativeEvent.layout.width)}
        style={{ minHeight: ALTO, borderRadius: 22, overflow: 'hidden', backgroundColor: c.goldWash }}
      >
        <LinearGradient
          colors={[c.goldWash, c.goldWash, c.ring3]}
          locations={[0, 0.4, 1]}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', right: -SALIDA_POR_LA_DERECHA, bottom: -4, width: ladoDelAnimal, height: ladoDelAnimal }, estiloAnimal]}
        >
          <Image
            source={fallo ? animal.imagenDeRespaldo : animal.imagen}
            onError={() => setFallo(true)}
            contentFit="contain"
            contentPosition="bottom right"
            style={{ width: ladoDelAnimal, height: ladoDelAnimal }}
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
        {/* Si un nombre largo da otra línea, la tarjeta crece; el animal nunca tapa el texto (`medidasDeLaTarjetaDeFase`). */}
        <View style={{ flex: 1, minHeight: ALTO, padding: PADDING_DE_LA_TARJETA, paddingRight: reservaDerecha, justifyContent: 'center', gap: 7 }}>
          <Text style={[t.small, { color: c.goldInk, fontFamily: fuentes.seminegrita }]}>
            {celebrar ? `¡Entraste en la Fase ${enRomano(numero)}!` : `Fase ${enRomano(numero)} de ${enRomano(totalDeFases)}`}
          </Text>
          <Text style={{ fontFamily: fuentes.serif, ...tamanoDelTitulo(nombreDeLaFase), letterSpacing: -0.9, color: c.textStrong }}>
            {nombreDeLaFase}
          </Text>
          <Text style={[t.small, { color: c.textSoft, fontSize: 14 }]}>{rango.replace('–', ' al ')}</Text>
        </View>
      </View>
      {dichoDelDia ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 13 }}>
          <Text style={[t.small, { color: c.goldInk, fontFamily: fuentes.seminegrita, fontVariant: ['tabular-nums'] }]}>{dichoDelDia}</Text>
          {/* El mismo día que Plan y Hoy («Día 30 de 90»), no el día dentro de la fase. */}
          <Regleta avance={(diaDelPrograma ?? 0) / diasDelPrograma} paleta={c} />
        </View>
      ) : null}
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

/** Lo que falta de la fase, con las mismas cuentas que «Días 8–34» de Plan: el día 34 de esa fase es el último. */
export function queQuedaDeLaFase({ dia, total }: DiasDeLaFase): string {
  const quedan = total - dia;
  if (quedan <= 0) return 'Último día de esta fase';
  return quedan === 1 ? 'Te queda 1 día en esta fase' : `Te quedan ${quedan} días en esta fase`;
}
