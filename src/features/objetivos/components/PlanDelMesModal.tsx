import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, type LayoutChangeEvent } from 'react-native';

import { Alert } from '../../../components/Alerta';
import { ConfirmacionEnLinea } from '../../../components/ConfirmacionEnLinea';
import { ControlSegmentado } from '../../../components/ControlSegmentado';
import { GoldButton } from '../../../components/GoldButton';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';
import type { MesDelPlan } from '../api/planMensualApi';
import { useObjetivosSemanalesDelMes } from '../hooks/useObjetivosSemanalesDelMes';
import { letra } from './hojas/estiloDeHoja';
import { FilaDeHoja, FranjaDeHoja, RotuloDeSeccion } from './hojas/PiezasDeHoja';
import type { usePlanMensual } from '../hooks/usePlanMensual';
import type { EjeObjetivo, RocaMaestraApi } from '../types/objetivos.types';
import { ETIQUETA_EJE } from '../types/objetivos.types';
import {
  ETIQUETA_DEL_ESTADO,
  estadoDeLaSemana,
  mesAlAbrir,
  mesesDeLaHoja,
  sePuedeOrganizar,
  semanasDeLaHoja,
  type EstadoDeLaSemanaDelMes,
  type SemanaDeLaHoja,
} from '../utils/mesDelPrograma';
import { objetivoDelMesEnPalabras, textoDelBotonDelMes, type ObjetivoDelMes } from '../utils/objetivoDelMesEnPalabras';
import { semanasDelMes } from '../utils/periodoDelPrograma';

/**
 * «Planificar mi mes» (spec 028, 2026-10-31; decisión del dueño 028-2: «planificar el mes» es el plan de OBJETIVOS de Plan, el mes del
 * programa, no el del calendario). Una hoja con los tres meses del programa, el objetivo del mes del eje abierto y las semanas del mes.
 *
 * Reutiliza todo lo que ya había y no pone ninguna regla nueva:
 * - el objetivo del mes lo calcula el servidor (`GET /rocks/monthly/plan`) y se corrige en el campo de la hoja (mockup del 2026-12-22)
 *   con `PUT /rocks/monthly/{eje}/{mes}`, que acepta cualquiera de los meses (Plan solo ofrecía el que está en curso);
 * - los objetivos de cada semana se leen con `GET /rocks/weekly?semana=N`, solo de las que pasaron y de la de ahora;
 * - tocar la semana de ahora (o la que se arma el domingo) abre «Organizar mi semana», lo de siempre. **No se arman objetivos semanales
 *   de semanas que no llegaron**: la ventana del domingo (D-203) no se mueve.
 *
 * Es opcional: nada la pide ni la recuerda.
 *
 * ## Movimiento (`emil-design-eng`, `animate-expo`)
 * Se abre pocas veces por sesión (frecuencia «ocasional»): sube con la hoja de siempre y nada más se anima. Cambiar de mes intercambia el
 * contenido al instante (la píldora del control ya viaja sola y vibra con `tacto.seleccion()`: no se suma otro háptico). El guardado
 * usa `ConfirmacionEnLinea` y `tacto.logro()`, como el objetivo del mes de Plan. Todo lo que cambia de tamaño al cambiar de mes es
 * contenido, no un valor animado.
 */

export const NOTA_DE_LAS_SEMANAS = 'Cada semana se abre el domingo anterior.';

type PlanMensual = Pick<ReturnType<typeof usePlanMensual>, 'porEje' | 'guardando' | 'guardarMes'>;

