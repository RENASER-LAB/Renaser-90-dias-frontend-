import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent, type StyleProp, type TextStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { Aureo } from '../../fenix/components/Aureo';
import { useGestoMomentaneo } from '../../fenix/hooks/useGestoMomentaneo';
import { gestoDelCamino } from '../../fenix/utils/gestosDeAureo';
import { fuentes } from '../../../theme/fuentes';
import { CURVA_SALIDA } from '../../../theme/movimiento';
import { useResponsive } from '../../../theme/responsive';
import { useTheme } from '../../../theme/ThemeContext';
import { ErrorDeCarga } from '../../sinRed/components/ErrorDeCarga';
import { PIEZAS_DE_NAVIDAD, PIEZAS_DE_PLAN } from '../arte/dibujosDePlan';
import { fondoDelCamino, PROPORCION_DEL_PAISAJE } from '../arte/fondoDelCamino';
import { coloresPropiosDePlan, esNavidadEnPlan } from '../arte/paletaDePlan';
import { useCascada, useEfectosDeUnaPieza } from '../hooks/useEfectosDeUnaPieza';
import type { EjeObjetivo, RocaMaestraApi } from '../types/objetivos.types';
import { estaPorConfirmar } from '../utils/objetivosPorConfirmar';
import {
  DURACION_DE_CADA_NIVEL_EN_LA_CASCADA_MS,
  respiraElSiguiente,
  retrasoDeLaCascada,
  type EfectosDeLaRuta,
} from '../utils/efectosDeLaRuta';
import { primeraClausula } from '../utils/cifraDelObjetivo';
import {
  anchoDeLaEtiqueta,
  posicionarLosNiveles,
  tramosDelCamino,
  type ItemDeLoQueViene,
  type NivelDeLaRuta,
  type NivelPosicionado,
} from '../utils/rutaDelPlan';
import { cuentaCorta, detalleEnPantalla, dibujoDelNivel, filaDeLoQueViene, rotuloDelNivel, seTocaElNivel, nivelQueAcompanaElFenix } from '../utils/vistaDeLaRuta';
import { FilaDePlan } from './plan/FilaDePlan';

/**
 * Plan como ruta de niveles (spec 058), con la piel del mockup `renaser-inicio.html` (2026-12-22). Aquí solo se dibuja; qué niveles hay y
 * qué abre cada uno lo decide `utils/rutaDelPlan` y lo conectan `PlanScreen` / `PlanDelEje`.
 *
 * Los efectos (FR-014) animan solo `transform` y `opacity` (`useEfectosDeUnaPieza`). Con «Reducir movimiento» del sistema nada se anima.
 */

const TAMANO_MAXIMO_DEL_FENIX = 98;
const TAMANO_MINIMO_DEL_FENIX = 44;

export type DisparoDeEfectos = { n: number; efectos: EfectosDeLaRuta };

/* ------------------------------------------------------------------------------------------------
 * La línea de la meta
 * ---------------------------------------------------------------------------------------------- */

