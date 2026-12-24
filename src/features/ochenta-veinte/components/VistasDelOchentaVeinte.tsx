import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import type { Palette } from '../../../theme/tokens';
import { estadoDeLaAccion, horaCortaDeLaAccion, textoDelEstado } from '../../objetivos/utils/accionesDeHoy';
import { Icon, TAMANO_ICONO, type IconName } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { dibujoDeLaAccion } from '../../objetivos/arte/dibujoDeLaAccion';
import { PIEZAS_DE_PLAN } from '../../objetivos/arte/dibujosDePlan';
import { iconoDelEje } from '../../objetivos/utils/iconoDelEje';
import type { EjeObjetivo, RocaDiariaApi, RocaMaestraApi } from '../../objetivos/types/objetivos.types';
import { ETIQUETA_CORTA_EJE } from '../../objetivos/types/objetivos.types';
import { formatearNumero } from '../../objetivos/utils/cifraDelObjetivo';
import { colorDePareto, NOMBRE_DEL_COLOR } from '../../objetivos/utils/planPrincipal';
import type { AccionDelOchentaVeinte, VistaDelPeriodo } from '../types/ochentaVeinte.types';
import {
  ETIQUETA_DE_LO_QUE_MAS_ACERCA,
  EJES_DE_LA_SEMANA,
  mapaDeCalor,
  porOrdenDeImpacto,
  proyeccionDelMes,
  recomendacionDeHoy,
  recomendacionDeLaSemana,
  recomendacionDelMes,
  type EstadoDeCelda,
} from '../utils/recomendacionesDelFenix';
import { lineaDeAvance, lineaDeLasPorVenir } from '../utils/textosDelOchentaVeinte';
import { TarjetaDeAureo } from './TarjetaDeAureo';

/**
 * Las tres vistas de «Tu 80/20» con Áureo (spec 058 FR-016 y FR-024), con el diseño del mockup `renaser-inicio.html` (2026-12-22): Hoy (una
 * dona, el eje y una recomendación), Semana (mapa de calor) y Mes (¿vas a llegar?). El color nunca es la única señal: cada color va con su
 * nombre y cada celda con su ícono.
 * Solo dibujan y dicen: las reglas de qué recomendar están en `utils/recomendacionesDelFenix.ts`.
 */

/* ------------------------------------------------------------------------------------------------
 * HOY
 * ---------------------------------------------------------------------------------------------- */

const LADO_DE_LA_DONA = 132;
const GROSOR = 14;

/**
 * La parte de cada acción en el impacto del día, en porcentajes enteros que suman 100 (los que sobran del redondeo van a las que más
 * perdieron). Sin puntajes, todas pesan igual.
 */
export function partesDelImpacto(acciones: readonly RocaDiariaApi[]): Map<string, number> {
  const total = acciones.reduce((s, a) => s + Math.max(0, a.puntajeImpacto), 0);
  const exactas = acciones.map(a => ({ id: a.id, parte: total > 0 ? (100 * Math.max(0, a.puntajeImpacto)) / total : 100 / acciones.length }));
  const enteras = new Map(exactas.map(e => [e.id, Math.floor(e.parte)]));
  let sobra = acciones.length > 0 ? 100 - [...enteras.values()].reduce((s, n) => s + n, 0) : 0;
  for (const e of [...exactas].sort((a, b) => (b.parte % 1) - (a.parte % 1))) {
    if (sobra <= 0) break;
    enteras.set(e.id, (enteras.get(e.id) as number) + 1);
    sobra -= 1;
  }
  return enteras;
}

