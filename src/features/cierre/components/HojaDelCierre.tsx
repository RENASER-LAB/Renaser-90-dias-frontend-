import { fuentes } from '../../../theme/fuentes';
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Alert } from '../../../components/Alerta';
import { GoldButton } from '../../../components/GoldButton';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { useTheme } from '../../../theme/ThemeContext';
import { CURVA_SALIDA, DURACION_MS } from '../../../theme/movimiento';
import { tituloDelDia } from '../../training/utils/semanaDeTraining';
import {
  MOTIVOS,
  PLANES_DE_MANANA,
  PREGUNTA_DE_MANANA,
  PREGUNTA_DEL_MOTIVO,
  planEnFrase,
} from '../data/textosDelCierre';
import { dibujoDeLaAccion } from '../../objetivos/arte/dibujoDeLaAccion';
import { PIEZAS_DE_PLAN } from '../../objetivos/arte/dibujosDePlan';
import { iconoDelEje } from '../../objetivos/utils/iconoDelEje';
import { ETIQUETA_CORTA_EJE, type EjeObjetivo } from '../../objetivos/types/objetivos.types';
import { useHojaDelCierre, type ResultadoDeGuardar } from '../hooks/useHojaDelCierre';
import type { AccionDelCierre, CierreDelDia } from '../types/cierre.types';
import { NOTA_MAXIMA, aPreguntarDe, cumplidasDe, pendientesDe, porLlegarDe } from '../utils/borradorDelCierre';
import { horaDeUnInstante } from '../utils/tarjetaDelCierre';
import { BandaDelCierre } from './BandaDelCierre';
import { ChipDelCierre } from './ChipDelCierre';

export const TITULO_DE_LA_HOJA = 'Cierra tu día';
export const TEXTO_DE_DIA_CERRADO_TARDE = 'Ese día ya cerró y no se puede cerrar tarde. Tu cierre no se guardó.';
export const TEXTO_SIN_ACCIONES = 'Hoy no tenías acciones.';
export const TEXTO_SIN_PENDIENTES = 'No te quedó nada pendiente. No hace falta responder nada.';
/** Todo lo que sigue pendiente es de una hora que todavía no llega: no se pregunta (decisión del dueño, 2026-10-30). */
export const TEXTO_SOLO_POR_LLEGAR = 'Lo que falta por hacer todavía no llega a su hora. No hace falta responder nada.';
export const TEXTO_DEL_CAMPO_DE_NOTA = 'Si quieres, cuéntalo con tus palabras';
/** La nota es opcional y va plegada (28/11, «Cierra tu día» más simple): un toque la abre. */
export const TEXTO_PARA_AGREGAR_NOTA = 'Agregar una nota';
export const TITULO_DE_DIA_CERRADO = 'Día cerrado';
export const TEXTO_DEL_RESUMEN = 'Resumen del día';
export const TEXTO_OPCIONAL_SIN_PUNTOS = 'Opcional · Sin puntos';

/** «4 de 6 cumplidas»: la frase grande de la cabecera. */
export function textoDeLasCumplidas(cumplidas: number, total: number): string {
  return total === 0 ? 'Día sin acciones' : `${cumplidas} de ${total} ${total === 1 ? 'cumplida' : 'cumplidas'}`;
}

/** «14 de 18 hechos hoy»: lo que `/home` dice de los hábitos de hoy. */
export function textoDeLosHabitos(hechos: number, total: number): string {
  return `${hechos} de ${total} ${total === 1 ? 'hecho' : 'hechos'} hoy. No hace falta responder nada.`;
}

/** «7 de 12 acciones cumplidas hasta hoy.» */
export function textoDeLaSemana(cumplidas: number, planificadas: number): string {
  return `${cumplidas} de ${planificadas} ${planificadas === 1 ? 'acción cumplida' : 'acciones cumplidas'} hasta hoy.`;
}

