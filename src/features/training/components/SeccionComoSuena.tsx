import { fuentes } from '../../../theme/fuentes';
import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Icon, TAMANO_ICONO, type IconName } from '../../../components/Icon';
import { InterruptorGrande, type ValorDelInterruptorGrande } from '../../../components/InterruptorGrande';
import { Presionable } from '../../../components/Presionable';
import { MicroLabel } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import type { HabitoConVoz } from '../../alarmas/vozDeLosHabitos';
import type { ClaveDeLaCombinacion } from '../../habits/notificaciones/utils/combinacionDeAlarma';
import {
  filasDeComoSuena,
  vozDeshabilitada,
  type EstadosDeLaSeccion,
  type FilaDeComoSuena,
  type MensajesEnLinea,
  type MotivoDeAtenuacion,
} from '../utils/comoSuena';

/**
 * «Cómo suena» (spec 009): cuatro filas con un interruptor grande —Sonido, Vibración, Voz que dice el hábito y
 * Repetir si no la atiendo—, debajo del recordatorio del editor de Planificar. Es el último bloque de la hoja, en el
 * orden que se lee de arriba abajo: hora → días → recordatorio → cómo suena → guardar (FR-012).
 *
 * Solo dibuja. Qué muestra cada interruptor, qué pasa al tocarlo y qué se guarda lo decide `utils/comoSuena.ts`.
 *
 * ## Pensada para personas de 40 años en adelante (pedido del dueño)
 *
 * - Cada fila es un `InterruptorGrande`: rótulo a 17 px, explicación a 15, fila entera tocable de 56 o más.
 * - Las reglas se dicen EN LÍNEA, justo debajo de la fila que las causa, a 15 px y con el color del texto (el de
 *   error, en rojo): «La voz necesita el sonido»; «Deja encendido el sonido o la vibración…». Nada de diálogos.
 * - Sin aviso (o con el hábito apagado ese día) la sección no tiene qué decidir: se ve atenuada, sin poder tocarse, y
 *   una línea a contraste pleno dice por qué y qué hacer.
 * - La fila «Voz» dice lo que de verdad va a sonar: el nombre del hábito si tiene voz propia, o la frase general
 *   («Tu hábito está por empezar») si es propio, renombrado o nuevo y aún no tiene audio (`filasDeComoSuena`).
 */

