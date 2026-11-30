import { useEffect, useSyncExternalStore } from 'react';

import { getTokenSesion } from '../../../services/http/apiClient';
import { almacen } from '../../sinRed/almacen';
import { consultarReglas, esFuncionalidadAusente } from '../api/moderacionApi';
import type { DestinoDeModeracion, ReglasDeLaComunidad } from '../types/moderacion.types';
import { claveDeNormasAceptadas, debePedirNormas, leerNormasAceptadas } from '../utils/normasAceptadas';

/**
 * El estado de «denunciar y bloquear» que comparten la Comunidad, el chat y las hojas (spec 061). Sin contexto ni
 * proveedor nuevo: el mismo patrón de emisor de pocas líneas que `avisarMuroModerado`.
 *
 * - **Si el servidor lo ofrece.** Se pregunta una vez por sesión con `GET /api/v1/community/rules`: un 404 o un
 *   interruptor apagado dejan `ofrecido = 'no'` y la funcionalidad no se dibuja (el backend se despliega aparte de la app);
 *   un fallo de red no decide nada y se vuelve a preguntar la próxima vez.
 * - **Las hojas.** Los «…» llaman a {@link abrirOpcionesDeModeracion}; una sola `HojasDeModeracion` montada en la Comunidad las dibuja.
 * - **Las normas.** {@link pedirNormas} es la compuerta de «Publicar», «Comentar» y «Enviar»: resuelve `true` si se puede seguir.
 */

export type OfrecidoPorElServidor = 'desconocido' | 'si' | 'no';

type Estado = {
  sesion: string | null;
  ofrecido: OfrecidoPorElServidor;
  reglas: ReglasDeLaComunidad | null;
  aceptadaEnElTelefono: boolean;
};

let estado: Estado = { sesion: null, ofrecido: 'desconocido', reglas: null, aceptadaEnElTelefono: false };
const oyentes = new Set<() => void>();
let leyendo: Promise<void> | null = null;

function poner(siguiente: Estado): void {
  estado = siguiente;
  oyentes.forEach(o => o());
}

export function leerEstadoDeModeracion(): Estado {
  return estado;
}

function suscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

/** Pregunta si el servidor ofrece denunciar y bloquear y trae las normas. Una sola lectura a la vez; cambiar de sesión la repite. */
export function cargarDisponibilidadDeModeracion(usuarioId: string | null | undefined): Promise<void> {
  const sesion = getTokenSesion();
  if (!sesion) return Promise.resolve();
  if (estado.sesion !== sesion) poner({ sesion, ofrecido: 'desconocido', reglas: null, aceptadaEnElTelefono: false });
  if (estado.ofrecido !== 'desconocido') return Promise.resolve();
  if (leyendo) return leyendo;
  leyendo = (async () => {
    try {
      const reglas = await consultarReglas();
      let local = false;
      try {
        // Sin id de usuario (Administración solo pregunta si el servidor ofrece esto) no se lee lo recordado.
        if (usuarioId) local = leerNormasAceptadas(await almacen().getItem(claveDeNormasAceptadas(usuarioId, reglas.version)));
      } catch {
        local = false;
      }
      if (getTokenSesion() === sesion) poner({ sesion, ofrecido: 'si', reglas, aceptadaEnElTelefono: local });
    } catch (error) {
      // Solo «no lo ofrece» es una respuesta; un fallo de red o un 500 se deja como «no se sabe» y se reintenta.
      if (esFuncionalidadAusente(error) && getTokenSesion() === sesion) {
        poner({ sesion, ofrecido: 'no', reglas: null, aceptadaEnElTelefono: false });
      }
    } finally {
      leyendo = null;
    }
  })();
  return leyendo;
}

/** Lo que leen las pantallas: ¿se dibuja la funcionalidad? y las normas vigentes. Dispara la lectura al montarse. */
export function useModeracionOfrecida(usuarioId: string | null | undefined): { ofrecida: boolean; reglas: ReglasDeLaComunidad | null } {
  const actual = useSyncExternalStore(suscribir, leerEstadoDeModeracion, leerEstadoDeModeracion);
  useEffect(() => {
    void cargarDisponibilidadDeModeracion(usuarioId);
  }, [usuarioId]);
  return { ofrecida: actual.ofrecido === 'si', reglas: actual.reglas };
}

