import { fuentes } from '../../../theme/fuentes';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Alert } from '../../../components/Alerta';
import { GoldButton } from '../../../components/GoldButton';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { MicroLabel } from '../../../components/ui';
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
import { iconoDelEje } from '../../objetivos/utils/iconoDelEje';
import type { EjeObjetivo } from '../../objetivos/types/objetivos.types';
import { useHojaDelCierre, type ResultadoDeGuardar } from '../hooks/useHojaDelCierre';
import type { AccionDelCierre, CierreDelDia } from '../types/cierre.types';
import { NOTA_MAXIMA, aPreguntarDe, cumplidasDe, pendientesDe, porLlegarDe } from '../utils/borradorDelCierre';
import { horaDeUnInstante } from '../utils/tarjetaDelCierre';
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

/** «14 de 18 hechos hoy»: lo que `/home` dice de los hábitos de hoy. */
export function textoDeLosHabitos(hechos: number, total: number): string {
  return `${hechos} de ${total} ${total === 1 ? 'hecho' : 'hechos'} hoy. No hace falta responder nada.`;
}

/** «7 de 12 acciones cumplidas hasta hoy.» */
export function textoDeLaSemana(cumplidas: number, planificadas: number): string {
  return `${cumplidas} de ${planificadas} ${planificadas === 1 ? 'acción cumplida' : 'acciones cumplidas'} hasta hoy.`;
}

