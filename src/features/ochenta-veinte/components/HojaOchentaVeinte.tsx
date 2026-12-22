import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import type { EjeObjetivo, RocaDiariaApi, RocaMaestraApi } from '../../objetivos/types/objetivos.types';
import { diasDelProgramaDe } from '../../objetivos/utils/mesDelPrograma';
import { mesDe, mesesDelProgramaDe } from '../../objetivos/utils/periodoDelPrograma';
import { obtenerOchentaVeinteDeLaPersona } from '../api/ochentaVeinteApi';
import { useOchentaVeinte } from '../hooks/useOchentaVeinte';
import type { AccionDelOchentaVeinte, CargarOchentaVeinte } from '../types/ochentaVeinte.types';
import { PeriodoDelOchentaVeinte } from './PeriodoDelOchentaVeinte';
import { PestanasDelOchentaVeinte } from './PestanasDelOchentaVeinte';
import { VistaDeHoy, VistaDeLaSemana, VistaDelMes } from './VistasDelOchentaVeinte';

type VistaDeLaHoja = 'HOY' | 'SEMANA' | 'MES';

const OPCIONES_DE_LA_HOJA: readonly { valor: VistaDeLaHoja; etiqueta: string }[] = [
  { valor: 'HOY', etiqueta: 'Hoy' },
  { valor: 'SEMANA', etiqueta: 'Semana' },
  { valor: 'MES', etiqueta: 'Mes' },
];

/**
 * «Tu 80/20»: la regla de Pareto con las acciones de HOY del eje (la verde primero; las otras esperan con candado) y, desde la spec 031,
 * las vistas Semana y Mes: tus cifras del 80/20 y el análisis de SER cuando el periodo cierra. Las pestañas Hoy · Semana · Mes solo
 * aparecen si el servidor ofrece las vistas nuevas (lo comprueba con la lectura de la semana en curso, que la vista Semana reusa): contra
 * un servidor anterior la hoja es la de siempre. La hoja no cambia la regla de Pareto, los candados ni los puntos. El eje de «Hoy» se puede
 * cambiar ahí mismo con lo que Plan ya leyó, sin pedir nada (mockup del 2026-12-22).
 */
export function HojaOchentaVeinte({
  visible,
  alCerrar,
  eje,
  deHoy,
  vistaInicial,
  alAgendar,
  hoyIso = null,
  agendadas = [],
  maestra = null,
  metaDelMes = null,
  diaPrograma = 0,
  duracionDias,
  alAbrirAccion,
  alActualizarAvance,
}: {
  /** «Ver acción» y las filas pendientes de Hoy: abre la acción como en la semana. */
  alAbrirAccion?: (accion: RocaDiariaApi) => void;
  /** Mes: «Actualizar mi avance», solo si el eje tiene un avance que anotar. */
  alActualizarAvance?: () => void;
  visible: boolean;
  alCerrar: () => void;
  eje: RocaDiariaApi['eje'];
  deHoy: readonly RocaDiariaApi[];
  /** El día de hoy según el servidor, y lo agendado que Plan ya leyó (hoy, mañana y los días que vienen): lo que las vistas necesitan. */
  hoyIso?: string | null;
  agendadas?: readonly RocaDiariaApi[];
  /** El objetivo de 90 días del eje y la cifra que el servidor da para este mes (Mes: «¿vas a llegar?»). */
  maestra?: RocaMaestraApi | null;
  metaDelMes?: number | null;
  diaPrograma?: number;
  duracionDias?: number | null;
  /** El aviso «tu análisis está listo» abre la hoja directo en Semana o Mes. Sin él, se abre en Hoy. */
  vistaInicial?: 'SEMANA' | 'MES';
  /** «Agendar mis acciones»: cierra la hoja y abre el planificador. */
  alAgendar?: () => void;
}) {
  const [vista, setVista] = useState<VistaDeLaHoja>('HOY');
  const [ejeDeHoy, setEjeDeHoy] = useState<EjeObjetivo>(eje);
  /* Una función nueva cada vez que se abre: la lectura de la semana en curso es siempre del momento. Cerrada, no pide nada. */
  const cargar = useMemo<CargarOchentaVeinte | null>(
    () => (visible ? (tipo, inicio) => obtenerOchentaVeinteDeLaPersona(tipo, inicio) : null),
    [visible],
  );
  const sonda = useOchentaVeinte(cargar, 'SEMANA', visible);
  const hayVistasNuevas = !sonda.oculta && !!sonda.datos;
  /* Mientras la sonda llega, una hoja que se abrió directo en Semana o Mes (el aviso) muestra «Cargando…» y no un parpadeo de «Hoy». */
  const vistaVisible: VistaDeLaHoja = hayVistasNuevas || sonda.cargando ? vista : 'HOY';

  useEffect(() => {
    setVista(visible ? (vistaInicial ?? 'HOY') : 'HOY');
  }, [visible, vistaInicial]);
  useEffect(() => {
    setEjeDeHoy(eje);
  }, [visible, eje]);

  const duracion = diasDelProgramaDe(duracionDias);
  const diaEnQueTerminaElMes = Math.round((mesDe(diaPrograma, undefined, duracionDias) * duracion) / mesesDelProgramaDe(duracionDias));

  const agendar = alAgendar
    ? () => {
        alCerrar();
        alAgendar();
      }
    : undefined;

  /* Lo que se abre al cerrar esta hoja: dos `Modal` a la vez se traban en iOS. */
  const alIrse = useRef<(() => void) | null>(null);
  const irA = (abrir: () => void) => {
    alIrse.current = abrir;
    alCerrar();
  };
  const deHoyDelElegido = ejeDeHoy === eje ? deHoy : agendadas.filter(a => a.eje === ejeDeHoy && a.fecha === hoyIso);

  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={alCerrar}
      alTerminarDeCerrar={() => {
        const abrir = alIrse.current;
        alIrse.current = null;
        abrir?.();
      }}
      titulo="Tu 80/20"
      redondeada
      tamano="completa"
    >
      <ScrollView
        style={estilos.scroll}
        contentContainerStyle={estilos.cuerpo}
        keyboardShouldPersistTaps="handled"
      >
        {hayVistasNuevas ? <PestanasDelOchentaVeinte opciones={OPCIONES_DE_LA_HOJA} valor={vistaVisible} onCambiar={setVista} /> : null}
        {vistaVisible === 'HOY' ? (
          <Hoy
            eje={ejeDeHoy}
            deHoy={deHoyDelElegido}
            hoyIso={hoyIso}
            seFueron={sonda.datos?.cifras.lasQueSeFueron ?? []}
            alAgendar={agendar}
            alCambiarDeEje={hoyIso ? setEjeDeHoy : undefined}
            alAbrirAccion={alAbrirAccion ? accion => irA(() => alAbrirAccion(accion)) : undefined}
          />
        ) : null}
        {vistaVisible === 'SEMANA' ? (
          <PeriodoDelOchentaVeinte
            cargar={cargar}
            tipo="SEMANA"
            activo={visible}
            alAgendar={agendar}
            enPlan
            cifras={vistaDeLaSemana => <VistaDeLaSemana vista={vistaDeLaSemana} agendadas={agendadas} hoyIso={hoyIso} alAgendar={agendar} />}
          />
        ) : null}
        {vistaVisible === 'MES' ? (
          <PeriodoDelOchentaVeinte
            cargar={cargar}
            tipo="MES"
            activo={visible}
            alAgendar={agendar}
            enPlan
            cifras={vistaDelMes => (
              <VistaDelMes
                vista={vistaDelMes}
                eje={eje}
                maestra={maestra}
                metaDelMes={vistaDelMes.cerrado ? null : metaDelMes}
                diaPrograma={diaPrograma}
                diaEnQueTerminaElMes={diaEnQueTerminaElMes}
                alAgendar={agendar}
                alActualizarAvance={alActualizarAvance ? () => irA(alActualizarAvance) : undefined}
              />
            )}
          />
        ) : null}
      </ScrollView>
    </HojaDesdeAbajo>
  );
}

