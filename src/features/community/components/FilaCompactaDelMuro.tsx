// pedido del dueño 2026-11-05 muro compacto
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { AvatarPersona } from '../../../components/ui';
import type { PostItem } from '../../../screens/ComunidadScreen';
import { useTheme } from '../../../theme/ThemeContext';
import { fuentes } from '../../../theme/fuentes';
import { space } from '../../../theme/tokens';
import { useFuncionalidad } from '../../plataforma/estado/useFuncionalidad';
import { CLAVES } from '../../plataforma/utils/clavesDeLaApp';
import {
  LINEAS_DE_LA_FILA,
  etiquetaDeComentarios,
  etiquetaDeLaFila,
  vistaDeLaFilaCompacta,
} from '../utils/filaCompactaDelMuro';
import { lineaDelAutor } from '../utils/lineaDelAutor';
import { BotonMasOpciones } from '../../moderacion/components/BotonMasOpciones';
import { veMasOpciones } from '../../moderacion/utils/reglasDeBloqueo';
import { FotoMuro } from './FotoMuro';

/** Lo que una fila le pide a la pantalla. Llega como UN objeto estable, para que `memo` sirva. */
export type AccionesDeLaFila = {
  /** Abre la publicación completa (la tarjeta de siempre). `conComentarios` la abre con los comentarios a la vista. */
  abrir: (postId: string, conComentarios?: boolean) => void;
  alternarLike: (postId: string) => void;
  /** El «…» de moderación (solo ADMIN y ALCHEMIST, ver `puedeModerar`). */
  moderar: (postId: string) => void;
  /** Spec 048 fase 2 (D19): borrar la publicación que espera señal, antes de que salga. */
  borrarEnEspera?: (idCliente: string) => void;
};

type Props = {
  post: PostItem;
  /** La publicación a la que se llegó desde Hoy: borde dorado, como en la tarjeta. */
  destacada: boolean;
  /** Dibuja el «…» de moderación. Solo `true` para ADMIN y ALCHEMIST (`usePuedeModerarElMuro`), igual que en la tarjeta. */
  puedeModerar?: boolean;
  /** Spec 061: el «…» de «Más opciones» (denunciar y bloquear) en lo de otra persona. Solo si el servidor lo ofrece. */
  masOpciones?: boolean;
  /** Quién mira, para no ofrecerle denunciar lo suyo. */
  miId?: string | null;
  acciones: AccionesDeLaFila;
};

/**
 * Una publicación en la lista del Muro (rediseño del 2026-12-14, mockup `aprendiz.html` del dueño): quién, «Día 18 · Hace 12 min» y el «…»;
 * el texto cortado a tres líneas; la primera foto a todo el ancho (con «+N» si hay más) y, al pie, el corazón y los comentarios. Sin tarjeta:
 * una línea separa una publicación de otra. Tocarla abre la publicación completa (`TarjetaPublicacionMuro`).
 *
 * > **Corregido 2026-12-14.** Era una tarjeta estilo Skool con la foto en miniatura de 66 a la derecha (2026-11-05).
 *
 * Sin animación propia: se toca decenas de veces por visita. Solo el hundimiento de `Presionable`.
 */
