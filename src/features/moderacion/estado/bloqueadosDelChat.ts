import { useEffect, useSyncExternalStore } from 'react';

import { getTokenSesion } from '../../../services/http/apiClient';
import { listarBloqueadas } from '../api/moderacionApi';

/**
 * Quiénes están bloqueados por esta cuenta, para tapar sus mensajes en el chat abierto (spec 061, FR-021).
 *
 * - **Por sesión**: al cambiar de cuenta (otro token) la lista de la anterior no vale: se descarta y se vuelve a pedir.
 * - **Lista aún no leída** = `null`: no se inventa nada; se pide y, al llegar, la pantalla tapa lo que corresponde.
 * - **Solo los bloqueos ACTIVOS**: un bloqueo en pausa (te acompaña) o un silencio del Muro no tapan mensajes del chat.
 * - **Bloquear y desbloquear** actualizan la lista en el acto (`marcarBloqueada`, `marcarDesbloqueada`), con el chat abierto.
 */
type Estado = { sesion: string | null; ids: ReadonlySet<string> | null };

let estado: Estado = { sesion: null, ids: null };
let leyendo: { sesion: string } | null = null;
const oyentes = new Set<() => void>();

function poner(siguiente: Estado): void {
  estado = siguiente;
  oyentes.forEach(o => o());
}

/** Lo que vale AHORA para la sesión actual: si cambió la sesión, la lista de la anterior ya no cuenta. */
export function bloqueadosDelChatAhora(): ReadonlySet<string> | null {
  return estado.sesion === getTokenSesion() ? estado.ids : null;
}

function suscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

/** Pide la lista si esta sesión todavía no la tiene. Una sola lectura a la vez; un fallo se reintenta la próxima vez. */
export async function cargarBloqueadosDelChat(): Promise<void> {
  const sesion = getTokenSesion();
  if (!sesion) return;
  if (estado.sesion === sesion && estado.ids !== null) return;
  if (leyendo?.sesion === sesion) return;
  leyendo = { sesion };
  try {
    const filas = await listarBloqueadas();
    if (getTokenSesion() !== sesion) return;
    const ids = new Set(filas.filter(f => f.tipo === 'BLOQUEO' && f.estado === 'ACTIVO').map(f => f.usuarioId));
    // Lo marcado mientras se leía (un bloqueo recién hecho) se conserva.
    const previos = estado.sesion === sesion && estado.ids ? estado.ids : new Set<string>();
    poner({ sesion, ids: new Set([...ids, ...previos]) });
  } catch {
    // Sin lista no se tapa nada de más ni de menos: el servidor sigue tapando el historial. Se reintenta al volver a mirar.
  } finally {
    leyendo = null;
  }
}

function conSesion(cambiar: (actual: Set<string>) => void): void {
  const sesion = getTokenSesion();
  if (!sesion) return;
  if (estado.sesion !== sesion || estado.ids === null) {
    // La lista todavía no se leyó: no se inventa una a medias. El servidor ya tiene el cambio, así que leerla da lo cierto.
    void cargarBloqueadosDelChat();
    return;
  }
  const actual = new Set(estado.ids);
  cambiar(actual);
  poner({ sesion, ids: actual });
}

export function marcarBloqueada(usuarioId: string): void {
  conSesion(s => s.add(usuarioId));
}

export function marcarDesbloqueada(usuarioId: string): void {
  conSesion(s => s.delete(usuarioId));
}

/** La lista para el chat abierto. `activo` = el servidor ofrece bloquear: si no, no se pide nada. */
export function useBloqueadosDelChat(activo: boolean): ReadonlySet<string> | null {
  const ids = useSyncExternalStore(suscribir, bloqueadosDelChatAhora, bloqueadosDelChatAhora);
  const sesion = getTokenSesion();
  useEffect(() => {
    if (activo) void cargarBloqueadosDelChat();
  }, [activo, sesion]);
  return ids;
}

/** Solo para pruebas. */
export function _reiniciarBloqueadosDelChat(): void {
  estado = { sesion: null, ids: null };
  leyendo = null;
  oyentes.clear();
}