export function SeccionComoSuena({
  titulo,
  habito,
  filas,
  mostrados,
  mensajes,
  vozPorElTono = false,
  atenuada,
  alTocar,
  variante = 'filas',
  tono,
}: {
  /** El rótulo del bloque: «Cómo suena», o «Cómo suena de sáb, dom» con días marcados. */
  titulo: string;
  /** El hábito que se edita (id y nombre que ve la persona): de él depende si la voz dice su nombre o la frase general. */
  habito?: HabitoConVoz;
  /**
   * Spec 010: las cuatro filas, si no son las de un hábito. Las acciones de los objetivos no tienen voz propia: su fila
   * «Voz» dice la frase de objetivos. Sin esto, las de `filasDeComoSuena(habito)`, como siempre.
   */
  filas?: ReadonlyArray<FilaDeComoSuena>;
  mostrados: EstadosDeLaSeccion;
  mensajes: MensajesEnLinea;
  /** El tono de Yo → Alarmas ya es «Voz»: la voz está encendida por él y no se cambia desde acá. */
  vozPorElTono?: boolean;
  /** Por qué no se puede usar ahora, o `null`. */
  atenuada: MotivoDeAtenuacion | null;
  alTocar: (clave: ClaveDeLaCombinacion) => void;
  /**
   * `filas` (la de siempre: cuatro interruptores grandes; la usan las acciones de los objetivos) o `botones` (rediseño de Entrenar,
   * 2026-12-21): la fila «Tono» y cuatro botones con ícono que se prenden y se apagan. Las reglas, los mensajes y lo que se guarda son los mismos.
   */
  variante?: 'filas' | 'botones';
  /** Solo en `botones`: el tono vigente (el de Yo → Alarmas) y cómo escucharlo. */
  tono?: { nombre: string; /** Está sonando: ▶ pasa a ⏸ y el toque lo calla. */ suena?: boolean; onEscuchar?: () => void; onCambiar?: (sentido: 1 | -1) => void };
}) {
  const { c, t } = useTheme();
  const { width: ancho } = useWindowDimensions();

  /** El mensaje de regla que va bajo la fila `clave`, y su color. */
  const mensajeDe = (clave: ClaveDeLaCombinacion): { texto: string; color: string; vivo: boolean } | null => {
    if (clave === 'sonido' && mensajes.sonido) return { texto: mensajes.sonido, color: c.text, vivo: false };
    if (clave === 'vibracion' && mensajes.sonidoOVibracion) return { texto: mensajes.sonidoOVibracion, color: c.danger, vivo: true };
    if (clave === 'voz' && mensajes.voz) return { texto: mensajes.voz, color: c.text, vivo: false };
    return null;
  };

  if (variante === 'botones') {
    return (
      <View testID="como-suena" style={estilos.botones}>
        {/* Con días marcados el rótulo dice de cuáles son («Cómo suena de sáb, dom»); sin ellos no hace falta repetirlo. */}
        {titulo !== 'Cómo suena' ? <Text style={[estilos.deQueDias, { color: c.textSoft }]}>{titulo}</Text> : null}
        {tono ? (
          <View style={[estilos.filaDelTono, { borderTopColor: c.divider }]}>
            <Presionable
              onPress={tono.onEscuchar}
              disabled={!tono.onEscuchar}
              accessibilityRole="button"
              accessibilityLabel={`${tono.suena ? 'Detener' : 'Escuchar'} el tono ${tono.nombre}`}
              style={estilos.escuchar}
            >
              <View style={[estilos.discoDeEscuchar, { backgroundColor: c.discoNeutro }]}>
                <Icon name={tono.suena ? 'pause' : 'play'} size={TAMANO_ICONO.chico} color={c.textStrong} />
              </View>
            </Presionable>
            <Text style={[estilos.rotuloDelTono, { color: c.textStrong }]}>Tono</Text>
            {tono.onCambiar ? <FlechaDelTono sentido={-1} onPress={tono.onCambiar} color={c.textSoft} /> : null}
            <Text style={[estilos.nombreDelTono, { color: c.textStrong }]} numberOfLines={2} accessibilityLiveRegion="polite">
              {tono.nombre}
            </Text>
            {tono.onCambiar ? <FlechaDelTono sentido={1} onPress={tono.onCambiar} color={c.textSoft} /> : null}
          </View>
        ) : null}
        {atenuada && (
          <View style={estilos.motivo} accessibilityLiveRegion="polite">
            <Text style={[estilos.motivoTitulo, { color: c.text }]}>{atenuada.titulo}</Text>
            <Text style={[estilos.motivoAyuda, { color: c.textSoft }]}>{atenuada.ayuda}</Text>
          </View>
        )}
        <View style={estilos.cuatro}>
          {(filas ?? filasDeComoSuena(habito)).map(({ clave, etiqueta, descripcion }) => {
            const esVoz = clave === 'voz';
            const valor: ValorDelInterruptorGrande = esVoz && vozPorElTono && mostrados.sonido === true ? true : mostrados[clave];
            const sinTocar = atenuada !== null || (esVoz && (vozDeshabilitada(mostrados) || vozPorElTono));
            const encendido = valor === true;
            const color = encendido ? c.success : valor === 'varia' ? c.goldInk : c.textSoft;
            return (
              <Presionable
                key={clave}
                testID={`como-suena-${clave}`}
                onPress={() => alTocar(clave)}
                disabled={sinTocar}
                accessibilityRole="switch"
                accessibilityLabel={etiqueta}
                accessibilityHint={descripcion}
                accessibilityState={{ checked: valor === 'varia' ? 'mixed' : encendido, disabled: sinTocar }}
                contenedorStyle={estilos.celda}
                style={[estilos.boton, sinTocar && { opacity: 0.45 }]}
              >
                <Icon name={ICONO_DEL_BOTON[clave]} size={TAMANO_ICONO.normal} color={color} />
                <Text maxFontSizeMultiplier={ancho < 400 ? 1 : undefined} style={[estilos.rotuloDelBoton, { color: encendido ? c.textStrong : c.textSoft, fontFamily: encendido ? fuentes.redondaFuerte : fuentes.redonda }]} numberOfLines={1}>
                  {ROTULO_CORTO[clave]}
                </Text>
                {valor === 'varia' ? <Text style={[estilos.varia, { color: c.goldInk }]}>Varía</Text> : null}
              </Presionable>
            );
          })}
        </View>
        {(['sonido', 'vibracion', 'voz'] as const).map(clave => {
          const mensaje = atenuada ? null : mensajeDe(clave);
          return mensaje ? (
            <Text key={clave} style={[estilos.mensaje, { color: mensaje.color }]} accessibilityLiveRegion={mensaje.vivo ? 'polite' : undefined}>
              {mensaje.texto}
            </Text>
          ) : null;
        })}
      </View>
    );
  }

  return (
    <View testID="como-suena" style={estilos.seccion}>
      <View style={estilos.rotulo}>
        <MicroLabel>{titulo}</MicroLabel>
      </View>

      {atenuada && (
        <View style={estilos.motivo} accessibilityLiveRegion="polite">
          <Text style={[estilos.motivoTitulo, { color: c.text }]}>{atenuada.titulo}</Text>
          <Text style={[estilos.motivoAyuda, { color: c.textSoft }]}>{atenuada.ayuda}</Text>
        </View>
      )}

      {(filas ?? filasDeComoSuena(habito)).map(({ clave, etiqueta, descripcion }, i) => {
        const esVoz = clave === 'voz';
        const valor: ValorDelInterruptorGrande = esVoz && vozPorElTono && mostrados.sonido === true ? true : mostrados[clave];
        const sinTocar = atenuada !== null || (esVoz && (vozDeshabilitada(mostrados) || vozPorElTono));
        const mensaje = atenuada ? null : mensajeDe(clave);
        return (
          <View
            key={clave}
            style={[i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.divider }]}
          >
            <InterruptorGrande
              testID={`como-suena-${clave}`}
              etiqueta={etiqueta}
              descripcion={descripcion}
              valor={valor}
              deshabilitado={sinTocar}
              onCambiar={() => alTocar(clave)}
            />
            {mensaje && (
              <Text
                style={[estilos.mensaje, { color: mensaje.color }]}
                accessibilityLiveRegion={mensaje.vivo ? 'polite' : undefined}
              >
                {mensaje.texto}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

/** Una de las flechas ‹ › del tono: 48 de toque. */
function FlechaDelTono({ sentido, onPress, color }: { sentido: 1 | -1; onPress: (sentido: 1 | -1) => void; color: string }) {
  return (
    <Presionable
      onPress={() => onPress(sentido)}
      accessibilityRole="button"
      accessibilityLabel={sentido === 1 ? 'Tono siguiente' : 'Tono anterior'}
      style={estilos.flechaDelTono}
    >
      <View style={sentido === -1 ? estilos.alReves : undefined}>
        <Icon name="chevron" size={TAMANO_ICONO.chico} color={color} />
      </View>
    </Presionable>
  );
}

const ICONO_DEL_BOTON: Readonly<Record<ClaveDeLaCombinacion, IconName>> = {
  sonido: 'bell',
  vibracion: 'activity',
  voz: 'audioLines',
  repetir: 'rotateCcw',
};

/** El rótulo del botón; el nombre completo («Voz que dice el hábito») lo oye el lector de pantalla. */
const ROTULO_CORTO: Readonly<Record<ClaveDeLaCombinacion, string>> = {
  sonido: 'Sonido',
  vibracion: 'Vibración',
  voz: 'Voz',
  repetir: 'Repetir',
};

const estilos = StyleSheet.create({
  // Las medidas y la letra (Nunito) del Horario del mockup `entrenar-nuevo-habito.html` (2026-12-21).
  botones: {},
  deQueDias: { fontFamily: fuentes.redonda, fontSize: 14.5, lineHeight: 19, letterSpacing: -0.3, marginTop: 10 },
  filaDelTono: { flexDirection: 'row', alignItems: 'center', minHeight: 67, borderTopWidth: 1 },
  escuchar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: -14 },
  discoDeEscuchar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  // Nunca se encoge: con la letra grande «Tono» se escribía hacia abajo. Lo que cede es el nombre, en dos renglones.
  rotuloDelTono: { flexGrow: 1, flexShrink: 0, fontFamily: fuentes.redondaFuerte, fontSize: 17.5, lineHeight: 23, letterSpacing: -0.5 },
  nombreDelTono: { flexShrink: 1, minWidth: 74, textAlign: 'center', fontFamily: fuentes.redonda, fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  flechaDelTono: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  alReves: { transform: [{ rotate: '180deg' }] },
  cuatro: { flexDirection: 'row' },
  celda: { flex: 1 },
  boton: { minHeight: 66, alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 6 },
  rotuloDelBoton: { fontSize: 14.5, lineHeight: 18, letterSpacing: -0.4 },
  varia: { fontSize: 11, lineHeight: 13, fontFamily: fuentes.media },
  seccion: { marginTop: 22 },
  rotulo: { minHeight: 24, justifyContent: 'center', marginBottom: 2 },
  motivo: { paddingVertical: 8, gap: 2 },
  motivoTitulo: { fontSize: 16, lineHeight: 22, fontFamily: fuentes.negrita, letterSpacing: 0 },
  motivoAyuda: { fontSize: 15, lineHeight: 21, fontFamily: fuentes.regular, letterSpacing: 0 },
  // La regla en línea: a 15 px, pegada a la fila que la causa y sin ícono de más.
  mensaje: { fontSize: 15, lineHeight: 21, fontFamily: fuentes.media, letterSpacing: 0, paddingBottom: 10, marginTop: -2 },
});