function Dona({ acciones, cumplidas }: { acciones: readonly RocaDiariaApi[]; cumplidas: number }) {
  const { c } = useTheme();
  const radio = (LADO_DE_LA_DONA - GROSOR) / 2;
  const largo = 2 * Math.PI * radio;
  const total = acciones.reduce((s, a) => s + Math.max(0, a.puntajeImpacto), 0);
  let recorrido = 0;
  const arcos = porOrdenDeImpacto(acciones).map(a => {
    const parte = total > 0 ? (Math.max(0, a.puntajeImpacto) / total) * largo : largo / acciones.length;
    const arco = { id: a.id, color: colorDePareto(a.color, c), parte, desde: recorrido, hecha: a.completada };
    recorrido += parte;
    return arco;
  });
  return (
    <View style={estilos.dona} accessible accessibilityLabel={`${cumplidas} de ${acciones.length} acciones cumplidas hoy`}>
      <Svg width={LADO_DE_LA_DONA} height={LADO_DE_LA_DONA} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={LADO_DE_LA_DONA / 2} cy={LADO_DE_LA_DONA / 2} r={radio} stroke={c.divider} strokeWidth={GROSOR} fill="none" />
        {arcos.map(a => (
          <Circle
            key={a.id}
            cx={LADO_DE_LA_DONA / 2}
            cy={LADO_DE_LA_DONA / 2}
            r={radio}
            stroke={a.color}
            strokeWidth={GROSOR}
            fill="none"
            opacity={a.hecha ? 1 : 0.45}
            strokeDasharray={`${Math.max(0, a.parte - (acciones.length > 1 ? 2 : 0))} ${largo}`}
            strokeDashoffset={-a.desde}
          />
        ))}
      </Svg>
      <View style={estilos.centroDeLaDona} pointerEvents="none">
        <Text style={[estilos.cuentaDeLaDona, { color: c.textStrong }]}>{`${cumplidas}/${acciones.length}`}</Text>
        <Text style={[estilos.chico, { color: c.textSoft }]}>cumplidas</Text>
      </View>
    </View>
  );
}

