/**
 * La música de la celebración, con `expo-audio` (spec 058 FR-031): NO suena con el teléfono en silencio y se mezcla con lo que la persona
 * ya escucha, sin cortarlo. El modo de audio es de toda la app: al salir se deja como lo usan los demás. Si algo falla, la escena sigue
 * sin música.
 */
import { useEffect, useRef } from 'react';
import type * as ModuloDeAudio from 'expo-audio';

export const VOLUMEN_DE_LA_MUSICA = 0.8;
export const BAJADA_DE_LA_MUSICA_MS = 300;
const PASOS_DE_LA_BAJADA = 6;
/** `expo-video` cambia la sesión de audio del iPhone en otro hilo al arrancar o parar (hasta unos 70 ms): el modo se pone después. */
export const ESPERA_A_LA_SESION_MS = 150;

const MODO_DE_LA_CELEBRACION = { playsInSilentMode: false, interruptionMode: 'mixWithOthers' } as const;
const MODO_DE_SIEMPRE = { playsInSilentMode: true, interruptionMode: 'mixWithOthers' } as const;

function intentar(que: () => unknown): void {
  try {
    const resultado = que();
    if (resultado instanceof Promise) resultado.catch(() => undefined);
  } catch {
    // Sin música: la escena sigue igual.
  }
}

function cargarAudio(): typeof ModuloDeAudio | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-audio') as typeof ModuloDeAudio;
  } catch {
    return null;
  }
}

export function MusicaDeLaEscena({
  fuente,
  empezo,
  cambiosDelVideo,
  silenciada,
  apagando,
}: {
  fuente: number;
  /** El video ya se está reproduciendo. */
  empezo: boolean;
  cambiosDelVideo: number;
  silenciada: boolean;
  apagando: boolean;
}) {
  const reproductor = useRef<ModuloDeAudio.AudioPlayer | null>(null);
  const sono = useRef(false);
  const actual = useRef({ silenciada, apagando });
  actual.current = { silenciada, apagando };

  useEffect(() => {
    const audio = cargarAudio();
    if (!audio) return undefined;
    intentar(() => {
      const nuevo = audio.createAudioPlayer(fuente);
      nuevo.volume = VOLUMEN_DE_LA_MUSICA;
      reproductor.current = nuevo;
    });
    return () => {
      intentar(() => reproductor.current?.remove());
      reproductor.current = null;
      sono.current = false;
      intentar(() => audio.setAudioModeAsync(MODO_DE_SIEMPRE));
    };
  }, [fuente]);

  useEffect(() => {
    if (!empezo) return undefined;
    const reloj = setTimeout(async () => {
      const audio = cargarAudio();
      if (!audio) return;
      try {
        await audio.setAudioModeAsync(MODO_DE_LA_CELEBRACION);
        const player = reproductor.current;
        /* Sin el modo puesto no se toca: sonaría con el teléfono en silencio. */
        if (!player || sono.current || actual.current.apagando) return;
        sono.current = true;
        player.muted = actual.current.silenciada;
        player.play();
      } catch {
        // Sin música.
      }
    }, ESPERA_A_LA_SESION_MS);
    return () => clearTimeout(reloj);
  }, [empezo, cambiosDelVideo]);

  useEffect(() => {
    intentar(() => {
      if (reproductor.current) reproductor.current.muted = silenciada;
    });
  }, [silenciada]);

  useEffect(() => {
    if (!apagando) return undefined;
    let paso = 0;
    const reloj = setInterval(() => {
      paso += 1;
      intentar(() => {
        const player = reproductor.current;
        if (!player) return;
        player.volume = VOLUMEN_DE_LA_MUSICA * Math.max(0, 1 - paso / PASOS_DE_LA_BAJADA);
        if (paso >= PASOS_DE_LA_BAJADA) player.pause();
      });
      if (paso >= PASOS_DE_LA_BAJADA) clearInterval(reloj);
    }, BAJADA_DE_LA_MUSICA_MS / PASOS_DE_LA_BAJADA);
    return () => clearInterval(reloj);
  }, [apagando]);

  return null;
}
