/**
 * El video de la escena, con su música. `expo-video` es un módulo nativo y una instalación anterior de la app no lo trae: se pregunta antes
 * (`hayVideoNativo`) y se carga recién al usarlo; si no está o falla, la pantalla muestra el último cuadro.
 *
 * Audio: se mezcla con lo que la persona ya escucha, sin cortarlo (`mixWithOthers`). `expo-video` pone en iOS la sesión en «reproducción»,
 * que suena aunque el iPhone esté en silencio; no hay opción para cambiarlo (lo que manda es el botón de silenciar).
 */
import { requireOptionalNativeModule } from 'expo';
import React, { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export const VOLUMEN_DE_LA_MUSICA = 0.8;
export const BAJADA_DE_LA_MUSICA_MS = 300;
const PASOS_DE_LA_BAJADA = 6;

export function hayVideoNativo(): boolean {
  try {
    return requireOptionalNativeModule('ExpoVideo') != null;
  } catch {
    return false;
  }
}

interface Props {
  fuente: number;
  silenciada: boolean;
  /** Al saltar o cerrar: la música baja en ~300 ms y recién entonces se pausa. */
  apagando: boolean;
  estilo: StyleProp<ViewStyle>;
  alAvanzar: (segundos: number) => void;
  alFallar: () => void;
}

function Video({ fuente, silenciada, apagando, estilo, alAvanzar, alFallar }: Props) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useVideoPlayer, VideoView } = require('expo-video') as typeof import('expo-video');
  const player = useVideoPlayer(fuente, p => {
    p.loop = false;
    p.audioMixingMode = 'mixWithOthers';
    p.volume = VOLUMEN_DE_LA_MUSICA;
    p.muted = silenciada;
    p.showNowPlayingNotification = false;
    p.timeUpdateEventInterval = 0.1;
    p.play();
  });
  const avisos = useRef({ alAvanzar, alFallar });
  avisos.current = { alAvanzar, alFallar };

  useEffect(() => {
    const tiempo = player.addListener('timeUpdate', e => avisos.current.alAvanzar(e.currentTime));
    const fin = player.addListener('playToEnd', () => avisos.current.alAvanzar(Number.POSITIVE_INFINITY));
    const estado = player.addListener('statusChange', e => {
      if (e.status === 'error') avisos.current.alFallar();
    });
    return () => {
      tiempo.remove();
      fin.remove();
      estado.remove();
    };
  }, [player]);

  useEffect(() => {
    player.muted = silenciada;
  }, [player, silenciada]);

  useEffect(() => {
    if (!apagando) return undefined;
    let paso = 0;
    const reloj = setInterval(() => {
      paso += 1;
      try {
        player.volume = VOLUMEN_DE_LA_MUSICA * Math.max(0, 1 - paso / PASOS_DE_LA_BAJADA);
        if (paso >= PASOS_DE_LA_BAJADA) player.pause();
      } catch {
        // El reproductor ya se soltó al desmontar: no hay nada que bajar.
      }
      if (paso >= PASOS_DE_LA_BAJADA) clearInterval(reloj);
    }, BAJADA_DE_LA_MUSICA_MS / PASOS_DE_LA_BAJADA);
    return () => clearInterval(reloj);
  }, [apagando, player]);

  return (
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
