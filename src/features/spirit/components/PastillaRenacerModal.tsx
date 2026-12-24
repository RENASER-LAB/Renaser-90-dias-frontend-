import { fuentes } from '../../../theme/fuentes';
import { claveDelAudio, fuenteDelAudio, prepararAudio } from '../../sinRed/audiosDelDia';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldButton } from '../../../components/GoldButton';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { useTheme } from '../../../theme/ThemeContext';
import { useFormacionDeLaSesion } from '../../formaciones/context/FormacionContext';
import { RESPUESTA_MAX_LENGTH, RESPUESTA_MIN_LENGTH } from '../api/spiritApi';
import { preguntasDelDia } from '../data/preguntasPastilla';
import { borradorEspiritu, type BorradorEspiritu } from '../storage/borradorEspiritu';
import type { AudioGuiado } from '../types/audioGuiado';
import { ErrorDeCarga } from '../../sinRed/components/ErrorDeCarga';

/**
 * "Pastilla Renacer": escuchá el audio de hoy y contestá. Sale desde abajo, como pidió el dueño
 * del producto.
 *
 * Las reglas que gobiernan este componente, y por qué:
 *
 * 1. **El audio empieza a cargar antes de que se abra el modal.** Este componente se monta con
 *    Training (solo cambia `visible`), y `useAudioPlayer(fuente)` arranca a preparar el audio en
 *    cuanto la URL existe — no se espera a que la persona toque play, ni siquiera a que abra el
 *    modal. Con la URL ya en mano, el único costo que queda para el requisito de "menos de 3
 *    segundos" es la descarga del propio mp3. Ver la nota de rendimiento más abajo.
 * 2. **Cerrar nunca pierde nada.** Salir por la ✕, por el fondo o por el gesto lateral del
 *    sistema guarda el borrador — el texto escrito, en qué pregunta iba, y qué preguntas le
 *    tocaron — y lo repone al volver a abrir. Es el pedido literal: *"que también guarde por
 *    error dónde te quedaste si te sales del modal"*.
 * 3. **Nada se marca completado de forma optimista.** El hábito queda cerrado cuando el POST
 *    responde OK; ahí recién Training recarga. Si el envío falla, el modal sigue abierto con todo
 *    lo escrito.
 * 4. **Ya entregado = solo lectura.** Si el día ya está `submitted`, se muestra lo que escribió y
 *    el audio para volver a escucharlo, sin formulario.
 *
 * **Hoja desde abajo (rediseño de Training, 2026-10-05).** Era una hoja hecha a mano (agarradera
 * decorativa, ✕ de 17 y «PASTILLA RENASER» en versalitas). Ahora es la `HojaDesdeAbajo` grande de
 * la app: se arrastra para cerrarla —y cerrar guarda el borrador, como siempre—, «Anterior» y
 * «Registrar» van fijos abajo y la pregunta en tipo oración. El atrás de Android lo cablea la hoja.
 *
 * ## Nota de rendimiento (requisito: que suene en menos de 3 segundos)
 *
 * Se reproduce **en streaming progresivo** (`downloadFirst: false`, el default de `expo-audio`):
 * el reproductor empieza a sonar con los primeros bloques en vez de esperar el archivo entero. Es
 * la diferencia entre ~1 segundo y ~20: los audios del catálogo pesan entre 3 y 11 MB, y bajar 11
 * MB completos con datos móviles no entra en ningún presupuesto de 3 segundos —
 * `downloadFirst: true` sería justo la opción equivocada acá.
 *
 * Ese prefetch no baja el archivo entero: en streaming el reproductor solo llena su búfer de
 * adelanto (cientos de KB, no 11 MB), así que abrir Training sin tocar la Pastilla no se come los
 * datos de nadie.
 *
 * Lo que queda fuera del alcance de este archivo y hace falta para *garantizar* el número: que los
 * mp3 estén servidos por un CDN cercano.
 *
 * > **Corregido el 2026-09-22.** Acá decía que `audios_espiritu.ruta_storage` estaba en NULL en
 * > las 43 filas y que por eso `audioUrl` llegaba `null` y se mostraba el aviso de "audio en
 * > preparación". Ya no: las 45 filas tienen ruta (`contenido/pastilla-renacer/dia-NN.mp3`), y el
 * > backend las firma con `AlmacenamientoPort.firmarLectura`. **Ojo con el entorno local:** sin
 * > `STORAGE_PROVEEDOR=s3` corre `NoOpAlmacenamientoAdapter`, que devuelve
 * > `about:blank#pendiente-s3/<ruta>` — una URL **no nula** que ningún reproductor puede abrir.
 * > O sea que `hayAudio` da `true`, sale el reproductor, y se queda en `cargando…` para siempre.
 * > Eso no es un bug de este componente: es el backend sin credenciales de AWS.
 */

