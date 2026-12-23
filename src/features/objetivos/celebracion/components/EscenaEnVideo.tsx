/**
 * La escena: el video, siempre mudo, y su música aparte (`MusicaDeLaEscena`). `expo-video` es un módulo nativo y una instalación anterior
 * de la app no lo trae: se pregunta antes (`hayVideoNativo`) y se carga recién al usarlo; si no está o falla, la pantalla muestra el último
 * cuadro. La música arranca cuando el video empieza de verdad a reproducirse.
 */
import { requireOptionalNativeModule } from 'expo';
import React, { useEffect, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { BAJADA_DE_LA_MUSICA_MS, MusicaDeLaEscena } from './MusicaDeLaEscena';

export function hayVideoNativo(): boolean {
  try {
    return requireOptionalNativeModule('ExpoVideo') != null;
  } catch {
    return false;
  }
}

interface Props {
  fuente: number;
  musica: number;
  silenciada: boolean;
  /** Al saltar o cerrar: la música baja en ~300 ms y recién entonces se pausa todo. */
  apagando: boolean;
  estilo: StyleProp<ViewStyle>;
  alAvanzar: (segundos: number) => void;
  alFallar: () => void;
}

function Video({ fuente, musica, silenciada, apagando, estilo, alAvanzar, alFallar }: Props) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useVideoPlayer, VideoView } = require('expo-video') as typeof import('expo-video');
  const player = useVideoPlayer(fuente, p => {
    p.loop = false;
    /* Mudo: en iOS `expo-video` pone la sesión en «reproducción», que ignora el modo silencio. */
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers';
    p.showNowPlayingNotification = false;
    p.timeUpdateEventInterval = 0.1;
    p.play();
  });
  const avisos = useRef({ alAvanzar, alFallar });
  avisos.current = { alAvanzar, alFallar };

  /* `empezo`: el video se movió de verdad. `cambios`: cada vez que arranca o para, `expo-video` toca la sesión de audio del iPhone. */
  const [{ empezo, cambios }, setReproduccion] = useState({ empezo: false, cambios: 0 });

  useEffect(() => {
    const andando = player.addListener('playingChange', e => setReproduccion(r => ({ empezo: r.empezo || e.isPlaying, cambios: r.cambios + 1 })));
    const tiempo = player.addListener('timeUpdate', e => avisos.current.alAvanzar(e.currentTime));
    const fin = player.addListener('playToEnd', () => avisos.current.alAvanzar(Number.POSITIVE_INFINITY));
    const estado = player.addListener('statusChange', e => {
      if (e.status === 'error') avisos.current.alFallar();
    });
    return () => {
      andando.remove();
      tiempo.remove();
      fin.remove();
      estado.remove();
    };
  }, [player]);

  useEffect(() => {
    if (!apagando) return undefined;
    const reloj = setTimeout(() => {
      try {
        player.pause();
      } catch {
        // El reproductor ya se soltó al desmontar.
      }
    }, BAJADA_DE_LA_MUSICA_MS);
    return () => clearTimeout(reloj);
  }, [apagando, player]);

  return (
    <>
    <MusicaDeLaEscena fuente={musica} empezo={empezo} cambiosDelVideo={cambios} silenciada={silenciada} apagando={apagando} />
    <VideoView
      player={player}
      style={estilo}
      contentFit="cover"
      nativeControls={false}
      allowsPictureInPicture={false}
      surfaceType="textureView"
      accessible={false}
      pointerEvents="none"
    />
    </>
  );
}

/** Un fallo al dibujar el video (módulo a medias) nunca cierra la app: se avisa y queda el último cuadro. */
export class EscenaEnVideo extends React.Component<Props, { rota: boolean }> {
  state = { rota: false };

  static getDerivedStateFromError() {
    return { rota: true };
  }

  componentDidCatch() {
    this.props.alFallar();
  }

  render() {
    return this.state.rota ? null : <Video {...this.props} />;
  }
}
