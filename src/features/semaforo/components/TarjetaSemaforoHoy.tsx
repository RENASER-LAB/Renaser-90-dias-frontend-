import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import type { DiaDelSemaforo, SemaforoDeHoy } from '../types/semaforo.types';
import { formatearPorcentaje, palabraDelSemaforo, textoDiasConDatos } from '../utils/lecturaDelSemaforo';
import { coloresDelSemaforo } from '../utils/coloresDelSemaforo';
import { BarritasDeLaSemana } from './BarritasDeLaSemana';
import { MensajeDelSemaforo } from './MensajeDelSemaforo';

/**
 * El semáforo propio en Yo (nació en Hoy; el 2026-10-31 pasó a Yo): color + palabra + porcentaje + días con datos + siete barritas.
 * Nada más (§5: no sobrecargar). Todo lo demás está en el detalle, que se abre al tocarla.
 *
 * Hoy es pestaña protegida (regla 1 de .arnes/AGENTS.md): el dueño autorizó el 2026-09-25 solo ESTA tarjeta (docs/decisiones/hoy.md).
 *
 * > **Ampliada 2026-10-19 (spec 006 del backend, «Mensaje del semáforo con sticker»).** Entre la palabra del
 * > color y las siete barras suma el mensaje del día con el búho (`MensajeDelSemaforo`), solo si el servidor lo
 * > manda (`semaforo.mensaje`); el texto se suma a la etiqueta del lector de pantalla. Nada más cambia: sin
 * > mensaje la tarjeta es la de siempre.
 *
 * NO pide datos: los recibe. El resumen viene de `GET /api/v1/home` (su campo `semaforo`, contrato
 * §4.2), y si ese campo es `null` Hoy ni siquiera la monta. Las barras vienen del detalle
 * (`/me/semaforo`), que es la misma lectura que usa la pantalla de detalle; si todavía no llegó o
 * falló, la tarjeta se muestra sin barras en vez de esperar o de inventarlas.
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
  const { c, t } = useTheme();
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
    (detalle ? ` ${detalle}.` : '') +
    /* El mensaje del día (spec 006) va en la etiqueta: la tarjeta es UN solo control para el lector de
       pantalla y lo que está adentro no se lee por separado. El texto ya viene del servidor con su punto. */
    (semaforo.mensaje ? ` ${semaforo.mensaje.texto}` : '');

  /* Rediseño de Yo (2026-12-14, mockup `aprendiz.html` del dueño): una fila entre dos líneas, sin tarjeta; a la izquierda lo que dice el
     semáforo y al medio los siete días. Los «6 de 7 días con datos» los sigue diciendo la etiqueta y están en el detalle. */
  const { tinta } = coloresDelSemaforo(semaforo.color, c);
  return (
    <Presionable
      onPress={onAbrir}
      accessibilityRole="button"
      accessibilityLabel={dicho}
      style={[estilos.fila, { borderColor: c.divider }]}
    >
      <View style={estilos.cuerpo}>
        <View style={estilos.textos}>
          <Text style={[estilos.titulo, { color: c.textStrong }]}>Tu semáforo</Text>
          <Text style={[t.small, { color: c.textSoft }]}>{semaforo.pausado ? 'En pausa' : 'Últimos 7 días'}</Text>
          <Text style={[estilos.lectura, { color: tinta }]}>
            {palabra}
            {semaforo.porcentaje !== null ? ` · ${formatearPorcentaje(semaforo.porcentaje)}` : ''}
          </Text>
        </View>
        {dias && dias.length > 0 ? <BarritasDeLaSemana dias={dias} /> : null}
        <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.chevron} />
      </View>
      {/* Spec 006: lo que el programa le dice hoy a la persona, con el búho. Con `mensaje: null` no se monta nada. */}
      {semaforo.mensaje ? <MensajeDelSemaforo key={semaforo.mensaje.id} mensaje={semaforo.mensaje} /> : null}
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  fila: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 18, width: '100%' },
  cuerpo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  textos: { flexShrink: 1, minWidth: 0, gap: 2 },
  titulo: { fontFamily: fuentes.seminegrita, fontSize: 16, lineHeight: 21, letterSpacing: -0.4 },
  lectura: { fontFamily: fuentes.seminegrita, fontSize: 15, lineHeight: 21, letterSpacing: -0.3, marginTop: 3 },
});