interface Props {
  visible: boolean;
  alCerrar: () => void;
  /** El eje abierto en Plan: de él son el objetivo del mes y los objetivos semanales que se leen. */
  eje: EjeObjetivo;
  /** El día del programa (`GET /home`). 0 = todavía no arrancó. */
  diaPrograma: number;
  /** Los días del programa de esta persona (90 o 365, spec 022): de ellos salen los meses (3 o 12) y las semanas de cada uno. Sin dato, 90. */
  duracionDias?: number | null;
  maestras: RocaMaestraApi[];
  planMensual: PlanMensual;
  /** Tocaron la semana de ahora (o la que se arma hoy). Se llama cuando la hoja ya se fue, para que lo que abre no compita con ella. */
  onOrganizarSemana: () => void;
  /** «Tu meta» lleva a «Mi meta». Sin esto la fila solo se lee. Se llama cuando esta hoja ya se fue. */
  onVerLaMeta?: () => void;
  /** El mes con el que se abre (una fila de «Lo que viene»); sin él, el de ahora. */
  mesInicial?: number;
  /** Con `plan.ruta` apagada no hay «Lo que viene»: el selector es el único camino a los otros meses. En el diseño nuevo no va. */
  conSelector?: boolean;
  /** Solo para probar. */
  hoy?: Date;
  /** La semana según el servidor cuando ya pasó del programa (2026-12-24): todas las del programa quedan como pasadas. */
  semanaActual?: number;
}