/**
 * LA hoja de «Cierra tu día» (spec 017), completa, con el diseño del mockup `renaser-inicio.html` (2026-12-22). De arriba
 * abajo: la cabecera ilustrada con la fecha y «N de M cumplidas»; por cada acción que quedó pendiente, su dibujo, «¿Qué pasó?»,
 * «¿Qué harás mañana?» y una nota si quieres; plegado en «Resumen del día», lo que ya cumpliste (no se pregunta nada), lo que
 * todavía no llega a su hora, tus hábitos y tu semana (solo lectura); y, fijo abajo, «Guardar mi cierre» («Guardar cambios» si
 * el día ya estaba cerrado), que se apaga hasta tener las dos respuestas de cada pendiente y dice qué falta.
 *
 * - **Guardar solo envía respuestas.** No completa nada, no paga puntos ni anuncia ninguno (`useHojaDelCierre`).
 * - **Ya cerrado, abre con lo guardado** y se puede cambiar mientras el día no termine.
 * - **Un día sin acciones** dice «Hoy no tenías acciones.»; con todo cumplido, no queda nada que preguntar. En los dos
 *   casos hay una nota del día, opcional.
 * - **Al guardar** el formulario da paso, con un fundido, a «Día cerrado» con lo que dijiste para mañana y «Ver mañana
 *   en Plan» (todos los días, también el domingo: Plan muestra lo que viene; spec 033, decisión del dueño del 2026-10-31).
 * - **Cada acción pendiente lleva el ícono de su eje** (spec 033): el eje lo pone quien monta la hoja (`ejeDe`, sale de las
 *   acciones de hoy de Plan, porque `GET /rocks/day-closure` no lo trae). Sin él, el ícono neutro: nunca se inventa un eje.
 *
 * - **Las opciones son chips con ícono y texto corto** (2026-11-03: «Tiempo», «Otra hora»; `ChipDelCierre`, `data/textosDelCierre`);
 *   los códigos que viajan al servidor y lo que oye el lector de pantalla («No me alcanzó el tiempo, seleccionado») no cambian.
 *
 * Movimiento (`emil-design-eng`, `animate-expo`): lo único que se mueve es ese fundido al guardar (`DURACION_MS.paso`,
 * ease-out, solo `opacity`); con «reducir movimiento» aparece al instante. Los chips no se animan.
 */