function FilaCompactaDelMuroBase({ post, destacada, puedeModerar = false, masOpciones = false, miId = null, acciones }: Props) {
  const { c, t } = useTheme();
  const reacciones = useFuncionalidad(CLAVES.muroReacciones);
  const comentarios = useFuncionalidad(CLAVES.muroComentarios);
  const vista = vistaDeLaFilaCompacta(post);
  const leGusta = post.userReaction === 'like';
  /* Una publicación que todavía se está subiendo no tiene id del servidor: no se abre ni se modera. */
  const abrible = !post.pendiente;

  return (
    <Presionable
      onPress={abrible ? () => acciones.abrir(post.id) : undefined}
      disabled={!abrible}
      escalaAlApretar={0.985}
      accessibilityRole="button"
      accessibilityLabel={etiquetaDeLaFila(post)}
      style={[
        estilos.fila,
        { borderBottomColor: c.divider },
        destacada && { backgroundColor: c.goldWash, borderRadius: space.radiusSm },
        // La que espera señal se lee entera (su aviso y «Borrar»); la que está subiendo, atenuada.
        post.pendiente && { opacity: post.enEsperaDeSenal ? 0.85 : 0.55 },
      ]}
    >
      <View style={estilos.cabecera}>
        <View style={estilos.autor}>
          <AvatarPersona nombre={post.author} avatarUrl={post.avatarUrl} size={42} />
          <View style={estilos.autorTextos}>
            <Text numberOfLines={2} style={[t.cardTitle, { color: c.textStrong }]}>
              {post.author}
            </Text>
            {/* Spec 046: el equipo ve también el nombre real de quien usa sobrenombre. */}
            {post.nombreReal ? (
              <Text numberOfLines={1} style={[t.small, { color: c.textSoft }]} testID="nombre-real-del-autor">
                {post.nombreReal}
              </Text>
            ) : null}
            <Text numberOfLines={1} style={[t.small, { color: c.textSoft }]}>
              {lineaDelAutor(post.diaPrograma !== null ? `Día ${post.diaPrograma}` : null, lineaDelAutor(post.cell, post.timeAgo))}
            </Text>
          </View>
        </View>
        <View style={estilos.insigniaYModerar}>
          {puedeModerar && abrible ? (
            <Presionable
              onPress={() => acciones.moderar(post.id)}
              accessibilityRole="button"
              accessibilityLabel="Opciones de moderación"
              style={estilos.botonModerar}
            >
              <Icon name="ellipsis" size={TAMANO_ICONO.grande} color={c.textSoft} />
            </Presionable>
          ) : null}
          {veMasOpciones({ ofrecida: masOpciones, puedeModerar, miId, autorId: post.autorId, pendiente: !abrible }) ? (
            <BotonMasOpciones destino={{ tipo: 'PUBLICACION', objetivoId: post.id, autorId: post.autorId ?? null, autorNombre: post.author }} />
          ) : null}
        </View>
      </View>

      {post.text ? (
        <Text numberOfLines={LINEAS_DE_LA_FILA} style={[t.body, estilos.texto, { color: c.text }]}>
          {post.text}
        </Text>
      ) : null}
      {vista.miniatura ? (
        /* La foto, a todo el ancho (2026-12-14). La miniatura de la spec 049 sale al instante y la completa la reemplaza al llegar. */
        <View style={[estilos.foto, { backgroundColor: c.placeholderA }]} testID="foto-del-muro">
          {vista.miniatura.mimeType.startsWith('video/') ? <Icon name="video" size={TAMANO_ICONO.grande} color={c.goldInk} /> : null}
          <FotoMuro
            url={vista.miniatura.respaldo}
            urlPrevia={vista.miniatura.url}
            mimeType={vista.miniatura.mimeType}
            radioBorde={RADIO_DE_LA_FOTO}
            colorFondo={c.placeholderA}
          />
          {vista.fotosDeMas > 0 ? (
            <View style={estilos.chapaDeMas} accessibilityLabel={`${vista.fotosDeMas} fotos más`}>
              <Text style={estilos.chapaDeMasTexto}>+{vista.fotosDeMas}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {post.enEsperaDeSenal ? (
        <View style={estilos.pie}>
          <Presionable
            onPress={() => acciones.borrarEnEspera?.(post.enEsperaDeSenal!)}
            accessibilityRole="button"
            accessibilityLabel="Borrar esta publicación antes de que se publique"
            hitSlop={8}
            style={estilos.botonDelPie}
          >
            <Icon name="trash" size={TAMANO_ICONO.chico} color={c.textSoft} />
            <Text style={[t.small, { color: c.textSoft }]}>Borrar</Text>
          </Presionable>
        </View>
      ) : (
      <View style={estilos.pie}>
        {reacciones.disponible ? (
          <Pressable
            onPress={() => acciones.alternarLike(post.id)}
            disabled={!abrible}
            accessibilityRole="button"
            accessibilityLabel={leGusta ? `Quitar me gusta. ${post.likes}` : `Me gusta. ${post.likes}`}
            accessibilityState={{ selected: leGusta }}
            style={({ pressed }) => [
              estilos.botonDelPie,
              (leGusta || pressed) && { backgroundColor: c.goldWash },
            ]}
          >
            <Icon name="heart" size={TAMANO_ICONO.normal} color={leGusta ? c.goldInk : c.textStrong} />
            <Text
              style={[
                t.small,
                estilos.cifra,
                leGusta ? { color: c.goldInk, fontFamily: fuentes.negrita } : { color: c.textStrong },
              ]}
            >
              {post.likes}
            </Text>
          </Pressable>
        ) : null}
        {comentarios.disponible ? (
          <Pressable
            onPress={abrible ? () => acciones.abrir(post.id, true) : undefined}
            disabled={!abrible}
            accessibilityRole="button"
            accessibilityLabel={etiquetaDeComentarios(vista.comentarios)}
            style={({ pressed }) => [estilos.botonDelPie, pressed && { backgroundColor: c.goldWash }]}
          >
            <Icon name="messageCircle" size={TAMANO_ICONO.normal} color={c.textStrong} />
            <Text style={[t.small, estilos.cifra, { color: c.textStrong }]}>{vista.comentarios}</Text>
          </Pressable>
        ) : null}
      </View>
      )}
    </Presionable>
  );
}

export const FilaCompactaDelMuro = memo(FilaCompactaDelMuroBase);

const RADIO_DE_LA_FOTO = 18;

const estilos = StyleSheet.create({
  fila: { borderBottomWidth: 1, paddingBottom: 4 },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingTop: 8, paddingBottom: 11 },
  autor: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  autorTextos: { flexShrink: 1, minWidth: 0 },
  insigniaYModerar: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0 },
  botonModerar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginVertical: -6, marginRight: -12 },
  texto: { letterSpacing: -0.2 },
  foto: { width: '100%', aspectRatio: 1.35, borderRadius: RADIO_DE_LA_FOTO, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  chapaDeMas: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
  },
  chapaDeMasTexto: { color: '#FFFFFF', fontSize: 12, fontFamily: fuentes.negrita, fontVariant: ['tabular-nums'] },
  pie: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, marginLeft: -10 },
  botonDelPie: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 10,
    borderRadius: space.radiusSm,
  },
  cifra: { fontVariant: ['tabular-nums'] },
});