export function PlanDelMesModal({ visible, alCerrar, eje, diaPrograma, duracionDias, maestras, planMensual, onOrganizarSemana, onVerLaMeta, mesInicial, conSelector = false, hoy: hoyDePrueba, semanaActual }: Props) {
  const { c } = useTheme();
  /* «Hoy» se fija al abrir: si el reloj cruza la medianoche con la hoja abierta, las semanas no se corren a mitad de una lectura. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const hoy = useMemo(() => hoyDePrueba ?? new Date(), [visible, hoyDePrueba]);
  const mesDeAhora = mesAlAbrir(diaPrograma, hoy, duracionDias);
  const meses = useMemo(() => mesesDeLaHoja(duracionDias), [duracionDias]);
  const [mes, setMes] = useState(mesDeAhora);
  /* Lo escrito en la cifra del mes; `null` = no se tocó, se ve la del servidor. */
  const [escrito, setEscrito] = useState<string | null>(null);
  const enviando = useRef(false);
  const [confirmacion, setConfirmacion] = useState<{ clave: number; texto: string } | null>(null);
  const alIrse = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!visible) return;
    setMes(mesInicial ?? mesDeAhora);
    setEscrito(null);
    setConfirmacion(null);
    alIrse.current = null;
    // Solo al abrir: cambiar de mes dentro de la hoja no vuelve a elegir el de ahora.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const semanas = useMemo(() => semanasDeLaHoja(mes, diaPrograma, hoy, duracionDias, semanaActual), [mes, diaPrograma, hoy, duracionDias, semanaActual]);
  const { deLaSemana } = useObjetivosSemanalesDelMes({
    activo: visible,
    semanas: semanas.filter(s => s.seLee).map(s => s.numero),
    maestras,
    eje,
  });

  const plan = planMensual.porEje.get(eje);
  const mesDelPlan: MesDelPlan | undefined = plan?.meses.find(m => m.numeroMes === mes);
  const objetivo = objetivoDelMesEnPalabras(mesDelPlan, plan);

  /* La cifra del mes: el campo trae la del servidor; vacío la quita; cero o texto no se mandan (el servidor los rechaza). */
  const puedeCambiar = textoDelBotonDelMes(objetivo) !== null;
  const delServidor = mesDelPlan?.cifra != null ? String(mesDelPlan.cifra) : '';
  const valor = escrito ?? delServidor;
  const limpio = valor.trim().replace(',', '.');
  const invalido = limpio !== '' && (!Number.isFinite(Number(limpio)) || Number(limpio) <= 0);
  const cambio = valor.trim() !== delServidor;
  /* Guardar la propuesta tal cual también vale: pasa a ser «Tu cifra». */
  const hayQueGuardar = cambio || (objetivo.tipo === 'cifra' && !objetivo.tuyo);

  const guardar = async () => {
    if (enviando.current || invalido) return;
    /* Es opcional: sin nada que guardar, el botón solo cierra (no se escribe nada). */
    if (!hayQueGuardar) {
      alCerrar();
      return;
    }
    enviando.current = true;
    const cifra = limpio === '' ? null : Number(limpio);
    const resultado = await planMensual.guardarMes(eje, mes, {
      /* El título es obligatorio en el servidor y acá no se pide: este tramo es un número, no una frase (igual que en Plan). */
      titulo: `Objetivo del mes ${mes}`,
      cifra,
      unidad: plan?.unidad ?? '',
    });
    enviando.current = false;
    if (!resultado.ok) {
      Alert.alert('El objetivo de este mes', resultado.mensaje);
      return;
    }
    tacto.logro();
    setEscrito(null);
    setConfirmacion({ clave: Date.now(), texto: `Tu objetivo del mes ${mes} quedó guardado.` });
  };

  const irA = (abrir: () => void) => () => {
    alIrse.current = abrir;
    alCerrar();
  };
  const organizar = irA(onOrganizarSemana);
  const meta = maestras.find(m => m.eje === eje)?.objetivo ?? null;
  const delMes = semanasDelMes(mes, duracionDias);

  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={alCerrar}
      alTerminarDeCerrar={() => {
        const abrir = alIrse.current;
        alIrse.current = null;
        abrir?.();
      }}
      titulo={`Mes ${mes}`}
      tamano="completa"
      redondeada
      bajoElTitulo={conSelector ? (
        <SelectorDeMes
          meses={meses}
          mes={mes}
          alCambiar={siguiente => {
            setMes(siguiente);
            setEscrito(null);
            setConfirmacion(null);
          }}
        />
      ) : undefined}
      pie={
        puedeCambiar ? (
          <GoldButton
            label={planMensual.guardando ? 'Guardando…' : 'Guardar mi meta'}
            onPress={() => void guardar()}
            disabled={planMensual.guardando || invalido}
            icon="check"
            textStyle={letra.boton}
          />
        ) : undefined
      }
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.cuerpo} showsVerticalScrollIndicator={false}>
        <FranjaDeHoja escena="mes" rotulo={ETIQUETA_EJE[eje]} titulo={`Semanas ${delMes[0]} a ${delMes[delMes.length - 1]}`} />

        {confirmacion ? (
          <ConfirmacionEnLinea key={confirmacion.clave} texto={confirmacion.texto} onTerminar={() => setConfirmacion(null)} />
        ) : null}

        {meta ? <FilaDeHoja pieza="meta" titulo="Tu meta" detalle={meta} onPress={onVerLaMeta ? irA(onVerLaMeta) : undefined} /> : null}

        <CifraDelMes
          objetivo={objetivo}
          unidad={plan?.unidad.trim() ?? ''}
          valor={valor}
          invalido={invalido}
          alCambiar={setEscrito}
        />

        <View>
          <RotuloDeSeccion>Semanas del mes</RotuloDeSeccion>
          {semanas.map(semana => (
            <FilaDeLaSemana
              key={semana.numero}
              semana={semana}
              estado={estadoDeLaSemana(semana.numero, diaPrograma, hoy, semana.seLee ? deLaSemana(semana.numero) : undefined, duracionDias, semanaActual)}
              titulo={semana.seLee ? deLaSemana(semana.numero)?.titulo ?? null : null}
              organizable={sePuedeOrganizar(semana.numero, diaPrograma, hoy, duracionDias, semanaActual)}
              alOrganizar={organizar}
            />
          ))}
        </View>
        {mes > mesDeAhora ? <Text style={[letra.detalle, estilos.nota, { color: c.textSoft }]}>{NOTA_DE_LAS_SEMANAS}</Text> : null}
      </ScrollView>
    </HojaDesdeAbajo>
  );
}

