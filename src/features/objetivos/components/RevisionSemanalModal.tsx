import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { GoldButton } from '../../../components/GoldButton';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { Presionable } from '../../../components/Presionable';
import { tacto } from '../../../utils/tacto';
import { useTheme } from '../../../theme/ThemeContext';
import type { CierreRocaSemanal, EjeObjetivo, RocaSemanalApi } from '../types/objetivos.types';
import { ETIQUETA_EJE } from '../types/objetivos.types';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { PIEZAS_DE_NAVIDAD, PIEZAS_DE_PLAN } from '../arte/dibujosDePlan';
import { letra, usarNavidad } from './hojas/estiloDeHoja';
import { RangoDeFechas } from './hojas/PiezasDeHoja';

/**
 * Cerrar la semana de un eje: la mitad que casi siempre se saltea.
 *
 * Planificar sin revisar es escribir una lista de deseos cada domingo. El backend obliga a los tres
 * campos (`CerrarSemanaRequest`) justamente por eso: una autoevaluación sin bloqueo ni corrección
 * es un número que no enseña nada.
 *
 * A diferencia de planificar, cerrar **no tiene ventana horaria**: se revisa cuando la persona
 * pueda sentarse a hacerlo.
 *
 * Mockup del 2026-12-22 («Cierre de semana»): las dos preguntas traen respuestas de un toque, que solo escriben el texto del campo; lo
 * que viaja al servidor es lo mismo de siempre y los tres siguen siendo obligatorios.
 */

const AUTOEVALUACION_MAXIMA = 10;
/** Desde este ancho los diez números caben en una fila con 44 de toque; más angosto van cinco y cinco. */
const ANCHO_PARA_UNA_FILA = 360;
export const RESPUESTAS_DE_LO_QUE_FRENO = ['Tiempo', 'Cansancio', 'Distracciones', 'Nada'] as const;
export const RESPUESTAS_DE_LO_QUE_HARAS = ['Empezar antes', 'Hacer menos', 'Seguir igual'] as const;

interface RevisionSemanalModalProps {
  visible: boolean;
  eje: EjeObjetivo | null;
  roca: RocaSemanalApi | null;
  guardando: boolean;
  onGuardar: (cierre: CierreRocaSemanal) => void;
  onCerrar: () => void;
  /** La hoja ya se fue del todo. */
  alTerminarDeCerrar?: () => void;
  /** «21 a 27 de diciembre»: la semana que se cierra. Sin dato no se dibuja. */
  rango?: string | null;
  /** Las acciones de la semana en este eje. Sin dato (o sin acciones) solo se dice el eje. */
  avance?: { hechas: number; total: number } | null;
}

