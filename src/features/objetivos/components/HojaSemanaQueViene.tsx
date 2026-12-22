import React, { useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { GoldButton } from '../../../components/GoldButton';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { useSystemBackHandler } from '../../../hooks/useSystemBackHandler';
import { useTheme } from '../../../theme/ThemeContext';
import type { EjeObjetivo } from '../types/objetivos.types';
import { ETIQUETA_EJE } from '../types/objetivos.types';
import { fechasDeLaSemanaDelPrograma, sumarDias } from '../utils/mesDelPrograma';
import { SEMANAL_ABRE_HORA_DOMINGO, SEMANAL_CIERRA_HORA_LUNES } from '../utils/ventanasDePlanificacion';
import { letra } from './hojas/estiloDeHoja';
import { FilaDeHoja, FranjaDeHoja, RotuloDeSeccion, TiraDeDias, type DiaDeLaTira } from './hojas/PiezasDeHoja';

/**
 * «La semana que viene» (mockup del 2026-12-22), la hoja de la fila de la semana siguiente en «Lo que viene». No pide nada nuevo: las
 * fechas salen del día del programa y los plazos son la ventana semanal de siempre (`VentanaPlanificacionSemanal` del servidor, repetida
 * en `ventanasDePlanificacion`): se arma el domingo desde las 12:00 y se corrige hasta el lunes a las 9:00.
 */

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;
const NOMBRES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const NOMBRES_LARGOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function HojaSemanaQueViene({
  visible,
  alCerrar,
  numeroSemana,
  diaPrograma,
  duracionDias,
  eje,
  meta,
  alVerLaMeta,
  alVerMiMes,
  alArmar,
  hoy = new Date(),
}: {
  visible: boolean;
  alCerrar: () => void;
  /** La semana que viene (no la de ahora). */
  numeroSemana: number;
  diaPrograma: number;
  duracionDias?: number | null;
  eje: EjeObjetivo;
  /** El objetivo grande del eje; sin él no hay fila. */
  meta: string | null;
  alVerLaMeta?: () => void;
  alVerMiMes: () => void;
  /** Solo el domingo y sin armar: el botón arma la semana en vez de llevar al mes. */
  alArmar?: () => void;
  /** Solo para probar. */
  hoy?: Date;
}) {
  const { c } = useTheme();
  /* Lo siguiente se abre cuando esta hoja ya se fue: dos `Modal` a la vez se pelean por la pantalla. */
  const alIrse = useRef<(() => void) | null>(null);
  const irA = (abrir: () => void) => () => {
    alIrse.current = abrir;
    alCerrar();
  };
  useSystemBackHandler(() => {
    alCerrar();
    return true;
  }, visible);

  const fechas = fechasDeLaSemanaDelPrograma(numeroSemana, diaPrograma, hoy, duracionDias);
  const dias: DiaDeLaTira[] = [];
  if (fechas) {
    for (let f = fechas.desde; f.getTime() <= fechas.hasta.getTime(); f = sumarDias(f, 1)) {
      const i = (f.getDay() + 6) % 7;
      dias.push({ iso: f.toDateString(), nombre: NOMBRES[i], numero: f.getDate(), etiqueta: `${NOMBRES_LARGOS[i]} ${f.getDate()}` });
    }
  }
  const corta = (f: Date) => `${f.getDate()} ${MESES[f.getMonth()]}`;
  const domingo = fechas ? sumarDias(fechas.desde, -1) : null;

  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={alCerrar}
      alTerminarDeCerrar={() => {
        const abrir = alIrse.current;
        alIrse.current = null;
        abrir?.();
      }}
      titulo={`Semana ${numeroSemana}`}
      tamano="completa"
      redondeada
      pie={
        alArmar ? (
          <GoldButton label="Armar mi semana" onPress={irA(alArmar)} icon="arrow" textStyle={letra.boton} />
        ) : (
          <GoldButton label="Ver mi mes" onPress={irA(alVerMiMes)} icon="arrow" textStyle={letra.boton} />
        )
      }
    >
      <ScrollView contentContainerStyle={estilos.cuerpo} showsVerticalScrollIndicator={false}>
        <FranjaDeHoja
          escena="semana-que-viene"
          rotulo={ETIQUETA_EJE[eje]}
          titulo={fechas ? `${corta(fechas.desde)} al ${corta(fechas.hasta)}` : `Semana ${numeroSemana}`}
        />
        {dias.length > 0 ? <TiraDeDias dias={dias} /> : null}
        {meta ? <FilaDeHoja pieza="meta" titulo="Tu meta" detalle={meta} onPress={alVerLaMeta ? irA(alVerLaMeta) : undefined} /> : null}
        {fechas && domingo ? (
          <View>
            <RotuloDeSeccion>Cuándo planificar</RotuloDeSeccion>
            <FilaDeHoja
              pieza="semana"
              titulo={`Domingo ${domingo.getDate()}`}
              detalle="Arma tu semana"
              sinLinea
              derecha={<Text style={[letra.fila, { color: c.goldInk }]}>{`${SEMANAL_ABRE_HORA_DOMINGO}:00`}</Text>}
              accessibilityLabel={`Domingo ${domingo.getDate()} desde las ${SEMANAL_ABRE_HORA_DOMINGO}:00, arma tu semana`}
            />
            <FilaDeHoja
              pieza="despertador"
              titulo={`Lunes ${fechas.desde.getDate()}`}
              detalle="Fin del plazo para editar"
              sinLinea
              derecha={<Text style={[letra.fila, { color: c.goldInk }]}>{`0${SEMANAL_CIERRA_HORA_LUNES}:00`}</Text>}
              accessibilityLabel={`Lunes ${fechas.desde.getDate()} a las ${SEMANAL_CIERRA_HORA_LUNES}:00, fin del plazo para editar`}
            />
          </View>
        ) : null}
      </ScrollView>
    </HojaDesdeAbajo>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { gap: 16, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 24 },
});