export function HojaDelCierre({
  visible,
  fecha,
  hoyIso,
  diaPrograma,
  habitosHechos,
  habitosTotal,
  puedeVerManana,
  ejeDe,
  onCerrar,
  alTerminarDeCerrar,
  alLeer,
  alGuardar,
  alSalirPorDiaCerrado,
  onVerManana,
}: {
  visible: boolean;
  fecha: string;
  hoyIso: string;
  diaPrograma: number | null;
  habitosHechos: number;
  habitosTotal: number;
  /** ¿Se ofrece «Ver mañana en Plan»? Solo si Plan muestra acciones (con el Mapa activo). */
  puedeVerManana: boolean;
  /** El eje de una acción por su id, o `null` si no se sabe. */
  ejeDe?: (idDeLaAccion: string) => EjeObjetivo | null;
  onCerrar: () => void;
  alTerminarDeCerrar?: () => void;
  alLeer?: (vista: CierreDelDia) => void;
  alGuardar?: (vista: CierreDelDia) => void;
  /** El día ya no es el de hoy: Plan cierra la hoja, relee y avisa. */
  alSalirPorDiaCerrado: () => void;
  onVerManana: () => void;
}) {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  const hoja = useHojaDelCierre({ visible, fecha, hoyIso, alLeer, alGuardar, alSalirPorDiaCerrado });
  const { fase, vista } = hoja;

  const alGuardarPresionado = async () => {
    const r: ResultadoDeGuardar = await hoja.guardar();
    if (r.resultado === 'dia-cambio' || r.resultado === 'dia-cerrado') {
      alSalirPorDiaCerrado();
    } else if (r.resultado === 'falta') {
      // Llegó la hora de otra acción con la hoja abierta: ya se releyó y la acción nueva está en pantalla con sus preguntas.
      Alert.alert('Falta una respuesta', r.mensaje, [{ text: 'Entendido', style: 'cancel' }]);
    } else if (r.resultado === 'fallo') {
      Alert.alert('No se guardó tu cierre', r.mensaje, [
        { text: 'Ahora no', style: 'cancel' },
        { text: 'Reintentar', onPress: () => void alGuardarPresionado() },
      ]);
    }
  };

  const fechaYDia = `${tituloDelDia(fecha)}${diaPrograma != null && diaPrograma > 0 ? ` · Día ${diaPrograma}` : ''}`;

  /** En un día que ya estaba cerrado el botón dice que se cambia lo guardado. */
  const textoDeGuardar = vista?.estado === 'CERRADO' ? 'Guardar cambios' : 'Guardar mi cierre';
  const pie =
    fase === 'guardado' ? (
      <View style={{ gap: 8 }}>
        {puedeVerManana ? (
          <GoldButton label="Ver mañana en Plan" onPress={onVerManana} icon="chevron" textStyle={estilos.textoDelBoton} />
        ) : null}
        {/* «Listo» era un paso más sin nada que decidir (28/11): con «Ver mañana en Plan» el botón es ese; sin él, cerrar sigue siendo «Listo». */}
        {!puedeVerManana ? <GoldButton label="Listo" onPress={onCerrar} textStyle={estilos.textoDelBoton} /> : null}
      </View>
    ) : fase === 'formulario' || fase === 'guardando' ? (
      <View style={{ gap: 6 }}>
        <Text style={[estilos.queFalta, { color: c.textSoft }]} accessibilityLiveRegion="polite">
          {!hoja.puedeGuardar && hoja.textoDeLoQueFalta ? hoja.textoDeLoQueFalta : TEXTO_OPCIONAL_SIN_PUNTOS}
        </Text>
        <GoldButton
          label={textoDeGuardar}
          onPress={() => void alGuardarPresionado()}
          disabled={!hoja.puedeGuardar}
          loading={fase === 'guardando'}
          icon="check"
          textStyle={estilos.textoDelBoton}
        />
      </View>
    ) : undefined;

  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={onCerrar}
      alTerminarDeCerrar={alTerminarDeCerrar}
      titulo={fase === 'guardado' ? TITULO_DE_DIA_CERRADO : TITULO_DE_LA_HOJA}
      tituloGrande
      tamano="completa"
      pie={pie}
    >
      {fase === 'cargando' ? (
        <Text style={[t.body, estilos.estado, { color: c.textSoft, fontFamily: fuentes.redonda }]} accessibilityLiveRegion="polite">
          Cargando tu día…
        </Text>
      ) : fase === 'error' ? (
        <View style={estilos.estado}>
          <Text style={[t.body, { color: c.textSoft, fontFamily: fuentes.redonda }]}>{hoja.errorDeLectura}</Text>
          <Presionable onPress={() => void hoja.reintentar()} accessibilityRole="button" accessibilityLabel="Reintentar" style={estilos.enlace}>
            <Text style={[t.body, { color: c.goldInk, fontFamily: fuentes.redondaFuerte, fontSize: 16 }]}>Reintentar</Text>
          </Presionable>
        </View>
      ) : fase === 'guardado' && vista ? (
        <Aparece>
          <Guardado vista={vista} fecha={fecha} ejeDe={ejeDe} />
        </Aparece>
      ) : vista ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[estilos.cuerpo, { paddingBottom: Math.max(insets.bottom, 12) + 12 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator
        >
          <Formulario
            vista={vista}
            fechaYDia={fechaYDia}
            hoja={hoja}
            habitosHechos={habitosHechos}
            habitosTotal={habitosTotal}
            ejeDe={ejeDe}
          />
        </ScrollView>
      ) : null}
    </HojaDesdeAbajo>
  );
}

/** El fundido de entrada del «Día cerrado» (solo `opacity`; con «reducir movimiento», al instante). */
function Aparece({ children }: { children: React.ReactNode }) {
  const opacidad = useSharedValue(0);
  useEffect(() => {
    opacidad.set(withTiming(1, { duration: DURACION_MS.paso, easing: CURVA_SALIDA, reduceMotion: ReduceMotion.System }));
  }, [opacidad]);
  const estilo = useAnimatedStyle(() => ({ opacity: opacidad.get() }));
  return <Animated.View style={[{ flex: 1 }, estilo]}>{children}</Animated.View>;
}

