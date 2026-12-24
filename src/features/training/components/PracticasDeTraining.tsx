import { fuentes } from '../../../theme/fuentes';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';

import { ConfirmacionEnLinea } from '../../../components/ConfirmacionEnLinea';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Interruptor } from '../../../components/Interruptor';
import { Presionable } from '../../../components/Presionable';
import { useTheme } from '../../../theme/ThemeContext';
import { space } from '../../../theme/tokens';
import type { HabitItem } from '../../../screens/TrainingScreen';
import { CabeceraConSerifa } from '../../../components/CabeceraConSerifa';
import { IlustracionDeHabito } from '../../habits/components/IlustracionDeHabito';
import { emblemaDeLaDimension } from '../../habits/utils/ilustracionDeHabito';
import type { useRenombreLocal } from '../../habits/hooks/useRenombreDeHabito';
import * as recordatorios from '../../habits/notificaciones/recordatoriosDeHabito';
import { useCategoriasDeHabito } from '../../habits/categorias/hooks/useCategoriasDeHabito';
import { dimensionesDeTraining, subtituloDeLaDimension, type DimensionConfig } from '../data/dimensiones';
import { useOfertaDeRepetirSemana } from '../hooks/useOfertaDeRepetirSemana';
import { dimensionesQueSeDibujan } from '../utils/dimensionesQueSeDibujan';
import { useRepasoSemanal } from '../hooks/useRepasoSemanal';
import { reprogramarLasAlarmasConElServidor } from '../utils/reprogramarLasAlarmas';
import { PRACTICAS_ABIERTAS, PRACTICAS_CERRADAS, alRetroceder, type EstadoDePracticas } from '../utils/navegacionDePracticas';
import { OfertaDeRepetirSemana } from './OfertaDeRepetirSemana';
import type { HabitoCreado } from '../utils/nuevoHabito';
import { PlanificarDimensionModal } from './PlanificarDimensionModal';

/**
 * «Tus prácticas»: el engranaje de Training (spec 014). Es SOLO para planificar: ninguna fila registra, no hay cámara,
 * ni ✓, ni «Subir». Todo lo que antes se veía afuera de Training para organizar el día vive acá:
 *
 * - «Arma tu semana los domingos»;
 * - las cinco dimensiones, con cuántos hábitos de cada una van hoy;
 * - tocar una dimensión abre DIRECTO «Planificar <dimensión>» —la hoja de siempre, con sus grupos, la pausa «Solo hoy»
 *   / «Hasta que yo lo reactive», el editor de cada hábito con «Cambiar nombre» en las dos bebidas, «Crear un hábito»
 *   y los avisos y alarmas por día (specs 008 a 011)—. Cerrarla vuelve acá.
 *
 * Es una pantalla completa con `CabeceraAdmin` (la flecha y el retroceso del sistema suben un nivel por vez:
 * `navegacionDePracticas`). Hasta el 2026-10-30 entre la dimensión y la hoja había un detalle que repetía la lista de
 * hábitos; se quitó (pedido del dueño del 2026-10-31).
 */