/** «Hoy»: el mensaje de inicio de la hoja (spec 058 FR-016), la dona, la lista por impacto, Áureo y, plegado, cómo se calcula. */
function Hoy(props: {
  eje: EjeObjetivo;
  deHoy: readonly RocaDiariaApi[];
  hoyIso: string | null;
  seFueron: readonly AccionDelOchentaVeinte[];
  alAgendar?: () => void;
  alCambiarDeEje?: (eje: EjeObjetivo) => void;
  alAbrirAccion?: (accion: RocaDiariaApi) => void;
}) {
  const { c } = useTheme();
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <Text style={[estilos.mensaje, { color: c.textStrong }]}>Prioriza lo que más acerca tu meta.</Text>
      <VistaDeHoy {...props} />
      <View>
        <Presionable
          onPress={() => setAbierta(a => !a)}
          accessibilityRole="button"
          accessibilityState={{ expanded: abierta }}
          accessibilityLabel="¿Cómo se calcula?"
          style={estilos.filaDeAyuda}
        >
          <Text style={[estilos.pregunta, { color: c.textSoft }]}>¿Cómo se calcula?</Text>
          <View style={abierta ? estilos.flechaArriba : estilos.flechaAbajo}>
            <Icon name="chevron" size={TAMANO_ICONO.normal} color={c.textSoft} />
          </View>
        </Presionable>
        {abierta ? (
          <Text style={[estilos.explicacion, { color: c.textSoft }]}>
            Pocas acciones mueven casi todo tu avance. En cada eje la acción verde va primero: es la que más mueve la aguja. El impacto
            depende del peso de cada acción.
          </Text>
        ) : null}
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  scroll: { flex: 1 },
  /* El aire de abajo alcanza para la barra de navegación de Android (48). */
  cuerpo: { flexGrow: 1, gap: 14, paddingHorizontal: 18, paddingTop: 4, paddingBottom: 56 },
  mensaje: { fontFamily: fuentes.redonda, fontSize: 15, lineHeight: 21 },
  filaDeAyuda: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 48 },
  pregunta: { fontFamily: fuentes.redondaFuerte, fontSize: 14, lineHeight: 19, flexShrink: 1 },
  flechaAbajo: { transform: [{ rotate: '90deg' }] },
  flechaArriba: { transform: [{ rotate: '-90deg' }] },
  explicacion: { fontFamily: fuentes.redonda, fontSize: 14, lineHeight: 20 },
});
