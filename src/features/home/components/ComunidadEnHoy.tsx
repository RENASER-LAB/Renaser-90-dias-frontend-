import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { AvatarPersona } from '../../../components/ui';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { FotoMuro } from '../../community/components/FotoMuro';
import type { WallPost } from '../../community/types/community.types';
import { tiempoRelativo } from '../../community/utils/tiempoRelativo';
import { cuandoEsElEvento } from '../utils/cuandoEsElEvento';
import type { ProximoEventoApi } from '../types/home.types';
import { TituloDeSeccionDeHoy } from './TituloDeSeccionDeHoy';

/**
 * «Comunidad» de Hoy (mockup `hoy-fenix.html`): la última evidencia real del Muro (quién, cuándo, qué dijo y su foto) y, debajo, la fila del
 * próximo evento. Las publicaciones de solo texto no llegan aquí (`useUltimaPublicacionMuro`).
 */
export function ComunidadEnHoy({
  publicacion,
  cargando,
  evento,
  onIrAlMuro,
  onAbrirPublicacion,
  onAbrirEvento,
}: {
  publicacion: WallPost | null;
  cargando: boolean;
  /** `null` = no hay, o a esta cuenta no le toca Eventos. */
  evento: ProximoEventoApi | null;
  onIrAlMuro: () => void;
  onAbrirPublicacion: (id: string) => void;
  onAbrirEvento: (id: string) => void;
}) {
  const { c, t } = useTheme();
  const autor = publicacion?.authorName?.trim() || 'Miembro Renaser';
  const media = publicacion?.media[0];
  const fotos = publicacion?.media.length ?? 0;
  const [cuando, hora] = evento ? separarCuando(cuandoEsElEvento(evento.iniciaEn)) : ['', ''];

  return (
    <View style={estilos.bloque}>
      <TituloDeSeccionDeHoy titulo="Comunidad" enlace="Ir al Muro" onPress={onIrAlMuro} />
      {publicacion ? (
        <Presionable
          onPress={() => onAbrirPublicacion(publicacion.id)}
          accessibilityRole="button"
          accessibilityLabel={`Abrir la última evidencia de ${publicacion.authorName || 'la comunidad'}`}
          style={estilos.publicacion}
        >
          <View style={estilos.autor}>
            <AvatarPersona nombre={autor} avatarUrl={publicacion.authorAvatarUrl} size={42} />
            <View style={estilos.textos}>
              <Text style={[estilos.nombre, { color: c.textStrong }]} numberOfLines={1}>
                {autor}
              </Text>
              <Text style={[t.small, { color: c.textSoft }]}>
                {[publicacion.programDay ? `Día ${publicacion.programDay}` : null, tiempoRelativo(publicacion.createdAt)].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </View>
          <Text style={[t.body, { color: publicacion.text?.trim() ? c.text : c.textSoft, fontSize: 14 }]} numberOfLines={3}>
            {publicacion.text?.trim() || 'Compartió una evidencia sin texto.'}
          </Text>
          {media ? (
            <View style={[estilos.foto, { backgroundColor: c.cardBgAlt, borderColor: c.divider }]}>
              <Icon name={media.mimeType.startsWith('video/') ? 'video' : 'image'} size={TAMANO_ICONO.grande} color={c.textSoft} />
              <FotoMuro url={media.thumbnailUrl ?? media.url} urlRespaldo={media.url} mimeType={media.mimeType} radioBorde={18} colorFondo={c.cardBgAlt} />
              {fotos > 1 ? (
                <View style={[estilos.cuenta, { backgroundColor: c.velo }]}>
                  <Text style={[t.small, estilos.textoDeLaCuenta]}>{`${fotos} fotos`}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </Presionable>
      ) : cargando ? (
        <View style={estilos.cargando}>
          <Text style={[t.small, { color: c.textSoft }]}>Cargando actividad del muro...</Text>
        </View>
      ) : null}
      {evento ? (
        <Presionable
          onPress={() => onAbrirEvento(evento.eventoId)}
          accessibilityRole="button"
          accessibilityLabel={`Ver el evento ${evento.titulo}, ${cuandoEsElEvento(evento.iniciaEn)}`}
          style={[estilos.evento, { borderBottomColor: c.divider }]}
        >
          <View style={[estilos.disco, { backgroundColor: c.goldWash }]}>
            <Icon name="calendar" size={TAMANO_ICONO.chico} color={c.goldInk} />
          </View>
          <View style={estilos.textos}>
            <Text style={[estilos.nombre, { color: c.textStrong }]}>{evento.titulo}</Text>
            <Text style={[t.small, { color: c.textSoft }]}>{`Próximo evento · ${cuando}`}</Text>
          </View>
          <Text style={[t.small, estilos.hora, { color: c.goldInk }]}>{hora}</Text>
          <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.chevron} />
        </Presionable>
      ) : null}
    </View>
  );
}

/** «Hoy · 20:00» → `['Hoy', '20:00']`. */
export function separarCuando(texto: string): [string, string] {
  const [cuando, hora = ''] = texto.split(' · ');
  return [cuando, hora];
}

const estilos = StyleSheet.create({
  bloque: { gap: 6 },
  publicacion: { gap: 11, paddingVertical: 6 },
  autor: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  textos: { flex: 1, gap: 2 },
  nombre: { fontFamily: fuentes.seminegrita, fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  foto: { width: '100%', aspectRatio: 354 / 262, borderRadius: 18, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  cuenta: { position: 'absolute', left: 13, bottom: 13, borderRadius: 19, paddingHorizontal: 12, paddingVertical: 6 },
  /* Blanco sobre el velo oscuro de la foto, en los dos modos. */
  textoDeLaCuenta: { color: '#FFFFFF', fontFamily: fuentes.seminegrita, fontSize: 12 },
  cargando: { minHeight: 48, justifyContent: 'center' },
  evento: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, borderBottomWidth: 1 },
  disco: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  hora: { fontFamily: fuentes.seminegrita, fontVariant: ['tabular-nums'] },
});
