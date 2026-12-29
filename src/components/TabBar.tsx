import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform, View, Text, Pressable, StyleSheet, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { fuentes } from '../theme/fuentes';
import { useResponsive } from '../theme/responsive';
import { Icon, type IconName } from './Icon';
import { pestanasOcultas } from '../navigation/pestanasOcultas';
import { fijarEspacioDeLaBarra } from '../navigation/barraAlDesplazar/espacioDeLaBarra';
import { useBarraInferior } from '../navigation/barraAlDesplazar/BarraInferior';
import { esNavidadEnPlan, paletaDePlan } from '../features/objetivos/arte/paletaDePlan';
import { useFuncionalidad } from '../features/plataforma/estado/useFuncionalidad';
import { CLAVES } from '../features/plataforma/utils/clavesDeLaApp';
import { avisarQueLaBarraSeMovio, registrarBotonDePestana } from '../features/recorrido/estado/focoDeLasPestanas';

/**
 * El ícono de cada pestaña, **todos en este mapa** —también el del botón dorado de TRAINING—: cambiar
 * uno, o volver atrás, es cambiar una línea.
 *
 * > **Cambiado el 2026-10-05**, pedido del dueño: «la parte de abajo, íconos que le correspondan».
 * > Eran `sun` (Hoy), `doc` (Plan), `diamond` (Training, fijo en el botón central y fuera de este
 * > mapa), `users` (Comunidad) y `user` (Yo): no decían qué hay en cada pestaña, y los cinco ya
 * > significaban otra cosa dentro de la app (el sol es el modo claro de Ajustes y el ritual del
 * > mediodía; la hoja, un recurso de lección o una evidencia de texto; el diamante, la fase 2 del
 * > programa; `users`, la Tribu; `user`, «Editar perfil»). Ahora: la casa de «inicio» para el tablero
 * > del día, la planilla para el plan, el brazo de 💪 para el entrenamiento diario, un grupo de tres
 * > (la Tribu es de dos) para la comunidad y la persona en un círculo de «mi cuenta» para Yo.
 * > El dueño eligió este juego (el 2) entre las opciones del mosaico `barra-iconos-opciones.png`;
 * > `barraDePestanasIconos.test.ts` frena que se repita un dibujo que ya significa otra cosa.
 */
const ICONS: Record<string, IconName> = { Hoy: 'house', Plan: 'clipboardList', Training: 'bicepsFlexed', Comunidad: 'usersThree', Yo: 'circleUser' };
const LABELS: Record<string, string> = { Hoy: 'Hoy', Plan: 'Plan', Training: 'Entrenar', Comunidad: 'Comunidad', Yo: 'Yo' };