export function LineaDeLaMeta({
  roca,
  cargando,
  error,
  alTocar,
}: {
  roca: RocaMaestraApi | null;
  cargando: boolean;
  error: string | null;
  /** Ya no se usa (la línea se esconde sin meta); queda por quien aún lo pasa. */
  plazo?: string;
  /** Abre el editor de siempre (o la revisión, si está por confirmar). `undefined` = no hay nada que anotar. */
  alTocar?: () => void;
}) {
  const { c } = useTheme();
  const porConfirmar = estaPorConfirmar(roca);
  const porcentaje = roca?.porcentaje ?? null;
  /* Sin meta escrita (y sin carga ni error) no hay línea: el nivel «Escribe tus metas» ya lo pide (2026-11-28). */
  if (!roca && !cargando && !error) return null;
  const contenido = (
    <View style={estilos.meta}>
      <View style={estilos.filaMeta}>
        <Icon name="flag" size={TAMANO_ICONO.normal} color={c.textStrong} />
        {cargando && !roca ? (
          <Text style={[estilos.textoMeta, { color: c.textSoft }]}>Cargando tu objetivo…</Text>
        ) : error && !roca ? (
          <ErrorDeCarga mensaje={error} style={estilos.textoMeta} />
        ) : roca ? (
          <Text style={[estilos.textoMeta, { color: c.textStrong }]} numberOfLines={2}>
            {primeraClausula(roca.objetivo)}
          </Text>
        ) : null}
        {porcentaje != null ? <Text style={[estilos.porcentaje, { color: c.goldInk }]}>{porcentaje}%</Text> : null}
        {alTocar ? <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.chevron} /> : null}
      </View>
      {porConfirmar ? <Text style={[estilos.porConfirmar, { color: c.goldInk }]}>Por confirmar</Text> : null}
      {porcentaje != null ? (
        <View
          style={[estilos.barraMeta, { backgroundColor: c.divider }]}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Avance de tu objetivo: ${porcentaje} por ciento`}
        >
          <View style={{ width: `${Math.max(0, Math.min(100, porcentaje))}%`, height: '100%', borderRadius: 3, backgroundColor: c.gold }} />
        </View>
      ) : null}
    </View>
  );
  return alTocar ? (
    <Presionable onPress={alTocar} accessibilityRole="button" accessibilityLabel={porConfirmar ? 'Tu meta, por confirmar. Revisa y confirma' : 'Tu meta. Abre el editor del objetivo'}>
      {contenido}
    </Presionable>
  ) : (
    contenido
  );
}

/* ------------------------------------------------------------------------------------------------
 * La cabecera de la semana: «Semana N · rango», el objetivo, «2/5» y el botón de lista o camino
 * ---------------------------------------------------------------------------------------------- */

export function CabeceraDeLaSemana({
  numeroSemana,
  rango,
  titulo,
  avance,
  alTocar,
  disparo,
  mensajeSinTitulo,
  vista,
  alCambiarDeVista,
}: {
  numeroSemana: number;
  rango: string | null;
  /** El objetivo de la semana; `null` = todavía no se arma. */
  titulo: string | null;
  avance: { cumplidas: number; total: number };
  alTocar?: () => void;
  disparo: DisparoDeEfectos;
  mensajeSinTitulo: string;
  vista: 'lista' | 'camino';
  /** Sin él no hay botón (no hay niveles que mostrar). */
  alCambiarDeVista?: () => void;
}) {
  const { c, mode } = useTheme();
  const reducido = useReducedMotion();
  const armada = titulo !== null;
  const cuenta = armada ? cuentaCorta(avance) : null;
  const pop = useSharedValue(1);

  // La cifra sube una vez por cada cambio real (`disparo.n`), no cada vez que se redibuja.
  useEffect(() => {
    if (disparo.n === 0 || !disparo.efectos.cuentaSubio || reducido) return;
    pop.set(withSequence(withTiming(1.28, { duration: 90, easing: CURVA_SALIDA }), withSpring(1, { damping: 12, stiffness: 240 })));
  }, [disparo, reducido, pop]);
  const estiloCifra = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  const colorCuenta = coloresPropiosDePlan(mode, esNavidadEnPlan()).cuenta;

  const textos = (
    <View style={estilos.textosDeSemana}>
      <Text style={[estilos.rotuloSemana, { color: c.textSoft }]}>{rango ? `Semana ${numeroSemana} · ${rango}` : `Semana ${numeroSemana}`}</Text>
      <Text style={[estilos.tituloSemana, { color: c.textStrong }]} numberOfLines={3}>
        {armada ? titulo : mensajeSinTitulo}
      </Text>
    </View>
  );

  return (
    <View style={estilos.cabeceraSemana}>
      {alTocar ? (
        <Presionable
          onPress={alTocar}
          accessibilityRole="button"
          accessibilityLabel={`${armada ? titulo : mensajeSinTitulo}. Semana ${numeroSemana}. Abre el plan de la semana`}
          contenedorStyle={estilos.flexible}
        >
          {textos}
        </Presionable>
      ) : (
        <View style={estilos.flexible}>{textos}</View>
      )}
      {cuenta ? (
        <Animated.View style={estiloCifra} accessible accessibilityLabel={`${avance.cumplidas} de ${avance.total} acciones cumplidas, de hoy a fin de semana`}>
          <Text style={[estilos.cuenta, { color: colorCuenta }]}>{cuenta}</Text>
        </Animated.View>
      ) : null}
      {alCambiarDeVista ? (
        <Presionable
          onPress={alCambiarDeVista}
          accessibilityRole="button"
          accessibilityLabel={vista === 'lista' ? 'Ver tu semana como camino' : 'Ver tu semana como lista'}
          hitSlop={6}
          style={[estilos.botonVista, { borderColor: c.border, backgroundColor: c.cardBg }]}
        >
          {vista === 'lista' ? (
            <Image source={PIEZAS_DE_PLAN.mapa} style={estilos.dibujoDeVista} resizeMode="contain" accessible={false} />
          ) : (
            <Image source={PIEZAS_DE_PLAN.lista} style={estilos.dibujoDeVista} resizeMode="contain" accessible={false} />
          )}
        </Presionable>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------------
 * El camino
 * ---------------------------------------------------------------------------------------------- */

/**
 * El texto sobre el paisaje, sin recuadro: un halo del color del fondo, como los tres `text-shadow` del mockup. Android pinta una sola sombra
 * por texto, así que el halo se refuerza con tres copias detrás, que el lector de pantalla no lee.
 */
function TextoConHalo({ halo, style, numberOfLines, children }: { halo: string; style: StyleProp<TextStyle>; numberOfLines: number; children: string }) {
  const sombra = { textShadowColor: halo, textShadowOffset: { width: 0, height: 0 } };
  return (
    <View style={estilos.textoConHalo}>
      {[16, 11, 7].map((radio, i) => (
        <Text
          key={i}
          accessible={false}
          importantForAccessibility="no"
          accessibilityElementsHidden
          numberOfLines={numberOfLines}
          style={[style, estilos.copiaDelHalo, sombra, { textShadowRadius: radio }]}
        >
          {children}
        </Text>
      ))}
      <Text numberOfLines={numberOfLines} style={[style, sombra, { textShadowRadius: 4 }]}>
        {children}
      </Text>
    </View>
  );
}

function coloresDeLaPiedra(nivel: NivelDeLaRuta, oscuro: boolean, c: ReturnType<typeof useTheme>['c']) {
  const canto = oscuro ? '#0A1822' : '#B9D3DD';
  const clara = { frente: c.cardBgAlt, canto, borde: oscuro ? c.borderStrong : '#FFFFFF', halo: false };
  switch (nivel.tipo) {
    case 'cumplido':
      return { frente: '#079775', canto: '#05634D', borde: '#FFFFFF', halo: false };
    case 'siguiente':
    case 'metas':
    case 'arma':
      return { frente: c.gold, canto: '#B46E00', borde: '#FFE7AE', halo: true };
    case 'candado':
      return { frente: c.placeholderB, canto, borde: oscuro ? c.borderStrong : '#FFFFFF', halo: false };
    default:
      return clara;
  }
}

function PiezaDelCamino({
  item,
  eje,
  hoyIso,
  ancho,
  respira,
  retraso,
  pop,
  cofreSeAbrio,
  reducido,
  alTocar,
}: {
  item: NivelPosicionado;
  eje: EjeObjetivo;
  hoyIso: string | null;
  ancho: number;
  respira: boolean;
  retraso: number | null;
  pop: number;
  cofreSeAbrio: number;
  reducido: boolean;
  alTocar: (nivel: NivelDeLaRuta) => void;
}) {
  const { c, mode } = useTheme();
  const navidad = esNavidadEnPlan();
  const oscuro = mode === 'dark';
  const { nivel, y, alto, ancho: lado, xPorCiento, etiquetaALaIzquierda } = item;
  const cumplido = nivel.tipo === 'cumplido';
  const { estiloNodo, estiloEntrada, estiloSello, estiloBrillo } = useEfectosDeUnaPieza({ cumplido, respira, retraso, pop, cofreSeAbrio, reducido });
  const col = coloresDeLaPiedra(nivel, oscuro, c);
  const centro = (xPorCiento / 100) * ancho;
  const anchoEtiqueta = anchoDeLaEtiqueta(item, ancho);
  const sinPiedra = nivel.tipo === 'cofre';
  /* El regalo de la semana ya revisada lleva el mismo check verde que una acción cumplida, como en el mockup. */
  const conCheck = cumplido || (sinPiedra && nivel.abierto === true);
  const detalle = detalleEnPantalla(nivel, hoyIso);
  /* El último nivel cae sobre la nieve iluminada: de noche en Navidad va en tinta oscura con halo claro, como en el mockup. */
  const sobreLaNieve = oscuro && navidad && nivel.tipo === 'cofre';
  const halo = oscuro && !sobreLaNieve ? (navidad ? '#0C283E' : c.bg) : '#FFFFFF';
  const tintaTitulo = sobreLaNieve ? '#092434' : c.textStrong;
  const tintaDetalle = sobreLaNieve ? '#183844' : c.textSoft;
  const alineado = etiquetaALaIzquierda ? ('right' as const) : ('left' as const);

  const dibujo = (
    <View style={{ position: 'absolute', left: centro - lado / 2, top: 6, width: lado, height: alto + 6 }}>
      {sinPiedra && nivel.abierto ? <Animated.View pointerEvents="none" style={[estilos.brillo, { backgroundColor: c.gold }, estiloBrillo]} /> : null}
      {col.halo ? <View style={[estilos.halo, { backgroundColor: c.goldWash }]} /> : null}
      <Animated.View style={[{ width: lado, height: alto + 6 }, estiloNodo]}>
        {sinPiedra ? (
          <Image source={dibujoDelNivel(nivel, eje, navidad)} style={{ width: lado, height: alto + 6 }} resizeMode="contain" accessible={false} />
        ) : (
          <>
            <View style={{ position: 'absolute', top: 6, width: lado, height: alto, borderRadius: lado / 2, backgroundColor: col.canto }} />
            <View style={[estilos.frente, { width: lado, height: alto, borderRadius: lado / 2, backgroundColor: col.frente, borderColor: col.borde }]}>
              {nivel.tipo === 'mas' ? (
                <Icon name="plus" size={TAMANO_ICONO.grande} color={oscuro ? c.textStrong : '#27596A'} />
              ) : (
                <Image
                  source={dibujoDelNivel(nivel, eje, navidad)}
                  style={[estilos.dibujoDePiedra, nivel.tipo === 'candado' && estilos.dibujoApagado]}
                  resizeMode="contain"
                  accessible={false}
                />
              )}
            </View>
          </>
        )}
        {conCheck || nivel.tipo === 'candado' ? (
          <Animated.View
            style={[
              estilos.sello,
              { borderColor: '#FFFFFF', backgroundColor: conCheck ? coloresPropiosDePlan(mode, navidad).selloCumplido : c.cardBgAlt },
              cumplido ? estiloSello : null,
            ]}
          >
            <Icon name={conCheck ? 'check' : 'lock'} size={13} color={conCheck ? '#FFFFFF' : c.textStrong} />
          </Animated.View>
        ) : null}
      </Animated.View>
    </View>
  );

  const etiqueta = nivel.titulo ? (
    <View
      style={[
        estilos.etiqueta,
        { top: 0, height: alto + 12, width: anchoEtiqueta },
        etiquetaALaIzquierda ? { left: centro - lado / 2 - 8 - anchoEtiqueta, alignItems: 'flex-end' } : { left: centro + lado / 2 + 8, alignItems: 'flex-start' },
      ]}
    >
      <View style={estilos.cajaDeEtiqueta}>
        <TextoConHalo halo={halo} numberOfLines={2} style={[estilos.tituloNivel, nivel.grande && estilos.tituloGrande, { color: tintaTitulo, textAlign: alineado }]}>
          {nivel.titulo}
        </TextoConHalo>
        {detalle ? (
          <TextoConHalo halo={halo} numberOfLines={2} style={[estilos.detalleNivel, { color: tintaDetalle, textAlign: alineado }]}>
            {detalle}
          </TextoConHalo>
        ) : null}
      </View>
    </View>
  ) : null;

  return (
    <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: y - 6, height: alto + 12 }, estiloEntrada]}>
      {seTocaElNivel(nivel) ? (
        <Presionable
          onPress={() => alTocar(nivel)}
          accessibilityRole="button"
          accessibilityLabel={rotuloDelNivel(nivel)}
          contenedorStyle={StyleSheet.absoluteFill}
          style={StyleSheet.absoluteFill}
        >
          {dibujo}
          {etiqueta}
        </Presionable>
      ) : (
        <View style={StyleSheet.absoluteFill} accessible accessibilityLabel={rotuloDelNivel(nivel)}>
          {dibujo}
          {etiqueta}
        </View>
      )}
    </Animated.View>
  );
}

/**
 * La senda que une las piedras: una curva suave por tramo, DETRÁS de ellas, punteada en blanco; lo recorrido va en dorado. No recibe toques.
 */
function SendaDelCamino({ items, ancho, alto, retraso, reducido }: { items: NivelPosicionado[]; ancho: number; alto: number; retraso: number | null; reducido: boolean }) {
  const { mode } = useTheme();
  const opacidad = useSharedValue(retraso === null || reducido ? 1 : 0);
  useEffect(() => {
    if (retraso === null || reducido) {
      opacidad.set(1);
      return;
    }
    opacidad.set(withDelay(retraso, withTiming(1, { duration: DURACION_DE_CADA_NIVEL_EN_LA_CASCADA_MS, easing: CURVA_SALIDA })));
    // La entrada sale una vez, cuando aparecen los niveles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const estilo = useAnimatedStyle(() => ({ opacity: opacidad.get() }));
  const tramos = tramosDelCamino(items, ancho);
  if (tramos.length === 0) return null;
  const orilla = mode === 'dark' ? '#4C7189' : '#B9DCEB';
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: ancho, height: alto }, estilo]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={ancho} height={alto}>
        {tramos.map(tramo => (
          <Path key={tramo.clave} d={tramo.d} fill="none" stroke={tramo.recorrido ? '#F5AA19' : orilla} strokeWidth={13} strokeLinecap="round" />
        ))}
        {tramos.map(tramo => (
          <Path key={`puntos-${tramo.clave}`} d={tramo.d} fill="none" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" strokeDasharray="1 11" />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** El cielo y el paisaje detrás del camino, de borde a borde. */
function PaisajeDelCamino({ ancho, alto }: { ancho: number; alto: number }) {
  const { mode } = useTheme();
  const { paisaje, cielo } = fondoDelCamino(mode === 'dark', esNavidadEnPlan());
  if (!cielo || !paisaje || ancho === 0) return null;
  const altoDelPaisaje = ancho / PROPORCION_DEL_PAISAJE;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={ancho} height={alto}>
        <Defs>
          <LinearGradient id="cieloDelCamino" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={cielo[0]} />
            <Stop offset="0.35" stopColor={cielo[1]} />
            <Stop offset={String(Math.max(0.36, Math.min(1, (alto - altoDelPaisaje) / alto)))} stopColor={cielo[2]} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={ancho} height={alto} fill="url(#cieloDelCamino)" />
      </Svg>
      <Image source={paisaje} style={{ position: 'absolute', left: 0, bottom: 0, width: ancho, height: altoDelPaisaje }} resizeMode="stretch" />
    </View>
  );
}

/** Los pinos de los costados, solo en Navidad y solo donde no hay texto ni está Áureo (las mismas condiciones del mockup). */
function PinosDelCamino({ items, ancho }: { items: readonly NivelPosicionado[]; ancho: number }) {
  /* En un teléfono angosto taparían el texto. */
  if (!esNavidadEnPlan() || ancho < 360) return null;
  const [primero, , tercero] = items;
  /* Con la etiqueta a la izquierda, el pino solo cabe si el texto es corto. */
  const cabe = items.length >= 4 && tercero.nivel.tipo !== 'siguiente' && tercero.nivel.titulo.length < 14;
  const izquierda = cabe ? tercero : null;
  const derecha = primero?.nivel.tipo === 'cumplido' && primero.nivel.titulo.length < 21;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessible={false} importantForAccessibility="no-hide-descendants">
      {izquierda ? <Image source={PIEZAS_DE_NAVIDAD.pino} style={[estilos.pino, { left: ancho * 0.014, top: izquierda.y - 20, width: 45, height: 70 }]} resizeMode="contain" /> : null}
      {derecha ? <Image source={PIEZAS_DE_NAVIDAD.pino} style={[estilos.pino, { right: ancho * 0.03, top: 10, width: 38, height: 59 }]} resizeMode="contain" /> : null}
    </View>
  );
}

export function RutaDelPlan({
  niveles,
  eje,
  hoyIso,
  disparo,
  alTocar,
}: {
  niveles: readonly NivelDeLaRuta[];
  eje: EjeObjetivo;
  hoyIso: string | null;
  disparo: DisparoDeEfectos;
  alTocar: (nivel: NivelDeLaRuta) => void;
}) {
  const reducido = useReducedMotion();
  const { horizontalPadding } = useResponsive();
  /** En tableta el paisaje no llega a los bordes de la pantalla: con esquinas redondas se lee como una lámina, no como un corte. */
  const esTableta = useWindowDimensions().width >= 768;
  const [ancho, setAncho] = useState(0);
  const [tocado, setTocado] = useState<string | null>(null);
  const { items, alto } = posicionarLosNiveles(niveles);
  const siguiente = nivelQueAcompanaElFenix(niveles);
  const haceCascada = useCascada(niveles.length > 0);
  const anchoTotal = ancho > 0 ? ancho + horizontalPadding * 2 : 0;
  const fenix = useFenix(items, siguiente, disparo, reducido, ancho);

  const tocar = (nivel: NivelDeLaRuta) => {
    setTocado(nivel.clave);
    alTocar(nivel);
  };

  return (
    <View style={{ marginHorizontal: -horizontalPadding, paddingHorizontal: horizontalPadding, paddingBottom: 18, overflow: 'hidden', borderRadius: esTableta ? 24 : 0 }}>
      <PaisajeDelCamino ancho={anchoTotal} alto={alto + 18} />
      <PinosDelCamino items={items} ancho={anchoTotal} />
      <View style={{ height: alto, width: '100%' }} onLayout={(e: LayoutChangeEvent) => setAncho(e.nativeEvent.layout.width)}>
        {ancho > 0 ? <SendaDelCamino items={items} ancho={ancho} alto={alto} retraso={haceCascada ? retrasoDeLaCascada(0, items.length) : null} reducido={reducido} /> : null}
        {ancho > 0
          ? items.map((item, i) => (
              <PiezaDelCamino
                key={item.nivel.clave}
                item={item}
                eje={eje}
                hoyIso={hoyIso}
                ancho={ancho}
                respira={respiraElSiguiente(item.nivel.clave, siguiente, tocado)}
                retraso={haceCascada ? retrasoDeLaCascada(i, items.length) : null}
                pop={disparo.efectos.popDe.includes(item.nivel.clave) ? disparo.n : 0}
                cofreSeAbrio={item.nivel.tipo === 'cofre' && disparo.efectos.cofreSeAbrio ? disparo.n : 0}
                reducido={reducido}
                alTocar={tocar}
              />
            ))
          : null}
        {fenix}
      </View>
    </View>
  );
}

/** Áureo al costado del siguiente por hacer; al cumplirse una acción salta en arco hasta el nuevo siguiente (FR-014). */
function useFenix(items: NivelPosicionado[], siguiente: string | null, disparo: DisparoDeEfectos, reducido: boolean, ancho: number) {
  const progreso = useSharedValue(1);
  const desvio = useSharedValue({ x: 0, y: 0 });
  const destino = items.find(i => i.nivel.clave === siguiente);
  /* Al cumplirse una acción celebra una vuelta, también con «reducir movimiento» (ahí no salta). */
  const [celebrando, mostrar] = useGestoMomentaneo();
  useEffect(() => {
    if (disparo.n > 0 && (disparo.efectos.cuentaSubio || disparo.efectos.saltoDelFenix)) mostrar('celebra');
  }, [disparo, mostrar]);
  /* El fénix va del lado que no tiene etiqueta, del tamaño que quepa. */
  const posicion = (i: NivelPosicionado) => {
    const centro = (i.xPorCiento / 100) * ancho;
    const libre = i.etiquetaALaIzquierda ? ancho - centro - i.ancho / 2 : centro - i.ancho / 2;
    const tamano = Math.round(Math.max(TAMANO_MINIMO_DEL_FENIX, Math.min(TAMANO_MAXIMO_DEL_FENIX, libre)));
    const x = i.etiquetaALaIzquierda ? centro + i.ancho / 2 + 2 : centro - i.ancho / 2 - tamano - 2;
    return { x: Math.max(0, Math.min(ancho - tamano, x)), y: Math.max(2, i.y + i.alto / 2 - tamano / 2), tamano };
  };
  useEffect(() => {
    const salto = disparo.efectos.saltoDelFenix;
    if (disparo.n === 0 || !salto || reducido) return;
    const desde = items.find(i => i.nivel.clave === salto.desde);
    const hasta = items.find(i => i.nivel.clave === salto.hasta);
    if (!desde || !hasta) return;
    const a = posicion(desde);
    const b = posicion(hasta);
    desvio.set({ x: a.x - b.x, y: a.y - b.y });
    progreso.set(0);
    progreso.set(withTiming(1, { duration: 420, easing: CURVA_SALIDA }));
    // Un salto por cada cambio real.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disparo.n]);
  const estilo = useAnimatedStyle(() => {
    const p = progreso.get();
    const d = desvio.get();
    return { transform: [{ translateX: d.x * (1 - p) }, { translateY: d.y * (1 - p) - 4 * 28 * p * (1 - p) }] };
  });
  if (!destino || ancho === 0) return null;
  const { x, y, tamano } = posicion(destino);
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x, top: y, width: tamano, height: tamano }, estilo]}>
      <Aureo gesto={gestoDelCamino(destino.nivel.tipo, celebrando !== null)} size={tamano} />
    </Animated.View>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Lo que viene
 * ---------------------------------------------------------------------------------------------- */

export function LoQueViene({
  items,
  eje,
  metaSeAbre,
  alTocar,
}: {
  items: readonly ItemDeLoQueViene[];
  eje: EjeObjetivo;
  /** La semana que viene y los meses siempre abren su hoja; el día final, solo si hay meta que abrir. */
  metaSeAbre: boolean;
  alTocar: (item: ItemDeLoQueViene) => void;
}) {
  const { c } = useTheme();
  if (items.length === 0) return null;
  let meses = 0;
  return (
    <View>
      <Text style={[estilos.tituloSeccion, { color: c.textStrong }]} accessibilityRole="header">
        Lo que viene
      </Text>
      {items.map((item, i) => {
        const fila = filaDeLoQueViene(item, eje, item.tipo === 'mes' ? meses++ : meses);
        return (
          <View key={item.clave}>
            {i > 0 ? (
              <View style={estilos.puntos} pointerEvents="none" accessible={false}>
                {[0, 1, 2].map(n => (
                  <View key={n} style={[estilos.punto, { backgroundColor: c.borderStrong }]} />
                ))}
              </View>
            ) : null}
            <FilaDePlan
              dibujo={PIEZAS_DE_PLAN[fila.dibujo]}
              titulo={fila.titulo}
              detalle={fila.detalle}
              colorTitulo={fila.esMeta ? c.goldInk : undefined}
              alto={68}
              alTocar={item.tipo !== 'meta' || metaSeAbre ? () => alTocar(item) : undefined}
              etiqueta={`${item.titulo}, ${item.detalle}`}
            />
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  flexible: { flex: 1, minWidth: 0 },
  meta: { gap: 8, paddingVertical: 8, minHeight: 48 },
  filaMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  textoMeta: { flex: 1, fontFamily: fuentes.redondaFuerte, fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  porcentaje: { fontFamily: fuentes.redondaFuerte, fontSize: 16, fontVariant: ['tabular-nums'] },
  porConfirmar: { fontFamily: fuentes.redondaFuerte, fontSize: 13 },
  barraMeta: { height: 6, borderRadius: 3, overflow: 'hidden' },
  cabeceraSemana: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  textosDeSemana: { gap: 2 },
  rotuloSemana: { fontFamily: fuentes.redonda, fontSize: 14, lineHeight: 18 },
  tituloSemana: { fontFamily: fuentes.redondaFuerte, fontSize: 22, lineHeight: 27, letterSpacing: -0.5 },
  cuenta: { fontFamily: fuentes.redondaFuerte, fontSize: 15, fontVariant: ['tabular-nums'] },
  botonVista: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dibujoDeVista: { width: 28, height: 28 },
  frente: { alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  dibujoDePiedra: { width: 43, height: 42 },
  dibujoApagado: { opacity: 0.4 },
  sello: { position: 'absolute', right: -2, bottom: 0, width: 23, height: 23, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', left: -7, right: -7, top: -7, bottom: -3, borderRadius: 48 },
  brillo: { position: 'absolute', left: -14, right: -14, top: -14, bottom: -9, borderRadius: 48 },
  etiqueta: { position: 'absolute', justifyContent: 'center' },
  pino: { position: 'absolute' },
  cajaDeEtiqueta: { width: '100%', paddingHorizontal: 4, paddingVertical: 3 },
  /* A todo el ancho: medido a la justa, Android bajaba la última palabra a un segundo renglón que no se veía («Aparecen» sin «aquí»). */
  textoConHalo: { alignSelf: 'stretch' },
  copiaDelHalo: { position: 'absolute', left: 0, right: 0, top: 0 },
  tituloNivel: { fontFamily: fuentes.redondaFuerte, fontSize: 16, lineHeight: 19, letterSpacing: -0.3 },
  tituloGrande: { fontSize: 18, lineHeight: 21 },
  detalleNivel: { fontFamily: fuentes.redonda, fontSize: 13.5, lineHeight: 17, fontVariant: ['tabular-nums'] },
  tituloSeccion: { fontFamily: fuentes.redondaFuerte, fontSize: 21, lineHeight: 26, letterSpacing: -0.5, paddingTop: 8, paddingBottom: 4 },
  puntos: { position: 'absolute', left: 22, top: -10, gap: 4, zIndex: 1 },
  punto: { width: 3, height: 3, borderRadius: 2 },
});