/** Hasta cuántos meses caben en el control de siempre (tres, o cuatro, en el ancho de un teléfono): con más, se desliza de lado. */
const MESES_QUE_CABEN_EN_EL_CONTROL = 4;
/** Lo que mide cada chip del selector que se desliza, con su separación: sirve para llevar a la vista el mes elegido. */
const ANCHO_DE_UN_CHIP_DE_MES = 92;

/**
 * El mes del programa. Con 3 meses (90 días) es el control segmentado de siempre; con 12 (365 días) no cabrían doce segmentos en un teléfono, así
 * que son chips que se deslizan de lado y el mes elegido se lleva a la vista. Cambia al instante (se toca seguido), sin animación propia.
 */
function SelectorDeMes({ meses, mes, alCambiar }: { meses: readonly number[]; mes: number; alCambiar: (mes: number) => void }) {
  const { c } = useTheme();
  const carril = useRef<ScrollView>(null);
  const [ancho, setAncho] = useState(0);

  useEffect(() => {
    if (meses.length <= MESES_QUE_CABEN_EN_EL_CONTROL || ancho === 0) return;
    const centro = (mes - 1) * ANCHO_DE_UN_CHIP_DE_MES - (ancho - ANCHO_DE_UN_CHIP_DE_MES) / 2;
    carril.current?.scrollTo({ x: Math.max(centro, 0), animated: false });
  }, [mes, meses.length, ancho]);

  if (meses.length <= MESES_QUE_CABEN_EN_EL_CONTROL) {
    return (
      <ControlSegmentado
        opciones={meses.map(m => ({ valor: String(m), etiqueta: `Mes ${m}` }))}
        valor={String(mes)}
        onCambiar={valor => alCambiar(Number(valor))}
        accessibilityLabel="Mes del programa"
      />
    );
  }
  return (
    <ScrollView
      ref={carril}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={estilos.carrilDeMeses}
      contentContainerStyle={estilos.chipsDeMeses}
      keyboardShouldPersistTaps="handled"
      onLayout={(evento: LayoutChangeEvent) => setAncho(evento.nativeEvent.layout.width)}
      accessibilityRole="radiogroup"
      accessibilityLabel="Mes del programa"
    >
      {meses.map(m => {
        const elegido = m === mes;
        return (
          <Presionable
            key={m}
            onPress={() => {
              tacto.seleccion();
              alCambiar(m);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: elegido }}
            accessibilityLabel={`Mes ${m}`}
            style={[estilos.chipDeMes, { backgroundColor: elegido ? c.goldWash : c.cardBg, borderColor: elegido ? c.gold : c.border }]}
          >
            <Text style={[letra.fila, { color: elegido ? c.textStrong : c.textSoft }]}>{`Mes ${m}`}</Text>
          </Presionable>
        );
      })}
    </ScrollView>
  );
}

/** La meta de este mes: lo que dice hoy el plan y, si el eje tiene unidad, el campo para escribir la cifra propia. */
function CifraDelMes({
  objetivo,
  unidad,
  valor,
  invalido,
  alCambiar,
}: {
  objetivo: ObjetivoDelMes;
  unidad: string;
  valor: string;
  invalido: boolean;
  alCambiar: (valor: string) => void;
}) {
  const { c } = useTheme();
  if (objetivo.tipo === 'sin-plan') return <Text style={[letra.texto, { color: c.textSoft }]}>Todavía no tenemos el plan de este mes.</Text>;
  /* Una sola línea, como en el mockup. Si la cifra ya está puesta, dice de quién es: la propuesta no pasa por suya. */
  const linea = !objetivo.puedeCambiar
    ? objetivo.tipo === 'titulo'
      ? objetivo.texto
      : objetivo.tipo === 'cifra'
        ? 'Tu avance se mide con las acciones que completes.'
        : objetivo.texto
    : objetivo.tipo === 'cifra'
      ? [objetivo.tuyo ? 'Tu cifra' : 'Propuesta', objetivo.yaAlcanzado ? 'Ya la alcanzaste' : 'Puedes cambiarla'].join(' · ')
      : 'Opcional. Puedes definirla después.';
  const rotulo = `Mi meta para el día ${objetivo.diaDeCierre}${unidad ? ` · ${unidad}` : ''}`;
  return (
    <View style={{ gap: 8 }}>
      <Text style={[letra.seccion, { color: c.textStrong }]}>{rotulo}</Text>
      {objetivo.puedeCambiar ? (
        <TextInput
          value={valor}
          onChangeText={alCambiar}
          keyboardType="decimal-pad"
          placeholder="Escribe una cantidad"
          placeholderTextColor={c.textSoft}
          accessibilityLabel="Cifra del mes"
          style={[estilos.campo, { color: c.textStrong, borderColor: invalido ? c.danger : c.border, backgroundColor: c.cardBg }]}
        />
      ) : null}
      {invalido ? <Text style={[letra.detalle, { color: c.danger }]}>Tiene que ser un número mayor que cero.</Text> : null}
      <Text style={[letra.detalle, { color: c.textSoft }]}>{linea}</Text>
    </View>
  );
}