/** El eje que se está mirando en «Hoy»: una fila que abre las tres opciones ahí mismo, sin diálogo. */
function SelectorDeEje({ eje, alElegir }: { eje: EjeObjetivo; alElegir: (eje: EjeObjetivo) => void }) {
  const { c } = useTheme();
  const [abierto, setAbierto] = useState(false);
  return (
    <View>
      <Presionable
        onPress={() => setAbierto(a => !a)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        accessibilityLabel={`Eje de hoy: ${ETIQUETA_CORTA_EJE[eje]}`}
        style={estilos.selector}
      >
        <Icon name={iconoDelEje(eje)} size={TAMANO_ICONO.chico} color={c.goldInk} />
        <Text style={[estilos.ejeElegido, { color: c.goldInk }]}>{ETIQUETA_CORTA_EJE[eje]}</Text>
        <View style={abierto ? estilos.flechaArriba : estilos.flechaAbajo}>
          <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.goldInk} />
        </View>
      </Presionable>
      {abierto ? (
        <View style={[estilos.opciones, { borderColor: c.border, backgroundColor: c.cardBg }]} accessibilityRole="radiogroup">
          {EJES_DE_LA_SEMANA.map(otro => (
            <Presionable
              key={otro}
              onPress={() => {
                setAbierto(false);
                alElegir(otro);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: otro === eje }}
              accessibilityLabel={ETIQUETA_CORTA_EJE[otro]}
              style={[estilos.opcion, otro === eje && { backgroundColor: c.goldWash }]}
            >
              <Icon name={iconoDelEje(otro)} size={TAMANO_ICONO.chico} color={c.goldInk} />
              <Text style={[estilos.ejeElegido, { color: c.textStrong }]}>{ETIQUETA_CORTA_EJE[otro]}</Text>
            </Presionable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function VistaDeHoy({
  eje,
  deHoy,
  hoyIso,
  seFueron,
  alAgendar,
  alCambiarDeEje,
  alAbrirAccion,
}: {
  /** Abre una acción pendiente como en la lista de la semana. Sin esto las filas no se tocan. */
  alAbrirAccion?: (accion: RocaDiariaApi) => void;
  eje: EjeObjetivo;
  deHoy: readonly RocaDiariaApi[];
  hoyIso: string | null;
  seFueron: readonly AccionDelOchentaVeinte[];
  alAgendar?: () => void;
  /** Sin esto no hay selector: se mira solo el eje con el que se abrió la hoja. */
  alCambiarDeEje?: (eje: EjeObjetivo) => void;
}) {
  const { c } = useTheme();
  const cumplidas = deHoy.filter(a => a.completada).length;
  const partes = partesDelImpacto(deHoy);
  const delImpacto = deHoy.filter(a => a.completada).reduce((s, a) => s + (partes.get(a.id) ?? 0), 0);
  const recomendacion = recomendacionDeHoy({ deHoy, seFueron, eje, hoyIso });
  const selector = alCambiarDeEje ? <SelectorDeEje eje={eje} alElegir={alCambiarDeEje} /> : null;
  return (
    <View style={estilos.columna}>
      {deHoy.length > 0 ? (
        <View style={estilos.filaDeLaDona}>
          <Dona acciones={deHoy} cumplidas={cumplidas} />
          <View style={estilos.alLado}>
            {selector}
            <Text style={[estilos.cifraGrande, { color: c.textStrong }]}>{`${delImpacto}\u00A0%`}</Text>
            <Text style={[estilos.chico, { color: c.textSoft }]}>del impacto de hoy</Text>
          </View>
        </View>
      ) : (
        <>
          {selector}
          <Text style={[estilos.parrafo, { color: c.textSoft }]}>Hoy no tienes acciones en este eje.</Text>
        </>
      )}

      {deHoy.length > 0 ? (
        <View>
          <Text style={[estilos.titulo, { color: c.textStrong }]}>Por orden de impacto</Text>
          {porOrdenDeImpacto(deHoy).map(accion => {
            const estado = estadoDeLaAccion(accion, 24 * 60);
            const hora = horaCortaDeLaAccion(accion);
            const loQueDice = estado === 'sePaso' ? 'Pendiente' : textoDelEstado(estado, null);
            const parte = partes.get(accion.id) ?? 0;
            const rotulo = `${accion.titulo}, ${hora ? `${hora}, ` : ''}${loQueDice}, ${NOMBRE_DEL_COLOR[accion.color]}, ${parte} por ciento del impacto`;
            const fila = (
              <View style={[estilos.accion, { borderBottomColor: c.divider }]}>
                <Image source={PIEZAS_DE_PLAN[dibujoDeLaAccion(accion.titulo, accion.eje)]} style={estilos.dibujo} resizeMode="contain" accessible={false} />
                <View style={estilos.textos}>
                  <Text style={[estilos.tituloDeLaAccion, { color: c.textStrong }]}>{accion.titulo}</Text>
                  <Text style={[estilos.chico, { color: estado === 'cumplida' ? c.success : c.textSoft }]}>
                    {hora ? `${hora} · ` : ''}
                    {loQueDice}
                  </Text>
                </View>
                <View style={estilos.peso}>
                  <View style={estilos.filaDelPeso}>
                    <View style={[estilos.punto, { backgroundColor: colorDePareto(accion.color, c) }]} />
                    <Text style={[estilos.porcentaje, { color: c.textStrong }]}>{`${parte}\u00A0%`}</Text>
                  </View>
                  <Text style={[estilos.chico, { color: c.textSoft }]}>{NOMBRE_DEL_COLOR[accion.color]}</Text>
                </View>
                {estado === 'cumplida' ? (
                  <Icon name="checkCircle" size={TAMANO_ICONO.normal} color={c.success} />
                ) : estado === 'esperaALaVerde' ? (
                  <Icon name="lock" size={TAMANO_ICONO.normal} color={c.chevron} />
                ) : null}
              </View>
            );
            return alAbrirAccion && estado !== 'cumplida' ? (
              <Presionable key={accion.id} onPress={() => alAbrirAccion(accion)} accessibilityRole="button" accessibilityLabel={rotulo}>
                {fila}
              </Presionable>
            ) : (
              <View key={accion.id} accessible accessibilityLabel={rotulo}>
                {fila}
              </View>
            );
          })}
        </View>
      ) : null}

      <TarjetaDeAureo
        rotulo={recomendacion.tipo === 'siguiente' ? ETIQUETA_DE_LO_QUE_MAS_ACERCA : undefined}
        texto={recomendacion.texto}
        boton={
          recomendacion.tipo === 'reagendar'
            ? 'Reagéndala'
            : recomendacion.tipo === 'sin-acciones'
              ? 'Agendar mis acciones'
              : recomendacion.tipo === 'siguiente' && alAbrirAccion
                ? 'Ver acción'
                : undefined
        }
        alTocarElBoton={recomendacion.tipo === 'siguiente' && alAbrirAccion ? () => alAbrirAccion(recomendacion.accion) : alAgendar}
      />
    </View>
  );
}

/** «67 % · 4 de 6 acciones», la barra y lo agendado para después: lo cumplido del periodo, en Semana y en Mes. */
function CumplidoDelPeriodo({ vista }: { vista: VistaDelPeriodo }) {
  const { c } = useTheme();
  const { cumplidas, planificadas } = vista.cifras;
  const porcentaje = vista.cifras.porcentajeCumplidas ?? (planificadas > 0 ? Math.round((cumplidas / planificadas) * 100) : 0);
  const hastaHoy = !vista.cerrado;
  /* Issue #115: «hasta hoy» y lo que viene (la semana suma el total) se siguen diciendo. */
  const avance = lineaDeAvance(vista.cifras, hastaHoy) ?? `${cumplidas} de ${planificadas} acciones · ${porcentaje}\u00A0%`;
  const porVenir = lineaDeLasPorVenir(vista.cifras, vista.tipo);
  return (
    <View style={estilos.cumplido}>
      <View style={estilos.medidor} accessible accessibilityLabel={avance}>
        <Text style={[estilos.cifraGrande, { color: c.textStrong }]}>{`${porcentaje}\u00A0%`}</Text>
        <View style={estilos.textos}>
          <Text style={[estilos.cuentaDelPeriodo, { color: c.goldInk }]}>{`${cumplidas} de ${planificadas} ${planificadas === 1 ? 'acción' : 'acciones'}`}</Text>
          <Text style={[estilos.chico, { color: c.textSoft }]}>{`${planificadas === 1 ? 'Cumplida' : 'Cumplidas'}${hastaHoy ? ' hasta hoy' : ''}`}</Text>
        </View>
      </View>
      <View style={[estilos.barra, { backgroundColor: c.divider }]} accessible={false}>
        <View style={[estilos.relleno, { backgroundColor: c.gold, width: `${Math.max(0, Math.min(100, porcentaje))}%` }]} />
      </View>
      {porVenir ? <Text style={[estilos.parrafo, { color: c.textSoft }]}>{porVenir}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------------
 * SEMANA
 * ---------------------------------------------------------------------------------------------- */

const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const NOMBRE_DEL_ESTADO: Record<EstadoDeCelda, string> = {
  TODO: 'Todo cumplido',
  VERDE: 'Solo la verde',
  A_MEDIAS: 'A medias',
  NADA: 'Nada',
  POR_VENIR: 'Por venir',
  SIN_DATO: 'Sin dato',
};

/** Cada estado con su fondo y su ícono: el color nunca es la única señal (spec 058 FR-024). Sin rojo de alarma (spec 031). */
function aspectoDeLaCelda(estado: EstadoDeCelda, c: Palette): { fondo: string; tinta: string; icono: IconName | null } {
  switch (estado) {
    case 'TODO':
      return { fondo: c.success, tinta: c.cardBg, icono: 'check' };
    case 'VERDE':
      return { fondo: c.successWash, tinta: c.success, icono: 'activity' };
    case 'A_MEDIAS':
      return { fondo: c.goldWash, tinta: c.goldInk, icono: 'minus' };
    case 'NADA':
      return { fondo: c.divider, tinta: c.textSoft, icono: 'clock' };
    case 'POR_VENIR':
      return { fondo: c.divider, tinta: c.textSoft, icono: 'calendar' };
    default:
      return { fondo: c.cardBg, tinta: c.textSoft, icono: null };
  }
}

export function VistaDeLaSemana({
  vista,
  agendadas,
  hoyIso,
  alAgendar,
}: {
  vista: VistaDelPeriodo;
  agendadas: readonly RocaDiariaApi[];
  hoyIso: string | null;
  alAgendar?: () => void;
}) {
  const { c } = useTheme();
  const mapa = mapaDeCalor(vista, agendadas, hoyIso);
  const recomendacion = recomendacionDeLaSemana(vista);
  return (
    <View style={estilos.columna}>
      <CumplidoDelPeriodo vista={vista} />
      <Text style={[estilos.titulo, { color: c.textStrong }]}>Tu semana por eje</Text>
      <View style={estilos.rejilla}>
        <View style={estilos.filaDeRejilla}>
          <View style={estilos.rotuloDeEje} />
          {mapa.dias.map(fecha => (
            <Text
              key={fecha}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[estilos.letraDelDia, { color: fecha === hoyIso ? c.goldInk : c.textSoft }, fecha === hoyIso && estilos.hoy]}
            >
              {DIAS_CORTOS[new Date(Number(fecha.slice(0, 4)), Number(fecha.slice(5, 7)) - 1, Number(fecha.slice(8, 10)), 12).getDay()]}
            </Text>
          ))}
        </View>
        {mapa.filas.map(fila => (
          <View key={fila.eje} style={estilos.filaDeRejilla}>
            <Text style={[estilos.rotuloDeEje, estilos.nombreDelEje, { color: c.textStrong }]} numberOfLines={1} adjustsFontSizeToFit>
              {ETIQUETA_CORTA_EJE[fila.eje]}
            </Text>
            {fila.celdas.map((estado, i) => {
              const { fondo, tinta, icono } = aspectoDeLaCelda(estado, c);
              return (
                <View
                  key={mapa.dias[i]}
                  accessible
                  accessibilityLabel={`${ETIQUETA_CORTA_EJE[fila.eje]}, ${mapa.dias[i]}: ${NOMBRE_DEL_ESTADO[estado]}`}
                  style={[estilos.celda, { backgroundColor: fondo }, estado === 'SIN_DATO' && [estilos.sinDato, { borderColor: c.divider }]]}
                >
                  {icono ? <Icon name={icono} size={TAMANO_ICONO.chico} color={tinta} /> : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={estilos.leyendaDeCeldas}>
        {(['TODO', 'VERDE', 'A_MEDIAS', 'NADA', 'POR_VENIR'] as const).map(estado => (
          <View key={estado} style={estilos.filaDeLeyenda}>
            <Icon name={aspectoDeLaCelda(estado, c).icono as IconName} size={TAMANO_ICONO.chico} color={c.goldInk} />
            <Text style={[estilos.chico, estilos.encoge, { color: c.textSoft }]}>{NOMBRE_DEL_ESTADO[estado]}</Text>
          </View>
        ))}
      </View>
      {mapa.conDato === 0 ? (
        <Text style={[estilos.chico, { color: c.textSoft }]}>Los días que ya pasaron se van llenando con lo que cumples.</Text>
      ) : null}
      <TarjetaDeAureo texto={recomendacion.texto} boton={recomendacion.ofreceAgendar ? 'Agendar mis acciones' : undefined} alTocarElBoton={alAgendar} />
    </View>
  );
}

/* ------------------------------------------------------------------------------------------------
 * MES
 * ---------------------------------------------------------------------------------------------- */

const ALTO_DEL_GRAFICO = 112;

function Grafico({
  inicio,
  actual,
  meta,
  proyectado,
  diaPrograma,
  diaFinal,
}: {
  inicio: number;
  actual: number;
  meta: number;
  /** `null` = todavía no hay proyección: no se dibuja la línea punteada. */
  proyectado: number | null;
  diaPrograma: number;
  diaFinal: number;
}) {
  const { c } = useTheme();
  const [ancho, setAncho] = useState(0);
  const valores = proyectado == null ? [inicio, actual, meta] : [inicio, actual, meta, proyectado];
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const margen = 14;
  const x = (dia: number) => margen + (Math.min(dia, diaFinal) / Math.max(1, diaFinal)) * Math.max(0, ancho - margen * 2);
  const y = (v: number) => margen + (max === min ? 0.5 : (max - v) / (max - min)) * (ALTO_DEL_GRAFICO - margen * 2);
  return (
    <View onLayout={e => setAncho(e.nativeEvent.layout.width)} style={{ height: ALTO_DEL_GRAFICO }} accessible={false}>
      {ancho > 0 ? (
        <Svg width={ancho} height={ALTO_DEL_GRAFICO}>
          <Line x1={margen} x2={ancho - margen} y1={y(meta)} y2={y(meta)} stroke={c.textSoft} strokeWidth={2} strokeDasharray="2 4" />
          {proyectado == null ? null : (
            <Line x1={x(0)} y1={y(inicio)} x2={x(diaFinal)} y2={y(proyectado)} stroke={c.goldInk} strokeWidth={2} strokeDasharray="5 4" />
          )}
          <Line x1={x(0)} y1={y(inicio)} x2={x(diaPrograma)} y2={y(actual)} stroke={c.goldInk} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={x(0)} cy={y(inicio)} r={4} fill={c.cardBg} stroke={c.goldInk} strokeWidth={2.5} />
          <Circle cx={x(diaPrograma)} cy={y(actual)} r={6} fill={c.gold} stroke={c.goldInk} strokeWidth={2.5} />
          {proyectado == null ? null : <Circle cx={x(diaFinal)} cy={y(proyectado)} r={4} fill={c.cardBg} stroke={c.goldInk} strokeWidth={2.5} />}
        </Svg>
      ) : null}
    </View>
  );
}

export function VistaDelMes({
  vista,
  eje,
  maestra,
  metaDelMes,
  diaPrograma,
  diaEnQueTerminaElMes,
  alAgendar,
  alActualizarAvance,
}: {
  alActualizarAvance?: () => void;
  vista: VistaDelPeriodo;
  eje: EjeObjetivo;
  maestra: RocaMaestraApi | null;
  /** La cifra que el servidor da para este mes (la misma de «Planificar mi mes»); `null` si el mes no lleva cifra. */
  metaDelMes: number | null;
  diaPrograma: number;
  diaEnQueTerminaElMes: number;
  alAgendar?: () => void;
}) {
  const { c } = useTheme();
  const unidad = maestra?.unidad ?? '';
  const numerico = maestra != null && maestra.lineaBase != null && maestra.avance != null && metaDelMes != null;
  const proyeccion = numerico
    ? proyeccionDelMes({ inicio: maestra.lineaBase as number, actual: maestra.avance as number, metaDelMes: metaDelMes as number, metaFinal: maestra.meta, diaPrograma, diaEnQueTerminaElMes })
    : null;
  const texto = recomendacionDelMes({ llega: proyeccion ? proyeccion.llega : null, eje, vista });
  const cifra = (n: number) => `${formatearNumero(n)}${unidad ? ` ${unidad}` : ''}`;

  return (
    <View style={estilos.columna}>
      <CumplidoDelPeriodo vista={vista} />
      {numerico ? (
        <>
          <Text style={[estilos.titulo, { color: c.textStrong }]}>{`${ETIQUETA_CORTA_EJE[eje]} · Proyección al día ${diaEnQueTerminaElMes}`}</Text>
          <View style={[estilos.caja, { backgroundColor: c.goldWash }]}>
            <View>
              <Text style={[estilos.tituloDeLaAccion, { color: c.textStrong }]}>
                {proyeccion == null ? 'Todavía sin proyección' : proyeccion.llega ? 'Vas al ritmo de tu meta' : `Aún te faltaría ${cifra(proyeccion.faltaria)}`}
              </Text>
              <Text style={[estilos.chico, { color: c.textSoft }]}>{`Meta del mes · ${cifra(metaDelMes as number)}`}</Text>
            </View>
            <Grafico
              inicio={maestra?.lineaBase as number}
              actual={maestra?.avance as number}
              meta={metaDelMes as number}
              proyectado={proyeccion ? proyeccion.proyectado : null}
              diaPrograma={diaPrograma}
              diaFinal={diaEnQueTerminaElMes}
            />
            <View style={estilos.cifrasDelGrafico}>
              {(
                [
                  ['Inicio', maestra?.lineaBase as number],
                  ['Hoy', maestra?.avance as number],
                  ['Proyección', proyeccion ? proyeccion.proyectado : null],
                ] as const
              ).map(([nombre, n], i) => (
                <View key={nombre} style={[estilos.cifraDelGrafico, i === 1 && estilos.alCentro, i === 2 && estilos.alFinal]}>
                  <Text style={[estilos.chico, { color: c.textSoft }]}>{nombre}</Text>
                  <Text style={[estilos.porcentaje, { color: c.textStrong }]}>{n == null ? '—' : cifra(n)}</Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={[estilos.parrafo, { color: c.textSoft }]}>
            {proyeccion == null
              ? 'Con unos días más de avance te diremos si llegas a tu meta del mes.'
              : proyeccion.llega
                ? `A este ritmo llegarías a ${cifra(proyeccion.proyectado)}: sí llegas a tu meta del mes.`
                : `A este ritmo llegarías a ${cifra(proyeccion.proyectado)}: te faltarían ${cifra(proyeccion.faltaria)}.`}
          </Text>
        </>
      ) : null}
      {alActualizarAvance ? (
        <Presionable
          onPress={alActualizarAvance}
          accessibilityRole="button"
          accessibilityLabel="Actualizar mi avance"
          style={[estilos.botonDeAvance, { backgroundColor: c.gold }]}
        >
          <Text style={[estilos.titulo, { color: c.onGold }]}>Actualizar mi avance</Text>
        </Presionable>
      ) : null}
      <TarjetaDeAureo texto={texto} boton={proyeccion && !proyeccion.llega ? 'Agendar mis acciones' : undefined} alTocarElBoton={alAgendar} />
    </View>
  );
}

const estilos = StyleSheet.create({
  columna: { gap: 14 },
  botonDeAvance: { minHeight: 48, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  textos: { flex: 1, minWidth: 0, gap: 1 },
  encoge: { flexShrink: 1 },
  parrafo: { fontFamily: fuentes.redonda, fontSize: 14, lineHeight: 20 },
  chico: { fontFamily: fuentes.redonda, fontSize: 12.5, lineHeight: 17, fontVariant: ['tabular-nums'] },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 15, lineHeight: 20 },
  filaDeLaDona: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  dona: { width: LADO_DE_LA_DONA, height: LADO_DE_LA_DONA, alignItems: 'center', justifyContent: 'center' },
  centroDeLaDona: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  cuentaDeLaDona: { fontFamily: fuentes.redondaFuerte, fontSize: 26, lineHeight: 32, fontVariant: ['tabular-nums'] },
  alLado: { flex: 1, minWidth: 0 },
  cifraGrande: { fontFamily: fuentes.redondaFuerte, fontSize: 32, lineHeight: 40, fontVariant: ['tabular-nums'] },
  selector: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
  ejeElegido: { fontFamily: fuentes.redondaFuerte, fontSize: 14, lineHeight: 19, flexShrink: 1 },
  flechaAbajo: { transform: [{ rotate: '90deg' }] },
  flechaArriba: { transform: [{ rotate: '-90deg' }] },
  opciones: { borderWidth: 1, borderRadius: 13, padding: 4, marginBottom: 6 },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 8, borderRadius: 10 },
  accion: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, paddingVertical: 10, minHeight: 64 },
  dibujo: { width: 37, height: 36 },
  tituloDeLaAccion: { fontFamily: fuentes.redondaFuerte, fontSize: 15, lineHeight: 20 },
  peso: { alignItems: 'flex-end' },
  filaDelPeso: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  porcentaje: { fontFamily: fuentes.redondaFuerte, fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
  punto: { width: 8, height: 8, borderRadius: 4 },
  cumplido: { gap: 8 },
  medidor: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cuentaDelPeriodo: { fontFamily: fuentes.redondaFuerte, fontSize: 19, lineHeight: 25, fontVariant: ['tabular-nums'] },
  barra: { height: 8, borderRadius: 4, overflow: 'hidden' },
  relleno: { height: '100%', borderRadius: 4 },
  rejilla: { gap: 4 },
  filaDeRejilla: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rotuloDeEje: { width: 68 },
  nombreDelEje: { fontFamily: fuentes.redondaFuerte, fontSize: 12.5, lineHeight: 17 },
  letraDelDia: { flex: 1, textAlign: 'center', fontFamily: fuentes.redonda, fontSize: 12 },
  hoy: { fontFamily: fuentes.redondaFuerte },
  celda: { flex: 1, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  sinDato: { borderWidth: 1.5 },
  leyendaDeCeldas: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 },
  filaDeLeyenda: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: '40%' },
  caja: { borderRadius: 17, padding: 15, gap: 10 },
  cifrasDelGrafico: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cifraDelGrafico: { flex: 1, minWidth: 0 },
  alCentro: { alignItems: 'center' },
  alFinal: { alignItems: 'flex-end' },
});