/**
 * **Los cinco nombres se ven siempre**, y la pestaña activa se distingue por el color dorado
 * (el resto queda en `tabInactive`) y por una **pastilla `goldWash` detrás de su ícono**.
 *
 * > **Cambiado el 2026-10-05**, decisión del dueño (opción 5 del mosaico `barra-iconos-opciones.png`,
 * > aprobada junto con los íconos nuevos). Decía: «la pestaña activa se distingue por el color
 * > dorado». Solo el color no alcanzaba: en modo claro el dorado de la abierta (#856C35) y el gris de
 * > las demás (#736C60) tienen casi el mismo brillo —contraste 1,04 : 1; en oscuro 1,37 : 1—, los
 * > separaba nada más el tono, que es lo primero que se pierde con la vista de 40 a 60 años. La
 * > pastilla es la marca de Android (Material 3): una forma grande, sin rellenar el ícono.
 * > - Va por fuera del flujo (`absolute`, en una caja del tamaño del ícono): no cambia el alto de la
 * >   barra ni corre los nombres.
 * > - No en TRAINING: su botón ya es el círculo dorado.
 * > - **Sin animación**, a propósito: se cambia de pestaña decenas de veces al día y la pantalla
 * >   cambia en el acto; una pastilla que llegara 150 ms después se sentiría lenta (mismo criterio
 * >   que «las pestañas no se deslizan»). Por eso tampoco hay nada que apagar con «reducir
 * >   movimiento».
 *
 * > **Corregido el 2026-09-15.** Del 2026-09-14 al 2026-09-15 el nombre se vio SOLO en la pestaña
 * > activa, para descargar la franja. El dueño lo revirtió al verlo funcionando: con cuatro íconos
 * > sin rótulo no se sabe dónde está uno ni adónde lleva cada uno. Es el mismo criterio que ya
 * > estaba escrito tres párrafos más abajo y que en su momento evitó quitar los nombres del todo —
 * > un diamante para "Training" o una hoja para "Plan" no son evidentes para un público de 40 a 60
 * > años.
 *
 * > **Cambiado el 2026-12-14** (rediseño del aprendiz, mockup `aprendiz.html` del dueño). Entrenar ya no es un círculo dorado que asoma: las
 * > cinco pestañas son iguales, con su nombre en tipo oración. La abierta lleva una **marca dorada arriba** y un resplandor suave, además del
 * > color; reemplaza a la pastilla. Sin animación, por lo mismo que decía la pastilla.
 *
 * > **Cambiado el 2026-12-23** (rediseño de Hoy y Yo; el dueño dio de referencia la barra de Uber: «limpio y el sombreado es acorde, pero en
 * > nuestros colores»). Una **píldora blanca que flota**, más angosta que la pantalla: el contenido pasa por detrás de su mitad de arriba y se
 * > desvanece (`SOLAPE`). La abierta va en dorado oscuro, con el nombre en negrita y un **punto dorado** debajo: la que eligió entre cinco.
 * > Descartó el resplandor y todo fondo detrás del ícono. Sin animación, por lo mismo que la pastilla.
 *
 * > **Cambiado el 2026-12-28** (dueño: «quita el punto debajo, deja solo la figura como se viene manejando y hazlo como Uber, que lo tiene un poco
 * > arriba»). Sin punto: la abierta se dice con el dorado del ícono y del nombre, y con la negrita. La píldora sube `AIRE_DEBAJO`.
 *
 * El lector de pantalla no lee este texto sino el `accessibilityLabel` del `Pressable`, que se
 * mantiene en las cinco y es de donde las pruebas E2E toman la pestaña
 * (`getByRole('tab', { name: /^hoy$/i })`): mostrar u ocultar el rótulo visible no toca ninguna
 * de las dos cosas.
 *
 * Se descartó quitar los nombres del todo, como pide la referencia del dueño (Facebook): esos
 * íconos se aprendieron hace quince años, y acá un diamante para "Training" o una hoja para "Plan"
 * no son evidentes para un público de 40 a 60 años — el mismo criterio por el que la regla §4 de .arnes/AGENTS.md
 * fija tamaños mínimos de lectura.
 */