function FilaDeLaSemana({
  semana,
  estado,
  titulo,
  organizable,
  alOrganizar,
}: {
  semana: SemanaDeLaHoja;
  estado: EstadoDeLaSemanaDelMes;
  titulo: string | null;
  organizable: boolean;
  alOrganizar: () => void;
}) {
  const { c } = useTheme();
  const etiqueta = ETIQUETA_DEL_ESTADO[estado];
  const dicho = [`Semana ${semana.numero}`, semana.rango, etiqueta, titulo ? `Objetivo: ${titulo}` : null].filter(Boolean).join('. ');
  /* La de ahora (y el domingo, la que se arma) lleva dibujo y se toca; las demás son una sola línea: candado, su objetivo o «Sin objetivo». */
  if (organizable) {
    const esLaDeAhora = estado !== 'se-arma-hoy';
    return (
      <FilaDeHoja
        pieza="semana"
        titulo={`Semana ${semana.numero}${esLaDeAhora ? ' · Actual' : ''}`}
        detalle={titulo ?? (esLaDeAhora ? 'Armar mi semana' : 'Preparar la próxima semana')}
        onPress={alOrganizar}
        accessibilityLabel={`${dicho}. Toca para organizar tu semana.`}
      />
    );
  }
  const cerrada = estado === 'no-llega' || estado === 'se-arma-el-domingo';
  return (
    <View accessible accessibilityLabel={dicho} style={[estilos.semana, { borderBottomColor: c.divider }]}>
      <Text style={[letra.fila, estilos.nombreDeLaSemana, { color: c.textStrong }]}>{`Semana ${semana.numero}`}</Text>
      {cerrada ? (
        <Icon name="lock" size={TAMANO_ICONO.chico} color={c.textSoft} />
      ) : (
        <Text numberOfLines={2} style={[letra.detalle, estilos.objetivoDeLaSemana, { color: c.textSoft }]}>{titulo ?? etiqueta}</Text>
      )}
      {estado === 'revisada' ? <Icon name="checkCircle" size={TAMANO_ICONO.chico} color={c.success} /> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { gap: 16, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 24 },
  nota: { marginTop: -8 },
  campo: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: 52, fontSize: 16, fontFamily: letra.texto.fontFamily },
  semana: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 43, paddingVertical: 10, borderBottomWidth: 1 },
  nombreDeLaSemana: { fontSize: 14, flexShrink: 0 },
  objetivoDeLaSemana: { flex: 1, textAlign: 'right' },
  carrilDeMeses: { flexGrow: 0, marginHorizontal: -20 },
  chipsDeMeses: { gap: 8, paddingHorizontal: 20, paddingVertical: 2 },
  chipDeMes: { width: ANCHO_DE_UN_CHIP_DE_MES - 8, minHeight: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