interface PastillaRenacerModalProps {
  visible: boolean;
  /** Id de la persona logueada: el borrador se guarda por usuario y por día. */
  userId: string;
  /**
   * El audio a escuchar y responder. `null` mientras carga.
   *
   * > **Generalizado el 2026-09-22.** Acá iba `dia: SpiritDayApi`, lo que ataba este modal a la
   * > Pastilla diaria y a su máquina de estados. La Audioterapia Semanal necesita el mismo flujo
   * > —escuchar y contestar las dos preguntas de D-97— sin tener `state` ni `unlockedAt`. Cada
   * > origen arma su {@link AudioGuiado} con su adaptador; este modal ya no sabe de cuál viene.
   */
  audio: AudioGuiado | null;
  /** Qué se lee cuando no hay audio (`motivoSinPastilla`). */
  motivoSinAudio: string;
  cargando: boolean;
  /** Falla al leer el estado de Espíritu — distinta de una falla al entregar. */
  error: string | null;
  enviando: boolean;
  errorEnvio: string | null;
  /** Solo se llama con un texto que ya pasó la validación de largo. */
  onEntregar: (texto: string) => void;
  onCerrar: () => void;
}

export function PastillaRenacerModal({
  visible,
  userId,
  audio,
  motivoSinAudio,
  cargando,
  error,
  enviando,
  errorEnvio,
  onEntregar,
  onCerrar,
}: PastillaRenacerModalProps) {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  const { formacion } = useFormacionDeLaSesion();
  // Identidad por formación: nunca «90 días» escrito. Sin formación cargada, la marca.
  const artista = formacion?.activa?.nombre ?? 'Renaser';

  const yaEntregado = audio?.yaEntregado ?? false;
  // Spec 048 (FR-017): el audio bajado al teléfono si ya está (se escucha sin señal); si no, por internet, y se baja para la próxima.
  const claveAudio = audio ? claveDelAudio(audio.rotulo, audio.claveBorrador) : null;
  const fuente = claveAudio ? fuenteDelAudio(claveAudio, audio?.audioUrl ?? null) : null;
  useEffect(() => {
    if (claveAudio && audio?.audioUrl) void prepararAudio(claveAudio, audio.audioUrl);
  }, [claveAudio, audio?.audioUrl]);

  // ─── Reproductor ────────────────────────────────────────────────────────────────────────────
  // Crear el player con la fuente ya puesta es lo que dispara la carga. `null` es una fuente
  // válida para expo-audio: si el día todavía no tiene archivo, el player existe pero no carga
  // nada, y no hay que ramificar el árbol de hooks (que no se puede: los hooks no van dentro de
  // un `if`).
  const player = useAudioPlayer(fuente, { updateInterval: 250 });
  const estadoAudio = useAudioPlayerStatus(player);

  useEffect(() => {
    // Que se escuche aunque el teléfono esté en silencio (iOS) y que no se corte al bloquear la
    // pantalla: es un audio de 5-10 minutos que la persona escucha con el teléfono en el bolsillo.
    // `doNotMix` es obligatorio para los controles de la pantalla bloqueada (issue #254).
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  }, []);

  // Issue #254 (Apple, norma 2.5.4): la app declara audio en segundo plano, así que la Pastilla se
  // comporta como un reproductor de música: mientras suena, la pantalla bloqueada, el Centro de
  // control de iOS y la notificación de medios de Android muestran el título con reproducir/pausa
  // y la barra. Se activa al sonar y se limpia al cerrar el modal o desmontar.
  const tituloDelAudio = audio?.titulo ?? audio?.rotulo ?? null;
  const albumDelAudio = audio ? `${audio.rotulo} · ${audio.subtitulo}` : null;
  const sonando = estadoAudio.playing;
  useEffect(() => {
    if (!visible || !sonando || !tituloDelAudio) return;
    player.setActiveForLockScreen(
      true,
      { title: tituloDelAudio, artist: artista, albumTitle: albumDelAudio ?? undefined },
      { showSeekBackward: true, showSeekForward: true },
    );
  }, [visible, sonando, tituloDelAudio, albumDelAudio, artista, player]);

  useEffect(() => {
    if (!visible) player.clearLockScreenControls();
  }, [visible, player]);

  useEffect(() => {
    return () => {
      try {
        player.clearLockScreenControls();
      } catch {
        // El reproductor ya se liberó con el desmontaje: no hay nada que limpiar.
      }
    };
  }, [player]);

  // Al cerrar el modal el audio se pausa. Que siga sonando sobre Training sin control visible
  // sería peor que cortarlo.
  useEffect(() => {
    if (!visible && estadoAudio.playing) {
      player.pause();
    }
  }, [visible, estadoAudio.playing, player]);

  const alternarReproduccion = useCallback(() => {
    if (estadoAudio.playing) {
      player.pause();
    } else {
      player.play();
    }
  }, [estadoAudio.playing, player]);

  // ─── Preguntas y respuestas ─────────────────────────────────────────────────────────────────
  const [preguntas, setPreguntas] = useState<string[]>([]);
  const [respuestas, setRespuestas] = useState<string[]>([]);
  const [indice, setIndice] = useState(0);
  const [intentoDeEnvio, setIntentoDeEnvio] = useState(false);
  const [borradorListo, setBorradorListo] = useState(false);
  // Evita guardar el borrador con el estado vacío del primer render, antes de haber leído el que
  // ya estaba guardado — eso lo pisaría con nada.
  const hidratado = useRef(false);

  useEffect(() => {
    if (!visible || !audio) return;
    let cancelado = false;
    hidratado.current = false;
    setBorradorListo(false);

    void (async () => {
      const guardado: BorradorEspiritu | null = yaEntregado
        ? null
        : await borradorEspiritu.leer(userId, audio.claveBorrador);
      if (cancelado) return;

      if (guardado) {
        // Se reponen TAMBIÉN las preguntas, no solo el texto: volver y encontrar otras preguntas
        // que las que estaba contestando haría inútil el borrador.
        setPreguntas(guardado.preguntas);
        setRespuestas(guardado.respuestas);
        setIndice(Math.min(guardado.indiceActual, guardado.preguntas.length - 1));
      } else {
        const delDia = preguntasDelDia();
        setPreguntas(delDia.preguntas);
        setRespuestas(delDia.preguntas.map(() => ''));
        setIndice(0);
      }
      setIntentoDeEnvio(false);
      hidratado.current = true;
      setBorradorListo(true);
    })();

    return () => {
      cancelado = true;
    };
  }, [visible, audio, userId, yaEntregado]);

  // Guardado del borrador: en cada cambio, con un respiro de medio segundo para no escribir en
  // disco en cada tecla. Mismo criterio que el borrador de la Ficha Inicial.
  useEffect(() => {
    if (!visible || !audio || yaEntregado || !hidratado.current) return;
    const temporizador = setTimeout(() => {
      void borradorEspiritu.guardar(userId, audio.claveBorrador, {
        preguntas,
        respuestas,
        indiceActual: indice,
      });
    }, 500);
    return () => clearTimeout(temporizador);
  }, [visible, audio, userId, yaEntregado, preguntas, respuestas, indice]);

  const cerrar = useCallback(() => {
    // El guardado con respiro puede no haber llegado a correr si cierra rápido: se fuerza uno
    // último, sincrónico con el cierre. Es exactamente el caso que el dueño pidió cubrir.
    if (audio && !yaEntregado && hidratado.current) {
      void borradorEspiritu.guardar(userId, audio.claveBorrador, {
        preguntas,
        respuestas,
        indiceActual: indice,
      });
    }
    onCerrar();
  }, [audio, yaEntregado, userId, preguntas, respuestas, indice, onCerrar]);

  /*
   * Gesto lateral del sistema / botón atrás: cierra la hoja, nunca la app (regla §6 de .arnes/AGENTS.md). Lo cablea
   * `HojaDesdeAbajo` (el atrás de Android cierra su `Modal`) por el mismo camino que la ✕, el fondo
   * y el arrastre: `cerrar`, que guarda el borrador.
   */

  const cambiarRespuesta = useCallback((texto: string) => {
    setRespuestas(previas => {
      const copia = [...previas];
      copia[indice] = texto;
      return copia;
    });
  }, [indice]);

  const esUltima = indice === preguntas.length - 1;
  const actual = respuestas[indice] ?? '';
  const largoActual = actual.trim().length;
  const actualMuyCorta = largoActual < RESPUESTA_MIN_LENGTH;

  /**
   * Lo que se manda al backend. Con una sola pregunta va el texto tal cual; con varias, cada
   * pregunta con su respuesta debajo — el campo del servidor es un texto libre
   * (`registros_espiritu.resumen_texto`), así que el formato lo decide esta pantalla y tiene que
   * ser legible para el mentor que después lo lee.
   */
  const textoAEntregar = useMemo(() => {
    if (preguntas.length === 1) return respuestas[0]?.trim() ?? '';
    return preguntas.map((p, i) => `${p}\n${respuestas[i]?.trim() ?? ''}`).join('\n\n');
  }, [preguntas, respuestas]);

  const todasCompletas = respuestas.every(r => r.trim().length >= RESPUESTA_MIN_LENGTH);

  const avanzar = useCallback(() => {
    setIntentoDeEnvio(true);
    if (actualMuyCorta) return;
    if (!esUltima) {
      setIntentoDeEnvio(false);
      setIndice(i => i + 1);
      return;
    }
    if (!todasCompletas || !audio) return;
    onEntregar(textoAEntregar);
  }, [actualMuyCorta, esUltima, todasCompletas, audio, onEntregar, textoAEntregar]);

  const enFormulario = !cargando && !error && Boolean(audio) && !yaEntregado && borradorListo;

  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={cerrar}
      titulo={audio?.titulo ?? 'Tu audio de hoy'}
      subtitulo={audio ? `${audio.rotulo} · ${audio.subtitulo}` : 'Pastilla Renaser'}
      etiquetaCerrar="Cerrar el audio"
      tamano="grande"
      pie={
        enFormulario ? (
          <View style={styles.acciones}>
            {indice > 0 ? (
              <GoldButton
                label="Anterior"
                variant="outline"
                onPress={() => {
                  setIntentoDeEnvio(false);
                  setIndice(i => i - 1);
                }}
                textStyle={TEXTO_DE_BOTON}
                style={styles.botonSecundario}
              />
            ) : null}
            <GoldButton
              label={esUltima ? 'Registrar' : 'Siguiente'}
              loading={enviando}
              onPress={avanzar}
              textStyle={TEXTO_DE_BOTON}
              style={styles.botonPrincipal}
            />
          </View>
        ) : undefined
      }
    >
      {/* UN SOLO scroll en toda la hoja (regla §2 de .arnes/AGENTS.md): el reproductor y el formulario van
          dentro del mismo contenedor, sin scroll anidado. */}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={[styles.contenido, { paddingBottom: enFormulario ? 12 : Math.max(insets.bottom, 12) + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {cargando ? (
          <View style={styles.centrado}>
            <ActivityIndicator color={c.goldInk} />
          </View>
        ) : error ? (
          <ErrorDeCarga mensaje={error} style={t.body} />
        ) : !audio ? (
          <Text style={[t.body, { color: c.textSoft }]}>
            {motivoSinAudio}
          </Text>
        ) : (
          <>
            <Reproductor
              hayAudio={Boolean(fuente)}
              reproduciendo={estadoAudio.playing}
              cargandoAudio={!estadoAudio.isLoaded || estadoAudio.isBuffering}
              posicion={estadoAudio.currentTime}
              duracion={estadoAudio.duration}
              onAlternar={alternarReproduccion}
            />

            {yaEntregado ? (
              <View style={styles.bloque}>
                <View style={styles.filaHecho}>
                  <Icon name="checkCircle" size={TAMANO_ICONO.normal} color={c.success} />
                  <Text style={[t.body, { color: c.success, fontFamily: fuentes.media }]}>
                    Registrado. Ya contestaste este audio.
                  </Text>
                </View>
                <Text style={[t.body, { color: c.text, marginTop: 12 }]}>
                  {audio.resumenEntregado}
                </Text>
              </View>
            ) : !borradorListo ? (
              <View style={styles.centrado}>
                <ActivityIndicator color={c.goldInk} />
              </View>
            ) : (
              <View style={styles.bloque}>
                {preguntas.length > 1 ? (
                  <Text style={[t.small, styles.cuenta, { color: c.textSoft }]}>
                    Pregunta {indice + 1} de {preguntas.length}
                  </Text>
                ) : null}
                <Text style={[t.body, { color: c.textStrong, fontSize: 17, lineHeight: 24, marginBottom: 10 }]}>
                  {preguntas[indice]}
                </Text>

                <TextInput
                  value={actual}
                  onChangeText={cambiarRespuesta}
                  multiline
                  maxLength={RESPUESTA_MAX_LENGTH}
                  textAlignVertical="top"
                  placeholder="Escribe lo que te dejó este audio…"
                  placeholderTextColor={c.textSoft}
                  accessibilityLabel={preguntas[indice]}
                  style={[
                    styles.campo,
                    t.body,
                    {
                      fontSize: 16,
                      color: c.text,
                      backgroundColor: c.bg,
                      borderColor:
                        intentoDeEnvio && actualMuyCorta ? c.danger : c.border,
                    },
                  ]}
                />
                <Text
                  style={[
                    t.small,
                    styles.cuenta,
                    {
                      color: intentoDeEnvio && actualMuyCorta ? c.danger : c.textSoft,
                      marginTop: 6,
                    },
                  ]}
                >
                  {intentoDeEnvio && actualMuyCorta
                    ? `Escribe al menos ${RESPUESTA_MIN_LENGTH} caracteres.`
                    : `${largoActual}/${RESPUESTA_MAX_LENGTH}`}
                </Text>

                {errorEnvio ? (
                  <Text style={[t.small, { color: c.danger, marginTop: 8 }]}>{errorEnvio}</Text>
                ) : null}

                <Text style={[t.small, { color: c.textSoft, marginTop: 10 }]}>
                  Si cierras, guardamos lo que escribiste.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </HojaDesdeAbajo>
  );
}

/** Los botones de la hoja, en tipo oración y a tamaño de lectura. */
const TEXTO_DE_BOTON = { fontSize: 16, letterSpacing: 0 } as const;

function segundosAReloj(segundos: number): string {
  if (!Number.isFinite(segundos) || segundos < 0) return '0:00';
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface ReproductorProps {
  hayAudio: boolean;
  reproduciendo: boolean;
  cargandoAudio: boolean;
  posicion: number;
  duracion: number;
  onAlternar: () => void;
}

/**
 * Reproductor mínimo: un botón grande, el tiempo y una barra de avance.
 *
 * Cuando el día no tiene archivo publicado se muestra un aviso en vez de un botón muerto — es el
 * estado real de hoy (los mp3 no están migrados al bucket) y quedarse mirando un play que no hace
 * nada es peor que un mensaje claro.
 */
function Reproductor({
  hayAudio,
  reproduciendo,
  cargandoAudio,
  posicion,
  duracion,
  onAlternar,
}: ReproductorProps) {
  const { c, t } = useTheme();

  if (!hayAudio) {
    return (
      <View style={[styles.reproductor, { backgroundColor: c.bg, borderColor: c.border }]}>
        <Text style={[t.small, { color: c.textSoft }]}>
          El audio de este día todavía no está publicado. Puedes contestar igual cuando esté
          disponible.
        </Text>
      </View>
    );
  }

  const avance = duracion > 0 ? Math.min(posicion / duracion, 1) : 0;

  return (
    <View style={[styles.reproductor, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Presionable
        onPress={onAlternar}
        style={[styles.botonPlay, { borderColor: c.gold }]}
        accessibilityRole="button"
        accessibilityLabel={reproduciendo ? 'Pausar' : 'Reproducir'}
        hitSlop={8}
      >
        {cargandoAudio && !reproduciendo ? (
          <ActivityIndicator color={c.goldInk} />
        ) : (
          <Icon name={reproduciendo ? 'pause' : 'play'} size={TAMANO_ICONO.grande} color={c.goldInk} />
        )}
      </Presionable>

      <View style={styles.avanceBloque}>
        <View style={[styles.barra, { backgroundColor: c.border }]}>
          <View style={[styles.barraLlena, { backgroundColor: c.gold, width: `${avance * 100}%` }]} />
        </View>
        <Text style={[t.small, styles.cuenta, { color: c.textSoft, marginTop: 6 }]}>
          {segundosAReloj(posicion)} / {segundosAReloj(duracion)}
          {cargandoAudio ? '  ·  cargando…' : ''}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 4 },
  centrado: { paddingVertical: 28, alignItems: 'center' },
  reproductor: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 14,
    flexWrap: 'wrap',
  },
  botonPlay: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avanceBloque: { flex: 1, flexShrink: 1, minWidth: 120 },
  barra: { height: 4, borderRadius: 2, width: '100%', overflow: 'hidden' },
  barraLlena: { height: 4, borderRadius: 2 },
  bloque: { marginTop: 20 },
  filaHecho: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  /** Cifras que cambian (la cuenta de letras, el tiempo): ancho fijo por dígito. */
  cuenta: { fontVariant: ['tabular-nums'] },
  campo: {
    minHeight: 120,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 14,
  },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  botonSecundario: { flexGrow: 1, flexShrink: 1, minWidth: 120 },
  botonPrincipal: { flexGrow: 2, flexShrink: 1, minWidth: 140 },
});