/**
 * LA hoja de «Cierra tu día» (spec 017), completa. De arriba abajo: lo que ya cumpliste (llega marcado y no se pregunta
 * nada), por cada acción que quedó pendiente «¿Qué pasó?», «¿Qué harás mañana?» y una nota si quieres, tus hábitos de
 * hoy y tu semana (solo lectura) y, fijo abajo, «Guardar mi cierre», que se apaga hasta tener las dos respuestas de cada
 * pendiente y dice qué falta.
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

  const subtitulo = `${tituloDelDia(fecha)}${diaPrograma != null && diaPrograma > 0 ? ` · Día ${diaPrograma}` : ''}`;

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
        <GoldButton
          label="Guardar mi cierre"
          onPress={() => void alGuardarPresionado()}
          disabled={!hoja.puedeGuardar}
          loading={fase === 'guardando'}
          textStyle={estilos.textoDelBoton}
        />
        {!hoja.puedeGuardar && hoja.textoDeLoQueFalta ? (
          <Text style={[t.small, { color: c.textSoft }]} accessibilityLiveRegion="polite">
            {hoja.textoDeLoQueFalta}
          </Text>
        ) : null}
      </View>
    ) : undefined;

  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={onCerrar}
      alTerminarDeCerrar={alTerminarDeCerrar}
      titulo={TITULO_DE_LA_HOJA}
      subtitulo={subtitulo}
      tamano="completa"
      pie={pie}
    >
      {fase === 'cargando' ? (
        <Text style={[t.body, estilos.estado, { color: c.textSoft }]} accessibilityLiveRegion="polite">
          Cargando tu día…
        </Text>
      ) : fase === 'error' ? (
        <View style={estilos.estado}>
          <Text style={[t.body, { color: c.textSoft }]}>{hoja.errorDeLectura}</Text>
          <Presionable onPress={() => void hoja.reintentar()} accessibilityRole="button" accessibilityLabel="Reintentar" style={estilos.enlace}>
            <Text style={[t.body, { color: c.goldInk, fontFamily: fuentes.negrita, fontSize: 16 }]}>Reintentar</Text>
          </Presionable>
        </View>
      ) : fase === 'guardado' && vista ? (
        <Aparece>
          <Guardado vista={vista} />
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
  hoja,
  habitosHechos,
  habitosTotal,
  ejeDe,
}: {
  vista: CierreDelDia;
  hoja: ReturnType<typeof useHojaDelCierre>;
  habitosHechos: number;
  habitosTotal: number;
  ejeDe?: (idDeLaAccion: string) => EjeObjetivo | null;
}) {
  const { c, t } = useTheme();
  const cumplidas = cumplidasDe(vista);
  const aPreguntar = aPreguntarDe(vista);
  const porLlegar = porLlegarDe(vista);

  return (
    <>
      {vista.acciones.length === 0 ? (
        <Text style={[t.body, { color: c.textSoft }]}>{TEXTO_SIN_ACCIONES}</Text>
      ) : (
        <View style={{ gap: 8 }}>
          <MicroLabel>Tus acciones de hoy</MicroLabel>
          {cumplidas.map(accion => (
            <LineaCumplida key={accion.id} accion={accion} />
          ))}
          {aPreguntar.map(accion => (
            <TarjetaPendiente key={accion.id} accion={accion} hoja={hoja} eje={ejeDe?.(accion.id) ?? null} />
          ))}
          {porLlegar.map(accion => (
            <LineaPorLlegar key={accion.id} accion={accion} />
          ))}
          {aPreguntar.length === 0 ? (
            <Text style={[t.body, { color: c.textSoft }]}>{porLlegar.length === 0 ? TEXTO_SIN_PENDIENTES : TEXTO_SOLO_POR_LLEGAR}</Text>
          ) : null}
        </View>
      )}

      {aPreguntar.length === 0 ? (
        <View style={{ gap: 6 }}>
          <MicroLabel>Tu nota del día</MicroLabel>
          <NotaPlegable valor={hoja.borrador.notaDelDia} alCambiar={hoja.escribirNotaDelDia} etiqueta="Nota del día" />
        </View>
      ) : null}

      {habitosTotal > 0 ? (
        <View style={{ gap: 4 }}>
          <MicroLabel>Tus hábitos</MicroLabel>
          <Text style={[t.body, { color: c.textSoft }]}>{textoDeLosHabitos(habitosHechos, habitosTotal)}</Text>
        </View>
      ) : null}

      {vista.semana ? (
        <View style={{ gap: 4 }}>
          <MicroLabel>Tu semana</MicroLabel>
          <Text style={[t.body, { color: c.textSoft }]}>{textoDeLaSemana(vista.semana.cumplidas, vista.semana.planificadas)}</Text>
        </View>
      ) : null}
    </>
  );
}

function LineaCumplida({ accion }: { accion: AccionDelCierre }) {
  const { c, t } = useTheme();
  const hora = horaDeUnInstante(accion.cumplidaEn);
  return (
    <View
      style={[estilos.lineaCumplida, { backgroundColor: c.successWash }]}
      accessible
      accessibilityLabel={`${accion.titulo}, cumplida${hora ? ` a las ${hora}` : ''}`}
    >
      <Icon name="check" size={TAMANO_ICONO.chico} color={c.success} />
      <Text style={[t.body, { flex: 1, color: c.textStrong, fontSize: 16 }]}>{accion.titulo}</Text>
      {hora ? <Text style={[t.small, { color: c.textSoft, fontVariant: ['tabular-nums'] }]}>{hora}</Text> : null}
    </View>
  );
}

/** Una pendiente cuya hora todavía no llega: se ve, para que no parezca que falta, pero no se pregunta. */
function LineaPorLlegar({ accion }: { accion: AccionDelCierre }) {
  const { c, t } = useTheme();
  const hora = accion.horaInicio ? accion.horaInicio.slice(0, 5) : null;
  const cuando = hora ? `Es a las ${hora} · todavía no llega` : 'Todavía no llega';
  return (
    <View
      style={[estilos.lineaCumplida, { backgroundColor: c.cardBgAlt }]}
      accessible
      accessibilityLabel={`${accion.titulo}, ${cuando.toLowerCase()}, no hace falta responder`}
    >
      <Icon name="clock" size={TAMANO_ICONO.chico} color={c.textSoft} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[t.body, { color: c.textStrong, fontSize: 16 }]}>{accion.titulo}</Text>
        <Text style={[t.small, { color: c.textSoft, fontVariant: ['tabular-nums'] }]}>{cuando}</Text>
      </View>
    </View>
  );
}