export function TabBar({ state, navigation, descriptors }: BottomTabBarProps) {
  const { c: coloresDeLaApp, t, mode } = useTheme();
  /* La noche de Navidad de Plan (2026-12-22): la barra usa su paleta solo mientras Plan (como ruta) está abierto. */
  const planRuta = useFuncionalidad(CLAVES.planRuta);
  const enPlan = state.routes[state.index].name === 'Plan' && planRuta.prendida && planRuta.disponible;
  const c = (enPlan ? paletaDePlan(mode, esNavidadEnPlan()) : null) ?? coloresDeLaApp;
  const insets = useSafeAreaInsets();
  const { rs, isTablet } = useResponsive();
  const ocultaPorLaPantalla = pestanasOcultas(descriptors[state.routes[state.index].key]?.options);
  const barra = useBarraInferior();
  const inset = insets.bottom;

  /* «Ocultar la barra al desplazar» (2026-10-02, ver `navigation/barraAlDesplazar`). Al cambiar
     de pestaña, y al abrir o cerrar una conversación a pantalla completa, la barra vuelve a la
     vista: nadie llega a una pestaña sin la navegación. */
  const mostrar = barra?.mostrar;
  useEffect(() => {
    mostrar?.();
  }, [state.index, ocultaPorLaPantalla, mostrar]);

  /* La barra NO se desmonta y flota sobre la pantalla (2026-12-29, pedido del dueño: «que se transparente como Uber»): detrás de la píldora solo hay
     un velo (`VELO`) y las listas pasan por debajo (`ScrollBajoLaBarra`). Lo que tapa se anota en `espacioDeLaBarra`: las pestañas lo reservan
     como relleno de abajo (`RootNavigator`), para lo que va fijo, y las listas se lo devuelven. Es siempre el mismo, esté a la vista o escondida:
     ninguna pantalla cambia de alto al esconderse. Se monta `SOLAPE` sobre ese espacio, menos que los 36 de relleno final de la regla §2.
     Se desliza con `transform` en el hilo de UI (Reanimated): baja su alto entero más `SOBRESALE`.
     > **Corregido el 2026-12-29.** Antes una caja en el flujo reservaba el lugar, pintada de `c.bg` con un desvanecido encima, y cambiaba de
     > alto al esconderse la barra. */
  const sube = mode === 'dark' ? SUBE_DE_NOCHE : 0;
  const altoQueGana = barra?.altoQueGana;
  const [altoBarra, setAltoBarra] = useState<number | null>(null);
  const escondidaEnJs = useSyncExternalStore(barra?.suscribir ?? sinSuscripcion, () => barra?.estaEscondida() ?? false);
  const medir = (e: LayoutChangeEvent) => {
    const alto = e.nativeEvent.layout.height;
    if (altoQueGana) altoQueGana.value = Math.max(0, alto - inset - SOLAPE);
    if (alto !== altoBarra) setAltoBarra(alto);
  };
  useEffect(() => {
    fijarEspacioDeLaBarra(ocultaPorLaPantalla || altoBarra === null ? 0 : Math.max(0, altoBarra - SOLAPE + sube));
  }, [ocultaPorLaPantalla, altoBarra, sube]);
  useEffect(() => () => fijarEspacioDeLaBarra(0), []);
  const escondida = barra?.escondida;
  const estiloDeLaBarra = useAnimatedStyle(() => {
    if (!escondida || !altoQueGana) return {};
    return { transform: [{ translateY: escondida.value * (altoQueGana.value + inset + SOLAPE + SOBRESALE + sube) }] };
  });
  /* 2026-09-26: una pestaña puede pedir la pantalla entera (una conversación de Comunidad, como en
     WhatsApp) con `tabBarStyle: { display: 'none' }`. Una barra propia no lee esa opción sola, así
     que se mira acá; ver `navigation/pestanasOcultas.ts`. Va después de los hooks a propósito. */
  if (ocultaPorLaPantalla) {
    return null;
  }

  const velo = mode === 'dark' ? VELO_DE_NOCHE : VELO;
  const iconSize = rs(22);
  const maxBarWidth = isTablet ? 420 : 356;

  return (
    /* BUG (2026-09-04): en modo oscuro esta barra se veía BLANCA. `c.cardBg` es translúcido en la
       paleta oscura (`rgba(255,255,255,0.04)`): está pensado para apoyarse sobre `c.bg` y dar una
       tarjeta apenas más clara. Pero la TabBar la dibuja el navegador FUERA del `SafeAreaView` de
       la pantalla, así que detrás no había fondo del tema sino la vista raíz de React Native, que
       es BLANCA por defecto — y 4% de blanco sobre blanco da blanco puro. Por eso también el aro
       del botón central salía blanco.
       Arreglo: se pinta `c.bg` opaco de base y `c.cardBg` como capa encima, reproduciendo
       exactamente la composición "tarjeta sobre página" que el token asume. En modo claro no
       cambia nada visible (`bg` #FCFBF9 y `cardBg` #FDFCFA son opacos y casi idénticos). */
    <View testID="caja-de-la-barra" pointerEvents="box-none" style={styles.encima}>
      <Animated.View
        onLayout={medir}
        pointerEvents={escondidaEnJs ? 'none' : 'box-none'}
        importantForAccessibility={escondidaEnJs ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={escondidaEnJs}
        style={[styles.barOuter, { paddingBottom: aireDebajoDeLaBarra(insets.bottom) }, estiloDeLaBarra]}
      >
        <LinearGradient testID="velo-de-la-barra" pointerEvents="none" colors={velo.map(([, fuerza]) => `${c.bg}${fuerza}`) as [string, string, ...string[]]} locations={velo.map(([donde]) => donde) as [number, number, ...number[]]} style={[StyleSheet.absoluteFill, { top: -sube }]} />
        <View
          testID="pildora-de-la-barra"
          style={[styles.bar, { maxWidth: maxBarWidth, backgroundColor: c.bg, borderColor: mode === 'dark' ? FILO_DE_NOCHE : c.divider }, mode === 'light' && styles.sombra]}
        >
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.relleno, { backgroundColor: mode === 'dark' ? c.bg : c.cardBg }]} />
          {state.routes.map((route, i) => {
            const focused = state.index === i;
            const color = focused ? c.goldInk : c.tabInactive;
            return (
              <Pressable key={route.key} onPress={() => navigation.navigate(route.name)} style={styles.item} hitSlop={8}
                ref={boton => registrarBotonDePestana(route.name, boton)} onLayout={avisarQueLaBarraSeMovio}
                accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={LABELS[route.name]}>
                <Icon name={ICONS[route.name]} size={iconSize} color={color} />
                <Text style={[t.tab, { color, fontFamily: focused ? fuentes.seminegrita : fuentes.media }]} numberOfLines={1} adjustsFontSizeToFit>
                  {LABELS[route.name]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
}

/**
 * Lo que suaviza el contenido detrás de la barra: dónde (0 = arriba de la barra, 1 = borde del teléfono) y cuánto del color del fondo (hexadecimal, FF
 * lo taparía). Sin nada, el texto de atrás competía con la barra («no tanto transparente», dueño, 2026-12-29); con la franja de antes no se veía.
 */
export const VELO: readonly (readonly [number, string])[] = [[0, '00'], [0.4, 'AD'], [1, 'D9']];
/**
 * De noche casi lo tapa, porque el texto blanco sobre negro se lee aunque quede poco de él («tener cuidado con esta parte», dueño, 2026-12-29), y empieza
 * `SUBE_DE_NOCHE` más arriba que la barra: arrancando justo en ella, la tarjeta de atrás se cortaba en una raya al borde de la píldora.
 */
export const VELO_DE_NOCHE: readonly (readonly [number, string])[] = [[0, '00'], [0.08, '26'], [0.16, '8C'], [0.24, 'E0'], [0.5, 'F7'], [1, 'FA']];

/** Cuánto sube el velo de noche por encima de la barra. Se suma al espacio reservado, para que no apague lo último de cada pantalla. */
export const SUBE_DE_NOCHE = 28;

/**
 * El borde de la píldora de noche. Es negra como la pantalla y sin él se perdía («que se note más esta parte», dueño, 2026-12-29). Más claro que
 * `border` a propósito, y translúcido para que sirva igual sobre el azul de Plan.
 */
export const FILO_DE_NOCHE = 'rgba(255,255,255,0.27)';

const sinSuscripcion = () => () => undefined;

/** Un margen para que al esconderse no quede a la vista ni la sombra. */
const SOBRESALE = 12;

/** Lo que la píldora se separa de la barra de gestos o de los botones del teléfono, medido en la de Uber (2026-12-28). */
const AIRE_DEBAJO = 8;

/** Lo que va debajo de la píldora. En iPhone el borde seguro ya la deja a esa altura de su rayita. */
export function aireDebajoDeLaBarra(bordeSeguro: number, sistema: string = Platform.OS): number {
  if (sistema === 'ios' && bordeSeguro > 0) return bordeSeguro;
  return Math.max(bordeSeguro, 10) + AIRE_DEBAJO;
}

/** Cuánto se monta la barra sobre el espacio reservado. Menos que los 36 de relleno final de toda pantalla: al llegar al final no tapa nada. */
export const SOLAPE = 28;


const styles = StyleSheet.create({
  barOuter: { paddingHorizontal: 12, paddingTop: 4 },
  /* Sobre la pantalla. Android dibuja encima lo que tiene elevación si esto no sube de capa; sin color de sombra, porque dejaba una raya gris. */
  encima: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 1, elevation: 1, shadowColor: 'transparent' },
  bar: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', width: '100%', borderRadius: 33, borderWidth: 1, padding: 5 },
  relleno: { borderRadius: 33 },
  sombra: { shadowColor: '#3B2A10', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  /* 48px minimos de zona pulsable por pestana (regla §4 de .arnes/AGENTS.md); antes el alto lo definia el
     contenido (icono 20 + gap + etiqueta) y se quedaba en ~38. */
  /* Issue #152: 3px a cada lado para que dos etiquetas vecinas nunca se toquen. Con la letra del sistema grande, «ENTRENAR»
     (más larga que el «TRAINING» de antes) y «COMUNIDAD» llenaban su caja entera y quedaban pegadas; con este aire,
     `adjustsFontSizeToFit` las achica un poco antes. */
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 54, gap: 3, paddingHorizontal: 3 },
});