function Formulario({
  vista,
  fechaYDia,
  hoja,
  habitosHechos,
  habitosTotal,
  ejeDe,
}: {
  vista: CierreDelDia;
  fechaYDia: string;
  hoja: ReturnType<typeof useHojaDelCierre>;
  habitosHechos: number;
  habitosTotal: number;
  ejeDe?: (idDeLaAccion: string) => EjeObjetivo | null;
}) {
  const { c } = useTheme();
  const cumplidas = cumplidasDe(vista);
  const aPreguntar = aPreguntarDe(vista);
  const porLlegar = porLlegarDe(vista);
  const total = vista.acciones.length;
  const sinNadaQuePreguntar =
    total === 0 ? TEXTO_SIN_ACCIONES : aPreguntar.length > 0 ? null : porLlegar.length === 0 ? TEXTO_SIN_PENDIENTES : TEXTO_SOLO_POR_LLEGAR;
  const hayResumen = cumplidas.length > 0 || porLlegar.length > 0 || habitosTotal > 0 || vista.semana != null;

  return (
    <>
      <BandaDelCierre linea={fechaYDia} frase={textoDeLasCumplidas(cumplidas.length, total)} rayitas={{ llenas: cumplidas.length, total }} />

      {sinNadaQuePreguntar ? <Text style={[estilos.parrafo, { color: c.textSoft }]}>{sinNadaQuePreguntar}</Text> : null}
      {aPreguntar.map(accion => (
        <Pendiente key={accion.id} accion={accion} hoja={hoja} eje={ejeDe?.(accion.id) ?? null} />
      ))}

      <View>
        {aPreguntar.length === 0 ? (
          <NotaPlegable valor={hoja.borrador.notaDelDia} alCambiar={hoja.escribirNotaDelDia} etiqueta="Nota del día" />
        ) : null}

        {hayResumen ? (
          <Plegable titulo={TEXTO_DEL_RESUMEN} etiqueta={TEXTO_DEL_RESUMEN}>
            {cumplidas.map(accion => (
              <LineaCumplida key={accion.id} accion={accion} eje={ejeDe?.(accion.id) ?? null} />
            ))}
            {porLlegar.length > 0 ? <Text style={[estilos.subtitulo, { color: c.textStrong }]}>Más tarde</Text> : null}
            {porLlegar.map(accion => (
              <LineaPorLlegar key={accion.id} accion={accion} eje={ejeDe?.(accion.id) ?? null} />
            ))}
            {habitosTotal > 0 || vista.semana ? (
              <View style={[estilos.caja, { backgroundColor: c.goldWash }]}>
                {habitosTotal > 0 ? (
                  <View>
                    <Text style={[estilos.rotuloDeLaCaja, { color: c.textStrong }]}>Tus hábitos</Text>
                    <Text style={[estilos.detalle, { color: c.textSoft }]}>{textoDeLosHabitos(habitosHechos, habitosTotal)}</Text>
                  </View>
                ) : null}
                {vista.semana ? (
                  <View>
                    <Text style={[estilos.rotuloDeLaCaja, { color: c.textStrong }]}>Tu semana</Text>
                    <Text style={[estilos.detalle, { color: c.textSoft }]}>{textoDeLaSemana(vista.semana.cumplidas, vista.semana.planificadas)}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </Plegable>
        ) : null}
      </View>
    </>
  );
}

/** El dibujo de una acción (spec 058 FR-026): sale de su título y, si no, de su eje. Solo adorna. */
function Dibujo({ titulo, eje, chico = false }: { titulo: string; eje: EjeObjetivo | null; chico?: boolean }) {
  // Sin eje conocido no se inventa uno: si el dibujo depende del eje, va el de la meta.
  const porCuerpo = dibujoDeLaAccion(titulo, eje ?? 'CUERPO');
  const pieza = eje || porCuerpo === dibujoDeLaAccion(titulo, 'TRABAJO') ? porCuerpo : 'meta';
  return <Image source={PIEZAS_DE_PLAN[pieza]} style={chico ? estilos.dibujoChico : estilos.dibujo} resizeMode="contain" accessible={false} />;
}

/** «Cuerpo · …»: el eje, si se sabe, delante de lo demás. */
function conEje(eje: EjeObjetivo | null, ...partes: (string | null)[]): string {
  return [eje ? ETIQUETA_CORTA_EJE[eje] : null, ...partes].filter(Boolean).join(' · ');
}

function LineaCumplida({ accion, eje }: { accion: AccionDelCierre; eje: EjeObjetivo | null }) {
  const { c } = useTheme();
  const hora = horaDeUnInstante(accion.cumplidaEn);
  return (
    <View
      style={[estilos.linea, { borderBottomColor: c.divider }]}
      accessible
      accessibilityLabel={`${accion.titulo}, cumplida${hora ? ` a las ${hora}` : ''}`}
    >
      <Dibujo titulo={accion.titulo} eje={eje} chico />
      <View style={estilos.textos}>
        <Text style={[estilos.tituloDeLinea, { color: c.textStrong }]}>{accion.titulo}</Text>
        <Text style={[estilos.detalle, { color: c.textSoft }]}>{conEje(eje, 'Cumplida', hora)}</Text>
      </View>
      <Icon name="checkCircle" size={TAMANO_ICONO.normal} color={c.success} />
    </View>
  );
}

/** Una pendiente cuya hora todavía no llega: se ve, para que no parezca que falta, pero no se pregunta. */
function LineaPorLlegar({ accion, eje }: { accion: AccionDelCierre; eje: EjeObjetivo | null }) {
  const { c } = useTheme();
  const hora = accion.horaInicio ? accion.horaInicio.slice(0, 5) : null;
  const cuando = hora ? `Es a las ${hora} · todavía no llega` : 'Todavía no llega';
  return (
    <View
      style={[estilos.linea, { borderBottomColor: c.divider }]}
      accessible
      accessibilityLabel={`${accion.titulo}, ${cuando.toLowerCase()}, no hace falta responder`}
    >
      <Dibujo titulo={accion.titulo} eje={eje} chico />
      <View style={estilos.textos}>
        <Text style={[estilos.tituloDeLinea, { color: c.textStrong }]}>{accion.titulo}</Text>
        <Text style={[estilos.detalle, { color: c.textSoft }]}>{cuando}</Text>
      </View>
      <Icon name="clock" size={TAMANO_ICONO.normal} color={c.textSoft} />
    </View>
  );
}

function Pendiente({
  accion,
  hoja,
  eje,
}: {
  accion: AccionDelCierre;
  hoja: ReturnType<typeof useHojaDelCierre>;
  eje: EjeObjetivo | null;
}) {
  const { c } = useTheme();
  const respuesta = hoja.borrador.porAccion[accion.id];
  const hora = accion.horaInicio ? accion.horaInicio.slice(0, 5) : null;
  return (
    <View>
      <View style={estilos.cabeceraDeLaAccion}>
        <Dibujo titulo={accion.titulo} eje={eje} />
        <View style={estilos.textos}>
          <Text style={[estilos.tituloDeLaAccion, { color: c.textStrong }]}>{accion.titulo}</Text>
          {/* El ícono de su eje (spec 033 FR-003), junto a su nombre; sin eje conocido, el neutro. */}
          <View style={estilos.filaDelEje}>
            <Icon name={eje ? iconoDelEje(eje) : 'target'} size={TAMANO_ICONO.chico} color={c.goldInk} />
            <Text style={[estilos.detalle, estilos.encoge, { color: c.goldInk }]}>{conEje(eje, hora, 'Pendiente')}</Text>
          </View>
        </View>
      </View>

      <Text style={[estilos.pregunta, { color: c.textStrong }]}>{PREGUNTA_DEL_MOTIVO}</Text>
      <View style={estilos.chips} accessibilityRole="radiogroup" accessibilityLabel={`${PREGUNTA_DEL_MOTIVO} ${accion.titulo}`}>
        {MOTIVOS.map(m => (
          <ChipDelCierre
            key={m.valor}
            etiqueta={m.texto}
            texto={m.corto}
            icono={m.icono}
            elegido={respuesta?.motivo === m.valor}
            onPress={() => hoja.elegirMotivo(accion.id, m.valor)}
          />
        ))}
      </View>

      {/* El servidor exige las dos respuestas (`motivo` y `manana` son @NotBlank), así que la segunda no es opcional: se pregunta
          después de la primera, para que la persona vea una sola decisión por vez. */}
      {respuesta?.motivo != null || respuesta?.manana != null ? (
        <>
          <Text style={[estilos.pregunta, { color: c.textStrong }]}>{PREGUNTA_DE_MANANA}</Text>
          <View style={estilos.chips} accessibilityRole="radiogroup" accessibilityLabel={`${PREGUNTA_DE_MANANA} ${accion.titulo}`}>
            {PLANES_DE_MANANA.map(p => (
              <ChipDelCierre
                key={p.valor}
                etiqueta={p.texto}
                texto={p.corto}
                icono={p.icono}
                elegido={respuesta?.manana === p.valor}
                onPress={() => hoja.elegirManana(accion.id, p.valor)}
              />
            ))}
          </View>
        </>
      ) : null}

      <NotaPlegable valor={respuesta?.nota ?? ''} alCambiar={nota => hoja.escribirNota(accion.id, nota)} etiqueta={`Nota sobre ${accion.titulo}`} />
    </View>
  );
}

/** Una fila que se abre y se cierra, con su flecha y una línea debajo («Agregar una nota», «Resumen del día»). */
function Plegable({
  titulo,
  etiqueta,
  abiertaAlEmpezar = false,
  children,
}: {
  titulo: string;
  etiqueta: string;
  abiertaAlEmpezar?: boolean;
  children: React.ReactNode;
}) {
  const { c } = useTheme();
  const [abierta, setAbierta] = useState(abiertaAlEmpezar);
  return (
    <View style={[estilos.plegable, { borderBottomColor: c.divider }]}>
      <Presionable
        onPress={() => setAbierta(a => !a)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        accessibilityLabel={etiqueta}
        style={estilos.filaDelPlegable}
      >
        <Text style={[estilos.tituloDelPlegable, { color: c.textStrong }]}>{titulo}</Text>
        <View style={abierta ? estilos.flechaArriba : estilos.flechaAbajo}>
          <Icon name="chevron" size={TAMANO_ICONO.normal} color={c.textSoft} />
        </View>
      </Presionable>
      {abierta ? <View style={estilos.contenidoDelPlegable}>{children}</View> : null}
    </View>
  );
}

/** Una nota opcional: plegada tras «Agregar una nota» y abierta de entrada si ya hay algo escrito. */
function NotaPlegable({ valor, alCambiar, etiqueta }: { valor: string; alCambiar: (nota: string) => void; etiqueta: string }) {
  const hayNota = valor.trim() !== '';
  return (
    <Plegable titulo={hayNota ? 'Tu nota' : TEXTO_PARA_AGREGAR_NOTA} etiqueta={`${TEXTO_PARA_AGREGAR_NOTA}: ${etiqueta}`} abiertaAlEmpezar={hayNota}>
      <CampoDeNota valor={valor} alCambiar={alCambiar} etiqueta={etiqueta} />
    </Plegable>
  );
}

function CampoDeNota({ valor, alCambiar, etiqueta }: { valor: string; alCambiar: (nota: string) => void; etiqueta: string }) {
  const { c } = useTheme();
  return (
    <>
      <Text style={[estilos.rotuloDeLaCaja, { color: c.textStrong }]}>{`Nota opcional · hasta ${NOTA_MAXIMA} caracteres`}</Text>
      <TextInput
        value={valor}
        onChangeText={alCambiar}
        placeholder={TEXTO_DEL_CAMPO_DE_NOTA}
        placeholderTextColor={c.textSoft}
        accessibilityLabel={etiqueta}
        accessibilityHint={`Opcional, hasta ${NOTA_MAXIMA} caracteres`}
        multiline
        style={[estilos.campo, { color: c.textStrong, borderColor: c.border, backgroundColor: c.cardBg }]}
      />
    </>
  );
}

/** «Día cerrado»: lo que quedó guardado, con lo que se dijo para mañana. */
function Guardado({ vista, fecha, ejeDe }: { vista: CierreDelDia; fecha: string; ejeDe?: (idDeLaAccion: string) => EjeObjetivo | null }) {
  const { c } = useTheme();
  const pendientes = pendientesDe(vista).filter(a => planEnFrase(a.cierre?.manana));
  const hora = horaDeUnInstante(vista.cerradoEn);
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={estilos.cuerpo} accessibilityLiveRegion="polite">
      <BandaDelCierre linea={hora ? `${tituloDelDia(fecha)} · ${hora}` : tituloDelDia(fecha)} frase="Cierre guardado" />
      {pendientes.length > 0 ? (
        <View>
          <Text style={[estilos.subtitulo, { color: c.textStrong }]}>Para mañana</Text>
          {pendientes.map(a => {
            const plan = planEnFrase(a.cierre?.manana) ?? '';
            const eje = ejeDe?.(a.id) ?? null;
            return (
              <View key={a.id} style={[estilos.linea, { borderBottomColor: c.divider }]} accessible accessibilityLabel={`Mañana: «${a.titulo}», ${plan}.`}>
                <Dibujo titulo={a.titulo} eje={eje} chico />
                <View style={estilos.textos}>
                  <Text style={[estilos.tituloDeLinea, { color: c.textStrong }]}>{a.titulo}</Text>
                  <Text style={[estilos.detalle, { color: c.textSoft }]}>{plan.charAt(0).toUpperCase() + plan.slice(1)}</Text>
                  {a.cierre?.nota ? <Text style={[estilos.detalle, { color: c.textSoft }]}>{a.cierre.nota}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={[estilos.parrafo, { color: c.textSoft }]}>Tu día quedó cerrado.</Text>
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 16, gap: 18 },
  estado: { paddingHorizontal: 18, paddingVertical: 24, gap: 12 },
  parrafo: { fontFamily: fuentes.redonda, fontSize: 15, lineHeight: 21 },
  subtitulo: { fontFamily: fuentes.redondaFuerte, fontSize: 15, lineHeight: 20, marginTop: 6 },
  cabeceraDeLaAccion: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  dibujo: { width: 52, height: 48 },
  dibujoChico: { width: 37, height: 36 },
  textos: { flex: 1, minWidth: 0 },
  encoge: { flexShrink: 1 },
  filaDelEje: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tituloDeLaAccion: { fontFamily: fuentes.redondaFuerte, fontSize: 18, lineHeight: 23 },
  detalle: { fontFamily: fuentes.redonda, fontSize: 13, lineHeight: 19, fontVariant: ['tabular-nums'] },
  pregunta: { fontFamily: fuentes.redondaFuerte, fontSize: 16, lineHeight: 22, marginTop: 8, marginBottom: 9 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 6 },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1 },
  tituloDeLinea: { fontFamily: fuentes.redondaFuerte, fontSize: 15, lineHeight: 20 },
  caja: { borderRadius: 17, padding: 15, gap: 10, marginTop: 12 },
  rotuloDeLaCaja: { fontFamily: fuentes.redondaFuerte, fontSize: 14, lineHeight: 19 },
  plegable: { borderBottomWidth: 1 },
  filaDelPlegable: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 49 },
  tituloDelPlegable: { fontFamily: fuentes.redondaFuerte, fontSize: 14.5, lineHeight: 20, flexShrink: 1 },
  flechaAbajo: { transform: [{ rotate: '90deg' }] },
  flechaArriba: { transform: [{ rotate: '-90deg' }] },
  contenidoDelPlegable: { paddingBottom: 12, gap: 6 },
  campo: {
    minHeight: 78,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontFamily: fuentes.redonda,
    textAlignVertical: 'top',
  },
  queFalta: { fontFamily: fuentes.redonda, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  enlace: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, alignSelf: 'center' },
  textoDelBoton: { fontSize: 16, letterSpacing: 0 },
});
