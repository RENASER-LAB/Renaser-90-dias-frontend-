import type { ChatMessage } from '../../../screens/ComunidadScreen';

/**
 * Los mensajes de una persona BLOQUEADA, tapados en la pantalla (spec 061, FR-021).
 *
 * El servidor ya tapa lo que devuelve el historial; pero en vivo (el aviso del socket, y el historial que llegó antes de
 * bloquear con el chat abierto) el mensaje puede venir normal. Por eso la app también tapa lo que está en pantalla: es una
 * función pura que se aplica al DIBUJAR, así que no se pierde nada: al desbloquear, el mensaje vuelve solo (sin recargar).
 *
 * - Solo mensajes de OTRA persona (`!isMe`) y que no sean del programa; nunca los de relación en pausa (esos no entran a la lista).
 * - Sin la lista leída (`null`) no se inventa nada: se devuelve lo mismo y, al llegar la lista, se vuelve a tapar.
 * - El mensaje tapado es de texto, sin foto, nota de voz ni sticker, y sin cita; una cita que apunta a uno tapado dice lo mismo.
 */
export const LEYENDA_DEL_MENSAJE_BLOQUEADO = 'Mensaje de una persona que bloqueaste';

export function esDeUnaPersonaBloqueada(
  mensaje: Pick<ChatMessage, 'senderId' | 'isMe' | 'esDelPrograma'>,
  bloqueados: ReadonlySet<string> | null | undefined,
): boolean {
  return !!bloqueados && bloqueados.size > 0 && !mensaje.isMe && !mensaje.esDelPrograma && !!mensaje.senderId && bloqueados.has(mensaje.senderId);
}

export function taparMensajesDeBloqueados(
  mensajes: readonly ChatMessage[],
  bloqueados: ReadonlySet<string> | null | undefined,
): readonly ChatMessage[] {
  if (!bloqueados || bloqueados.size === 0) return mensajes;
  const tapados = new Set<string>();
  for (const m of mensajes) if (esDeUnaPersonaBloqueada(m, bloqueados)) tapados.add(m.id);
  if (tapados.size === 0) return mensajes;
  return mensajes.map(m => {
    if (tapados.has(m.id)) {
      return {
        ...m,
        type: 'text',
        text: LEYENDA_DEL_MENSAJE_BLOQUEADO,
        audioDuration: undefined,
        mediaList: undefined,
        mediaUrl: undefined,
        mediaPath: undefined,
        esSticker: false,
        stickerNombre: undefined,
        cita: undefined,
        bloqueado: true,
      };
    }
    if (m.cita?.estado === 'visible' && tapados.has(m.cita.id)) {
      return { ...m, cita: { ...m.cita, autor: 'Persona bloqueada', resumen: LEYENDA_DEL_MENSAJE_BLOQUEADO, miniatura: undefined } };
    }
    return m;
  });
}
