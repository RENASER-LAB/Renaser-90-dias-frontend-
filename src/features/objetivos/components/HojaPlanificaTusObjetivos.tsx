import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { GoldButton } from '../../../components/GoldButton';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { useSystemBackHandler } from '../../../hooks/useSystemBackHandler';
import { useAuth } from '../../../context/AuthContext';
import type { EjeObjetivo, RocaDiariaApi } from '../types/objetivos.types';
import { EJES, ETIQUETA_EJE } from '../types/objetivos.types';
import { dibujoDeLaAccion } from '../arte/dibujoDeLaAccion';
import { diasDeLaAgenda } from '../utils/rutaDelPlan';
import { rangoDeFechas } from '../utils/mesDelPrograma';
import { letra } from './hojas/estiloDeHoja';
import { FilaDeHoja, RangoDeFechas, RotuloDeSeccion, TiraDeDias, type DiaDeLaTira } from './hojas/PiezasDeHoja';
import { TarjetaDeAureo } from '../../ochenta-veinte/components/TarjetaDeAureo';
import { recomendacionDeLaPlanificacion } from '../../ochenta-veinte/utils/recomendacionesDelFenix';
import { RecordatoriosDeLasAcciones } from './RecordatoriosDeLasAcciones';
import { diaYNumero } from '../../eventos/utils/textosDeFecha';

/**
 * «Planificar» (spec 058, FR-010 y FR-017; mockup del 2026-12-22): la semana en siete días, el objetivo semanal de cada eje y las
 * entradas a las hojas que ya existen: «Editar mi semana» (`PlanSemanalModal`), «Mi agenda» (`AgendarAccionesModal`), «Plan del mes»
 * (`PlanDelMesModal`) y «Recordatorios de tus acciones». La recomendación de Áureo y lo que cuentan las filas se conservan.
 */
export function HojaPlanificaTusObjetivos({
  visible,
  alCerrar,
  tituloDeLaSemanaDe,
  acciones,
  hoy,
  etiquetaDelMes,
  alEditarLaSemana,
  alAgendar,
  alPlanificarElMes,
  rocasParaAlarmas,
  hayPlanSemanal,
}: {
  visible: boolean;
  alCerrar: () => void;
  /** El objetivo semanal de cada eje; `null` = sin armar. */
  tituloDeLaSemanaDe: (eje: EjeObjetivo) => string | null;
  /** Todas las acciones agendadas (de los tres ejes): de ellas salen los puntos de la agenda. */
  acciones: readonly RocaDiariaApi[];
  hoy: Date;
  etiquetaDelMes: string | null;
  alEditarLaSemana: () => void;
  alAgendar: () => void;
  alPlanificarElMes: () => void;
  rocasParaAlarmas?: RocaDiariaApi[];
  hayPlanSemanal: boolean;
}) {
  const { user } = useAuth();
  useSystemBackHandler(() => {
    alCerrar();
    return true;
  }, visible);
  const dias = diasDeLaAgenda(hoy, acciones);
  const armadas = EJES.filter(eje => tituloDeLaSemanaDe(eje) !== null).length;
  const indiceDeHoy = dias.findIndex(d => d.esHoy);
  const porVenir = dias.filter((_, i) => i >= indiceDeHoy);
  const diasConAcciones = dias.filter(d => d.tieneAcciones).length;
  const recomendacion = recomendacionDeLaPlanificacion({
    ejesSinSemana: EJES.filter(eje => tituloDeLaSemanaDe(eje) === null),
    diasSinAccionesPorVenir: porVenir.filter(d => !d.tieneAcciones).length,
  });
  const abrirOtra = (abrir: () => void) => () => {
    alCerrar();
    abrir();
  };
  const lunes = fechaDe(dias[0].iso);
  const tira: DiaDeLaTira[] = dias.map((d, i) => {
    const ejes = EJES.filter(eje => acciones.some(a => a.fecha === d.iso && a.eje === eje));
    return {
      iso: d.iso,
      nombre: NOMBRES_DE_LA_TIRA[i],
      numero: d.numero,
      elegido: d.esHoy,
      ejes,
      etiqueta: `${diaYNumero(d.iso)}${d.esHoy ? ', hoy' : ''}: ${ejes.length > 0 ? `acciones en ${ejes.map(e => ETIQUETA_EJE[e]).join(', ')}` : 'sin acciones'}`,
    };
  });
  return (
    <HojaDesdeAbajo visible={visible} alCerrar={alCerrar} titulo="Planificar" tamano="completa" redondeada>
      {/* Un solo scroll: con las filas, los tres ejes y Áureo no siempre cabe. */}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.cuerpo} showsVerticalScrollIndicator={false}>
        <RangoDeFechas texto={rangoDeFechas({ desde: lunes, hasta: fechaDe(dias[6].iso) })} />
        <View accessible accessibilityLabel={`${diasConAcciones} de 7 días con acciones`}>
          <TiraDeDias dias={tira} />
        </View>

        <View>
          <RotuloDeSeccion accessibilityLabel={`Mi semana. ${armadas} de ${EJES.length} semanas armadas`}>Mi semana</RotuloDeSeccion>
          {EJES.map(eje => {
            const titulo = tituloDeLaSemanaDe(eje);
            return (
              <FilaDeHoja
                key={eje}
                pieza={dibujoDeLaAccion(titulo ?? '', eje)}
                titulo={ETIQUETA_EJE[eje]}
                detalle={titulo ?? 'Sin armar'}
                /* Solo la que falta armar lleva a algún lado: el asistente no vuelve a pedir la que ya tiene objetivo. */
                onPress={titulo === null ? abrirOtra(alEditarLaSemana) : undefined}
              />
            );
          })}
        </View>

        <GoldButton label="Editar mi semana" onPress={abrirOtra(alEditarLaSemana)} icon="pencil" textStyle={letra.boton} />

        <View>
          <FilaDeHoja icono="calendarClock" titulo="Mi agenda" onPress={abrirOtra(alAgendar)} />
          <FilaDeHoja
            icono="calendarRange"
            titulo="Plan del mes"
            detalle={etiquetaDelMes}
            onPress={abrirOtra(alPlanificarElMes)}
          />
          {/* La misma fila de siempre (con su hoja y su resumen). Las alarmas se ponen al día aparte, con la hoja cerrada (`PlanDelEje`). */}
          {hayPlanSemanal && user?.id && visible ? <RecordatoriosDeLasAcciones userId={user.id} rocas={rocasParaAlarmas} variante="hoja" sincronizar={false} /> : null}
        </View>

        <TarjetaDeAureo texto={recomendacion} />
      </ScrollView>
    </HojaDesdeAbajo>
  );
}

const NOMBRES_DE_LA_TIRA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function fechaDe(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
}

const estilos = StyleSheet.create({
  cuerpo: { gap: 18, paddingHorizontal: 18, paddingTop: 4, paddingBottom: 28 },
});
