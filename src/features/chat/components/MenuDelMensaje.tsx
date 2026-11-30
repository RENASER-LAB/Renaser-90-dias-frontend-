import { fuentes } from '../../../theme/fuentes';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { Icon, type IconName } from '../../../components/Icon';
import type { ChatMessage } from '../../../screens/ComunidadScreen';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';
import { citaDeMensajeCargado, textoParaCopiar } from '../utils/citaDelMensaje';

/**
 * Lo que se puede hacer con un mensaje al mantenerlo presionado (pedido del dueño, 2026-10-05): una
 * hoja desde abajo, la misma de los selectores, con «Responder» y «Copiar».
 *
 * - **Responder** siempre (también a un mensaje del programa o a uno propio).
 * - **Denunciar mensaje** (spec 061) solo si es de otra persona y el servidor lo ofrece.
 * - **Copiar** solo si hay texto que alguien escribió ({@link textoParaCopiar}) y el teléfono puede
 *   copiar: un binario sin `expo-clipboard` no lo ofrece (ver `utils/portapapeles.ts`).
 *
 * Cada fila mide 52 px, con el ícono a la izquierda y la palabra en tamaño de lectura; al apoyar el
 * dedo se tiñe, como las filas de las listas del sistema. Elegir vibra con el «tic» de selección.
 * El título dice de quién es el mensaje y el subtítulo, qué decía: así se sabe sobre qué se actúa.
 */
export interface AccionesDelMensaje {
  alResponder: (mensaje: ChatMessage) => void;
  alCopiar: (texto: string) => void;
  /** Si este binario puede copiar al portapapeles. */
  puedeCopiar: boolean;
  /** Spec 061: «Denunciar mensaje». Sin él (el servidor no lo ofrece) la fila no existe. */
  alDenunciar?: (mensaje: ChatMessage) => void;
}

/** Spec 061: solo se denuncia lo que escribió OTRA persona: ni lo propio ni lo del programa. */
export function sePuedeDenunciarElMensaje(mensaje: ChatMessage): boolean {
  return !mensaje.isMe && !mensaje.esDelPrograma && !!mensaje.senderId;
}

export function opcionesDelMensaje(
  mensaje: ChatMessage,
  puedeCopiar: boolean,
  puedeDenunciar = false,
): ('responder' | 'copiar' | 'denunciar')[] {
  // Spec 061: lo tapado de alguien bloqueado ni se responde ni se copia; solo se puede denunciar.
  if (mensaje.bloqueado) return puedeDenunciar ? ['denunciar'] : ['responder'];
  const filas: ('responder' | 'copiar' | 'denunciar')[] = puedeCopiar && textoParaCopiar(mensaje) ? ['responder', 'copiar'] : ['responder'];
  if (puedeDenunciar && sePuedeDenunciarElMensaje(mensaje)) filas.push('denunciar');
  return filas;
}

export function MenuDelMensaje({
  mensaje,
  alCerrar,
  alResponder,
  alCopiar,
  puedeCopiar,
  alDenunciar,
  alTerminarDeCerrar,
}: AccionesDelMensaje & {
  /** El mensaje del menú; `null` con la hoja cerrada. */
  mensaje: ChatMessage | null;
  alCerrar: () => void;
  /** La hoja ya bajó y se fue: ahí recién se puede abrir el teclado del campo (ver `HojaDesdeAbajo`). */
  alTerminarDeCerrar?: () => void;
}) {
  const cita = mensaje ? citaDeMensajeCargado(mensaje) : null;
  const opciones = mensaje ? opcionesDelMensaje(mensaje, puedeCopiar, !!alDenunciar) : [];
  const elegir = (accion: 'responder' | 'copiar' | 'denunciar') => {
    if (!mensaje) return;
    tacto.seleccion();
    if (accion === 'responder') {
      alResponder(mensaje);
    } else if (accion === 'denunciar') {
      alDenunciar?.(mensaje);
    } else {
      const texto = textoParaCopiar(mensaje);
      if (texto) alCopiar(texto);
    }
  };
  return (
    <HojaDesdeAbajo
      visible={mensaje !== null}
      alCerrar={alCerrar}
      alTerminarDeCerrar={alTerminarDeCerrar}
      titulo={cita ? (cita.esMia ? 'Tu mensaje' : `Mensaje de ${cita.autor}`) : 'Mensaje'}
      subtitulo={cita?.resumen}
      etiquetaCerrar="Cerrar las opciones del mensaje"
    >
      <View style={styles.lista}>
        {opciones.map(accion => (
          <FilaDeAccion
            key={accion}
            icono={accion === 'responder' ? 'reply' : accion === 'copiar' ? 'copy' : 'flag'}
            etiqueta={accion === 'responder' ? 'Responder' : accion === 'copiar' ? 'Copiar' : 'Denunciar mensaje'}
            peligro={accion === 'denunciar'}
            alTocar={() => elegir(accion)}
          />
        ))}
      </View>
    </HojaDesdeAbajo>
  );
}

function FilaDeAccion({ icono, etiqueta, alTocar, peligro = false }: { icono: IconName; etiqueta: string; alTocar: () => void; peligro?: boolean }) {
  const { c, t } = useTheme();
  return (
    <Pressable
      onPress={alTocar}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      style={({ pressed }) => [styles.fila, { backgroundColor: pressed ? c.goldWash : 'transparent' }]}
    >
      <Icon name={icono} size={22} color={peligro ? c.danger : c.goldInk} />
      <Text style={[t.body, styles.etiqueta, { color: peligro ? c.danger : c.textStrong }]}>{etiqueta}</Text>
      <View style={[styles.divisor, { backgroundColor: c.divider }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lista: {
    paddingBottom: 4,
  },
  fila: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 16,
  },
  etiqueta: {
    flex: 1,
    fontSize: 17,
    fontFamily: fuentes.media,
  },
  divisor: {
    position: 'absolute',
    left: 58,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
