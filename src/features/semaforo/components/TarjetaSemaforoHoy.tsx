import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import type { DiaDelSemaforo, SemaforoDeHoy } from '../types/semaforo.types';
import { formatearPorcentaje, palabraDelSemaforo, textoDiasConDatos } from '../utils/lecturaDelSemaforo';
import { coloresDelSemaforo } from '../utils/coloresDelSemaforo';
import { AroDelDia } from './AroDelDia';

/**
 * El semáforo propio en Yo (nació en Hoy; el 2026-10-31 pasó a Yo). Spec 063 FR-012, mockup «Pasos»: «Tu semáforo», el porcentaje con su
 * color y SIEMPRE su palabra, «›», y siete aros (uno por día, tan cerrado como lo cumplido). Todo lo demás está en el detalle, que se abre
 * al tocarla: los días con datos, los desgloses y el mensaje del día (spec 006).
 *
 * NO pide datos: los recibe. El resumen viene de `GET /api/v1/home` (su campo `semaforo`); los aros, de `semaforo.dias` o de
 * `/me/semaforo`, la misma lectura que usa el detalle. Si todavía no llegaron, la fila se muestra sin aros en vez de inventarlos.
 */
export function TarjetaSemaforoHoy({
  semaforo,
  dias,
  onAbrir,
}: {
  semaforo: SemaforoDeHoy;
  dias: readonly DiaDelSemaforo[] | null;
  onAbrir: () => void;
}) {
  const { c } = useTheme();
  const palabra = palabraDelSemaforo(semaforo.color, semaforo.etiqueta);

  const detalle = [
    semaforo.pausado ? 'En pausa' : null,
    semaforo.diasConDatos !== null ? textoDiasConDatos(semaforo.diasConDatos) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const dicho =
    `Abrir tu semáforo de los últimos 7 días. ${palabra}` +
    (semaforo.porcentaje !== null ? `, ${formatearPorcentaje(semaforo.porcentaje)}.` : '.') +
    (detalle ? ` ${detalle}.` : '');

  const { tinta, relleno } = coloresDelSemaforo(semaforo.color, c);
  return (
    <Presionable onPress={onAbrir} accessibilityRole="button" accessibilityLabel={dicho} style={[estilos.bloque, { borderColor: c.divider }]}>
      <View style={estilos.cabecera}>
        <Text style={[estilos.titulo, { color: c.textStrong }]}>Tu semáforo</Text>
        <View style={estilos.lectura}>
          {semaforo.porcentaje !== null ? (
            <Text style={[estilos.cifra, { color: c.textStrong }]}>{formatearPorcentaje(semaforo.porcentaje)}</Text>
          ) : null}
          <View
            style={[
              estilos.punto,
              semaforo.color === 'SIN_DATOS' ? { borderWidth: 2, borderColor: relleno } : { backgroundColor: relleno },
            ]}
          />
          <Text style={[estilos.palabra, { color: tinta }]}>{semaforo.pausado ? `${palabra} · En pausa` : palabra}</Text>
          <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.textSoft} />
        </View>
      </View>
      {dias && dias.length > 0 ? (
        <View style={estilos.aros}>
          {dias.map(dia => (
            <AroDelDia key={dia.fecha} dia={dia} />
          ))}
        </View>
      ) : null}
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  bloque: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 17, width: '100%', gap: 16 },
  cabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 19.5, lineHeight: 24, letterSpacing: -0.7 },
  lectura: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1, marginLeft: 'auto' },
  cifra: { fontFamily: fuentes.negrita, fontSize: 18, lineHeight: 22, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  punto: { width: 9, height: 9, borderRadius: 5 },
  palabra: { fontFamily: fuentes.seminegrita, fontSize: 12, lineHeight: 16, flexShrink: 1 },
  aros: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
});