/** Marca que esta cuenta aceptó las normas (el servidor ya lo confirmó): vale en el acto y se recuerda en el teléfono. */
export function marcarNormasAceptadas(usuarioId: string): void {
  const reglas = estado.reglas;
  if (!reglas) return;
  poner({ ...estado, reglas: { ...reglas, aceptada: true }, aceptadaEnElTelefono: true });
  void almacen()
    .setItem(claveDeNormasAceptadas(usuarioId, reglas.version), '1')
    .catch(() => undefined);
}

// --- Las hojas -----------------------------------------------------------------------------------------------------

export type EventoDeHoja =
  | { tipo: 'opciones'; destino: DestinoDeModeracion }
  | { tipo: 'denuncia'; destino: DestinoDeModeracion }
  | { tipo: 'normas' }
  | { tipo: 'normas-y-contacto' }
  | { tipo: 'bloqueadas' };

const oyentesDeHojas = new Set<(e: EventoDeHoja) => void>();

export function escucharHojasDeModeracion(oyente: (e: EventoDeHoja) => void): () => void {
  oyentesDeHojas.add(oyente);
  return () => {
    oyentesDeHojas.delete(oyente);
  };
}

function emitir(e: EventoDeHoja): void {
  oyentesDeHojas.forEach(o => o(e));
}

/** El «…» de una publicación, un comentario, un mensaje o una persona. */
export function abrirOpcionesDeModeracion(destino: DestinoDeModeracion): void {
  emitir({ tipo: 'opciones', destino });
}

export function abrirDenuncia(destino: DestinoDeModeracion): void {
  emitir({ tipo: 'denuncia', destino });
}

export function abrirNormasYContacto(): void {
  emitir({ tipo: 'normas-y-contacto' });
}

export function abrirPersonasBloqueadas(): void {
  emitir({ tipo: 'bloqueadas' });
}

// --- La compuerta de las normas ------------------------------------------------------------------------------------

let normasPendientes: Promise<boolean> | null = null;
let resolverNormas: ((seguir: boolean) => void) | null = null;

/**
 * Antes de publicar, comentar o escribirle a una persona: `true` si se puede seguir (ya aceptó, o el servidor no lo ofrece);
 * si no, abre la hoja «Normas de la comunidad» y espera: `true` al aceptar, `false` con «Ahora no». Un segundo toque mientras
 * la hoja está abierta comparte la misma espera (un toque, una hoja).
 */
export function pedirNormas(): Promise<boolean> {
  const e = estado;
  const hace = debePedirNormas({
    disponible: e.ofrecido === 'si' && e.reglas !== null,
    aceptadaEnElServidor: e.reglas?.aceptada === true,
    aceptadaEnElTelefono: e.aceptadaEnElTelefono,
    borrador: e.reglas?.borrador,
    exigidas: e.reglas?.exigidas,
  });
  if (!hace) return Promise.resolve(true);
  if (normasPendientes) return normasPendientes;
  normasPendientes = new Promise<boolean>(resolver => {
    resolverNormas = resolver;
  });
  emitir({ tipo: 'normas' });
  return normasPendientes;
}

/** Lo llama la hoja de normas al terminar. */
export function terminarNormas(seguir: boolean): void {
  const r = resolverNormas;
  normasPendientes = null;
  resolverNormas = null;
  r?.(seguir);
}

/** Solo para pruebas. */
export function _reiniciarModeracion(): void {
  estado = { sesion: null, ofrecido: 'desconocido', reglas: null, aceptadaEnElTelefono: false };
  leyendo = null;
  normasPendientes = null;
  resolverNormas = null;
  oyentes.clear();
  oyentesDeHojas.clear();
}

/** Solo para pruebas: deja el estado como si el servidor ya hubiera contestado. */
export function _ponerEstadoDeModeracion(parcial: Partial<Estado>): void {
  poner({ ...estado, ...parcial });
}