export function RevisionSemanalModal({
  visible,
  eje,
  roca,
  guardando,
  onGuardar,
  onCerrar,
  alTerminarDeCerrar,
  rango = null,
  avance = null,
}: RevisionSemanalModalProps) {
  const { c } = useTheme();
  const navidad = usarNavidad();
  const { width } = useWindowDimensions();
  const [autoevaluacion, setAutoevaluacion] = useState<number | null>(null);
  const [bloqueo, setBloqueo] = useState('');
  const [correccion, setCorreccion] = useState('');

  // Al reabrir sobre otra roca hay que partir en limpio: dejar la revisión del eje anterior sería
  // ofrecerle a la persona firmar un texto que no escribió para esta semana.
  useEffect(() => {
    if (!visible) return;
    setAutoevaluacion(roca?.autoevaluacionFin ?? null);
    setBloqueo(roca?.bloqueoPrincipal ?? '');
    setCorreccion(roca?.correccion ?? '');
  }, [visible, roca]);

  const listo = autoevaluacion != null && bloqueo.trim() !== '' && correccion.trim() !== '';

  const elegir = (valor: number) => {
    if (valor !== autoevaluacion) tacto.seleccion();
    setAutoevaluacion(valor);
  };

  const porFila = width >= ANCHO_PARA_UNA_FILA ? AUTOEVALUACION_MAXIMA : AUTOEVALUACION_MAXIMA / 2;
  const filas = Array.from({ length: AUTOEVALUACION_MAXIMA / porFila }, (_, f) => Array.from({ length: porFila }, (_, i) => f * porFila + i + 1));
  const nombreDelEje = eje ? ETIQUETA_EJE[eje] : null;
  const detalle = [avance && avance.total > 0 ? `${avance.hechas} de ${avance.total} ${avance.total === 1 ? 'acción' : 'acciones'}` : null, nombreDelEje, roca?.autoevaluacionInicio != null ? `Empezaste en ${roca.autoevaluacionInicio}` : null]
    .filter(Boolean)
    .join(' · ');

  const pregunta = (titulo: string, respuestas: readonly string[], valor: string, alCambiar: (v: string) => void) => (
    <View style={estilos.bloque}>
      <Text style={[letra.seccion, { color: c.textStrong }]}>{titulo}</Text>
      <View style={estilos.fichas}>
        {respuestas.map(respuesta => {
          const elegida = valor.trim() === respuesta;
          return (
            <Presionable
              key={respuesta}
              onPress={() => {
                tacto.seleccion();
                alCambiar(elegida ? '' : respuesta);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: elegida }}
              accessibilityLabel={respuesta}
              style={[estilos.ficha, { backgroundColor: elegida ? c.goldWash : c.discoNeutro, borderColor: elegida ? c.gold : 'transparent' }]}
            >
              <Text style={[letra.fila, { fontSize: 14, color: elegida ? c.goldInk : c.textStrong }]}>{respuesta}</Text>
            </Presionable>
          );
        })}
      </View>
      <View style={[estilos.campoConLapiz, { borderBottomColor: c.divider }]}>
        <Icon name="pencil" size={TAMANO_ICONO.chico} color={c.goldInk} />
        <TextInput
          value={valor}
          onChangeText={alCambiar}
          multiline
          placeholder="Escribir otra respuesta"
          placeholderTextColor={c.textSoft}
          accessibilityLabel={titulo}
          style={[estilos.entrada, { color: c.textStrong }]}
        />
      </View>
    </View>
  );

  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={onCerrar}
      alTerminarDeCerrar={alTerminarDeCerrar}
      titulo="Cierre de semana"
      tamano="completa"
      redondeada
    >
      <ScrollView contentContainerStyle={estilos.cuerpo} keyboardShouldPersistTaps="handled">
        {rango ? <RangoDeFechas texto={rango} /> : null}
        {!!roca && (
          <View style={estilos.semana}>
            <Image source={navidad ? PIEZAS_DE_NAVIDAD.regalo : PIEZAS_DE_PLAN.trofeo} style={estilos.dibujo} resizeMode="contain" accessible={false} />
            {/* El objetivo entero, en el cuerpo: puede ser largo. */}
            <View style={estilos.textosDeLaSemana}>
              <Text style={[letra.grande, { fontSize: 19, lineHeight: 25, color: c.textStrong }]}>{roca.titulo}</Text>
              {detalle ? <Text style={[letra.detalle, { color: c.textSoft }]}>{detalle}</Text> : null}
            </View>
          </View>
        )}

        <View style={estilos.bloque}>
          <Text style={[letra.seccion, { color: c.textStrong }]}>¿Cómo te fue?</Text>
          <View style={estilos.escala} accessibilityRole="radiogroup" accessibilityLabel="¿Cómo te fue, del 1 al 10?">
            {filas.map(fila => (
              <View key={fila[0]} style={estilos.filaDeEscala}>
                {fila.map(valor => {
                  const elegido = autoevaluacion === valor;
                  return (
                    <Presionable
                      key={valor}
                      onPress={() => elegir(valor)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: elegido }}
                      accessibilityLabel={`${valor}`}
                      contenedorStyle={estilos.columnaDeEscala}
                      style={[estilos.puntoEscala, elegido && { backgroundColor: c.gold }]}
                    >
                      <Text style={[letra.fila, { color: elegido ? c.onGold : c.textStrong }]}>{valor}</Text>
                    </Presionable>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {pregunta('¿Qué te frenó?', RESPUESTAS_DE_LO_QUE_FRENO, bloqueo, setBloqueo)}
        {pregunta('¿Qué harás la próxima semana?', RESPUESTAS_DE_LO_QUE_HARAS, correccion, setCorreccion)}
        <GoldButton
          label={guardando ? 'Guardando…' : 'Cerrar mi semana'}
          onPress={() => autoevaluacion != null && onGuardar({
            autoevaluacionFin: autoevaluacion,
            bloqueoPrincipal: bloqueo.trim(),
            correccion: correccion.trim(),
          })}
          disabled={!listo || guardando}
          icon="check"
          textStyle={letra.boton}
        />
      </ScrollView>
    </HojaDesdeAbajo>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 16, gap: 22 },
  semana: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dibujo: { width: 56, height: 56 },
  textosDeLaSemana: { flex: 1, minWidth: 0, gap: 4 },
  bloque: { gap: 10 },
  escala: { gap: 8 },
  filaDeEscala: { flexDirection: 'row', gap: 2 },
  columnaDeEscala: { flex: 1 },
  puntoEscala: { height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  fichas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ficha: { minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center' },
  campoConLapiz: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, paddingHorizontal: 4 },
  entrada: { flex: 1, minHeight: 48, paddingVertical: 10, fontSize: 15, fontFamily: letra.texto.fontFamily },
});