function TarjetaPendiente({
  accion,
  hoja,
  eje,
}: {
  accion: AccionDelCierre;
  hoja: ReturnType<typeof useHojaDelCierre>;
  eje: EjeObjetivo | null;
}) {
  const { c, t } = useTheme();
  const respuesta = hoja.borrador.porAccion[accion.id];
  const cuando = accion.horaInicio ? `Era a las ${accion.horaInicio} · quedó pendiente` : 'Quedó pendiente';
  return (
    <View style={[estilos.tarjeta, { borderColor: c.border, backgroundColor: c.cardBg }]}>
      {/* El ícono de su eje, como las acciones de Plan; sin eje conocido, el neutro (`target`). */}
      <View style={estilos.cabeceraDeLaAccion}>
        <Icon name={eje ? iconoDelEje(eje) : 'target'} size={TAMANO_ICONO.normal} color={c.goldInk} />
        <Text style={[t.cardTitle, { color: c.textStrong, fontSize: 17, flex: 1 }]}>{accion.titulo}</Text>
      </View>
      <Text style={[t.small, { color: c.textSoft, fontVariant: ['tabular-nums'] }]}>{cuando}</Text>

      <View style={estilos.encabezadoDeLaPregunta}>
        <Text style={[t.cardTitle, estilos.pregunta, { color: c.textStrong }]}>{PREGUNTA_DEL_MOTIVO}</Text>
      </View>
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
          <View style={estilos.encabezadoDeLaPregunta}>
            <Text style={[t.cardTitle, estilos.pregunta, { color: c.textStrong }]}>{PREGUNTA_DE_MANANA}</Text>
          </View>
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

/** Una nota opcional: plegada tras «Agregar una nota» y abierta de entrada si ya hay algo escrito. */
function NotaPlegable({ valor, alCambiar, etiqueta }: { valor: string; alCambiar: (nota: string) => void; etiqueta: string }) {
  const { c, t } = useTheme();
  const [abierta, setAbierta] = useState(valor.trim() !== '');
  if (abierta) return <CampoDeNota valor={valor} alCambiar={alCambiar} etiqueta={etiqueta} />;
  return (
    <Presionable
      onPress={() => setAbierta(true)}
      accessibilityRole="button"
      accessibilityLabel={`${TEXTO_PARA_AGREGAR_NOTA}: ${etiqueta}`}
      style={estilos.enlaceDeNota}
    >
      <Icon name="plus" size={TAMANO_ICONO.chico} color={c.goldInk} />
      <Text style={[t.body, { color: c.goldInk, fontFamily: fuentes.negrita, fontSize: 15 }]}>{TEXTO_PARA_AGREGAR_NOTA}</Text>
    </Presionable>
  );
}

function CampoDeNota({ valor, alCambiar, etiqueta }: { valor: string; alCambiar: (nota: string) => void; etiqueta: string }) {
  const { c } = useTheme();
  return (
    <TextInput
      value={valor}
      onChangeText={alCambiar}
      placeholder={TEXTO_DEL_CAMPO_DE_NOTA}
      placeholderTextColor={c.tabInactive}
      accessibilityLabel={etiqueta}
      accessibilityHint={`Opcional, hasta ${NOTA_MAXIMA} caracteres`}
      multiline
      style={[estilos.campo, { color: c.textStrong, borderColor: c.border, backgroundColor: c.cardBgAlt }]}
    />
  );
}

/** «Día cerrado»: lo que quedó guardado, con lo que se dijo para mañana. */
function Guardado({ vista }: { vista: CierreDelDia }) {
  const { c, t } = useTheme();
  const pendientes = pendientesDe(vista).filter(a => planEnFrase(a.cierre?.manana));
  return (
    <View style={estilos.guardado} accessibilityLiveRegion="polite">
      <Icon name="checkCircle" size={TAMANO_ICONO.grande} color={c.success} />
      <Text style={[t.screenTitle, { color: c.textStrong, textAlign: 'center' }]}>Día cerrado</Text>
      {pendientes.length > 0 ? (
        <View style={{ gap: 6, alignSelf: 'stretch' }}>
          {pendientes.map(a => (
            <Text key={a.id} style={[t.body, { color: c.textSoft, textAlign: 'center' }]}>
              Mañana: «{a.titulo}», {planEnFrase(a.cierre?.manana)}.
            </Text>
          ))}
        </View>
      ) : (
        <Text style={[t.body, { color: c.textSoft, textAlign: 'center' }]}>Tu día quedó cerrado.</Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { paddingHorizontal: 20, paddingTop: 4, gap: 20 },
  estado: { paddingHorizontal: 20, paddingVertical: 24, gap: 12 },
  lineaCumplida: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 12, borderRadius: 12 },
  tarjeta: { gap: 6, padding: 14, borderWidth: 1, borderRadius: 16 },
  cabeceraDeLaAccion: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  encabezadoDeLaPregunta: { marginTop: 14, gap: 2 },
  pregunta: { fontSize: 19, lineHeight: 26 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  enlaceDeNota: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, alignSelf: 'flex-start' },
  campo: {
    marginTop: 12,
    minHeight: 72,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontFamily: fuentes.regular,
    textAlignVertical: 'top',
  },
  guardado: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 28 },
  enlace: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, alignSelf: 'center' },
  textoDelBoton: { fontSize: 16, letterSpacing: 0 },
});