export function PracticasDeTraining({
  estado,
  onEstado,
  habits,
  planHabits,
  cargando,
  error,
  onReintentar,
  deshabilitada,
  sinLista,
  userId,
  renombre,
  diaPrograma,
  duracionDias,
  onGuardado,
  onVerDia,
  confirmacion,
  onConfirmacionTerminada,
  scrollProps,
  estiloDelContenido,
}: {
  estado: EstadoDePracticas;
  onEstado: (siguiente: EstadoDePracticas) => void;
  /** Los hábitos con registro de hoy: de ahí sale «N de M hoy». */
  habits: HabitItem[];
  /** El inventario completo: de ahí salen los hábitos de cada dimensión (también los pausados). */
  planHabits: HabitItem[];
  cargando: boolean;
  error: string | null;
  onReintentar: () => void;
  /** El programa todavía no arrancó o no se pudo confirmar: no se ofrece el aviso de los domingos. */
  deshabilitada: boolean;
  /** Sin programa propio o sin confirmar: ni siquiera se listan las dimensiones (como antes en Training). */
  sinLista: boolean;
  userId: string | undefined;
  renombre: ReturnType<typeof useRenombreLocal>;
  /** El día del programa y cuánto dura (`/home`): hasta qué semana deja planificar «Por semana». Opcionales. */
  diaPrograma?: number | null;
  duracionDias?: number | null;
  /** Hubo cambios en Planificar: Training recarga. Con texto, se confirma en línea. */
  onGuardado: (confirmacion?: string) => void;
  /** «Ver en Entrenar» de un hábito recién creado: cierra esto y muestra su primer día (`YYYY-MM-DD`), con su fila resaltada. */
  onVerDia: (iso: string, habito: string) => void;
  confirmacion: { clave: number; texto: string } | null;
  onConfirmacionTerminada: () => void;
  scrollProps: ScrollViewProps;
  estiloDelContenido: StyleProp<ViewStyle>;
}) {
  const { c, t } = useTheme();
  const repaso = useRepasoSemanal(userId);
  /** El hábito que se acaba de crear, mientras siga abierta su dimensión. */
  const [recienCreado, setRecienCreado] = useState<HabitoCreado | null>(null);
  /* Spec 023: las dimensiones son las categorías de la formación de la persona (en el orden de Administración), y una sin hábitos
     que le toquen no se dibuja. `categorias.dimensiones` cambia cuando llegan: esta lista se arma otra vez. */
  const categorias = useCategoriasDeHabito();
  const dimensiones = useMemo(
    () => dimensionesQueSeDibujan(dimensionesDeTraining({ conMisHabitos: planHabits.some(h => h.dimension === 'MIS_HABITOS') }), planHabits),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [planHabits, categorias.dimensiones],
  );

  /* Repetir la semana (spec 028): la oferta vive acá, arriba de las dimensiones, porque repetir toca a los hábitos de TODAS
     (una oferta por dimensión diría lo mismo cinco veces). Tras repetir o deshacer, las alarmas de este teléfono se ponen al
     día con lo que dice el servidor. Solo donde hay lista que planificar: sin programa o sin confirmar, ni se pide. */
  const dimensionDe = useCallback(
    (id: string): string | null => planHabits.find(h => h.habitoId === id)?.dimension ?? null,
    [planHabits],
  );
  const alCambiarLaSemana = useCallback(
    () => (userId ? reprogramarLasAlarmasConElServidor(userId, { dimensionDe }) : Promise.resolve(null)),
    [userId, dimensionDe],
  );
  const oferta = useOfertaDeRepetirSemana(userId, Boolean(userId) && !deshabilitada && !sinLista, alCambiarLaSemana);
  /* Al cerrar la hoja de una dimensión (pudo haberse cambiado esta semana «solo esta semana») la oferta se vuelve a leer. */
  const dimensionAbierta = useRef<string | null>(estado.dimension);
  const recargarOferta = oferta.recargar;
  useEffect(() => {
    if (dimensionAbierta.current && !estado.dimension) void recargarOferta();
    dimensionAbierta.current = estado.dimension;
  }, [estado.dimension, recargarOferta]);

  /* Una dimensión sin hábitos no se lista, pero si ahí se acaba de crear el primero la pantalla no puede cerrarse mientras la lista se vuelve a pedir. */
  const dimension: DimensionConfig | null = dimensiones.find(d => d.key === estado.dimension)
    ?? (recienCreado !== null && recienCreado.dimension === estado.dimension ? dimensionesDeTraining().find(d => d.key === estado.dimension) ?? null : null);
  const volver = () => onEstado(alRetroceder(estado) ?? PRACTICAS_CERRADAS);
  const delaDimension = dimension ? planHabits.filter(h => h.dimension === dimension.key) : [];

  return (
    <View style={{ flex: 1 }}>
      <CabeceraConSerifa titulo="Tus prácticas" onVolver={volver} etiquetaVolver="Volver a Entrenar" />

      <ScrollView {...scrollProps} contentContainerStyle={estiloDelContenido} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {confirmacion ? (
          <View style={{ marginBottom: space.gapLg }}>
            <ConfirmacionEnLinea key={confirmacion.clave} texto={confirmacion.texto} onTerminar={onConfirmacionTerminada} />
          </View>
        ) : null}

        <View style={{ gap: space.gapLg }}>
          {/* Repetir la semana (spec 028). No dibuja nada mientras no se sabe, ni si no hay oferta. */}
          {!cargando && !error && !sinLista && !deshabilitada ? <OfertaDeRepetirSemana uso={oferta} /> : null}

          {cargando ? (
            <Text style={[t.body, { color: c.textSoft }]} accessibilityLiveRegion="polite">
              Actualizando tus hábitos…
            </Text>
          ) : null}
          {!cargando && error ? (
            <View style={{ gap: 4 }}>
              <Text style={[t.body, { color: c.textSoft }]}>{error}</Text>
              <Presionable onPress={onReintentar} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
                <Text style={[t.body, { color: c.goldInk, fontFamily: fuentes.media }]}>Reintentar</Text>
              </Presionable>
            </View>
          ) : null}

          {/* Las dimensiones: filas sin tarjeta, separadas por una línea (mockup `entrenar-nuevo-habito.html`, 2026-12-21). */}
          <View style={[estilos.lista, { borderTopColor: c.divider }]}>
            {!cargando && !error && !sinLista
              ? dimensiones.map(d => {
                  const deLaDimension = habits.filter(h => h.dimension === d.key);
                  // Mismo criterio de siempre (E-118): la prueba entregada en la forma que cada hábito acepta.
                  const cumplidos = deLaDimension.filter(h => h.done || h.hasEvidence).length;
                  return (
                    <Presionable
                      key={d.key}
                      onPress={() => onEstado({ ...PRACTICAS_ABIERTAS, dimension: d.key })}
                      accessibilityRole="button"
                      accessibilityLabel={`${d.nombre}: ${cumplidos} de ${deLaDimension.length} cumplidos hoy`}
                      style={[estilos.dimension, { borderBottomColor: c.divider }]}
                    >
                      <View style={estilos.emblema} accessible={false} importantForAccessibility="no-hide-descendants">
                        <IlustracionDeHabito id={emblemaDeLaDimension(d.key)} ancho={ANCHO_DEL_EMBLEMA} />
                      </View>
                      <View style={{ flex: 1, flexShrink: 1, gap: 4 }}>
                        <Text numberOfLines={2} style={[estilos.nombre, { color: c.textStrong }]}>
                          {d.nombre}
                        </Text>
                        {subtituloDeLaDimension(d) ? <Text style={[estilos.subtitulo, { color: c.textSoft }]}>{subtituloDeLaDimension(d)}</Text> : null}
                        <Text numberOfLines={1} style={[estilos.cuenta, { color: c.goldInk }]}>
                          {cumplidos} de {deLaDimension.length} hoy
                        </Text>
                      </View>
                      <Icon name="chevron" size={TAMANO_ICONO.normal} color={c.chevron} />
                    </Presionable>
                  );
                })
              : null}

            {/* Aviso de los domingos (antes la tarjeta «Arma tu semana los domingos»: misma función, mismo estado). Solo donde puede sonar de verdad. */}
            {!cargando && !error && !sinLista && recordatorios.HAY_RECORDATORIOS_LOCALES && repaso.valor !== null && !deshabilitada ? (
              <View style={estilos.repaso}>
                <Icon name="alarmClock" size={TAMANO_ICONO.grande} color={c.goldInk} />
                <View style={{ flex: 1, flexShrink: 1, gap: 2 }}>
                  <Text style={[estilos.tituloDelDomingo, { color: c.textStrong }]}>Alarma del domingo</Text>
                  <Text style={[estilos.subtitulo, estilos.detalleDelDomingo, { color: c.textSoft }]}>Planificar la semana · 19:00</Text>
                </View>
                <Interruptor
                  valor={repaso.valor}
                  onCambiar={valor => void repaso.alternar(valor)}
                  etiqueta="Alarma del domingo: planificar la semana a las 19:00"
                  verde
                  tamano="mediano"
                />
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {/* La hoja de siempre, abierta directo con la dimensión tocada: hora, días, pausa, recordatorio, cómo suena
          (specs 008 a 011), «Crear un hábito» y, en el editor de las dos bebidas, «Cambiar nombre» (D-127). Cerrarla
          —✕, arrastrar o el atrás del sistema— vuelve a «Tus prácticas». */}
      <PlanificarDimensionModal
        visible={dimension !== null}
        dimension={dimension?.title ?? ''}
        nombreDimension={dimension?.nombre}
        habits={delaDimension}
        renombre={renombre}
        diaPrograma={diaPrograma}
        duracionDias={duracionDias}
        onCerrar={() => {
          setRecienCreado(null);
          onEstado({ ...estado, dimension: null });
        }}
        onGuardado={texto => {
          setRecienCreado(null);
          onEstado({ ...estado, dimension: null });
          onGuardado(texto);
        }}
        recienCreado={recienCreado}
        onHabitoCreado={creado => {
          setRecienCreado(creado);
          // La pantalla sigue abierta, en la dimensión donde quedó el hábito; la lista se relee por detrás.
          onEstado({ ...estado, dimension: creado.dimension });
          onGuardado();
        }}
        onVerEnEntrenar={creado => {
          setRecienCreado(null);
          onVerDia(creado.fecha, creado.habitoId);
        }}
      />
    </View>
  );
}

/** El ancho del emblema de cada dimensión (≈ 85 de alto), como en el mockup. */
const ANCHO_DEL_EMBLEMA = 94;

const estilos = StyleSheet.create({
  lista: { borderTopWidth: 1 },
  repaso: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 78, paddingVertical: 10 },
  dimension: {
    minHeight: 111,
    borderBottomWidth: 1,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  emblema: { width: ANCHO_DEL_EMBLEMA, alignItems: 'center', justifyContent: 'center' },
  // El nombre de la dimensión es el acento con serifa de la fila (titular corto de 26 px; nunca un párrafo).
  nombre: { fontFamily: fuentes.serif, fontSize: 26, lineHeight: 30, letterSpacing: -1.1 },
  subtitulo: { fontFamily: fuentes.regular, fontSize: 13.8, lineHeight: 18, letterSpacing: -0.3 },
  cuenta: { fontFamily: fuentes.seminegrita, fontSize: 14, lineHeight: 19, letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
  tituloDelDomingo: { fontFamily: fuentes.seminegrita, fontSize: 16.5, lineHeight: 21, letterSpacing: -0.4 },
  detalleDelDomingo: { fontSize: 14.3 },
});
