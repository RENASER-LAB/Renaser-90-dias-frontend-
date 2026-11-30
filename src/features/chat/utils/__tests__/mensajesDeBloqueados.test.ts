import { describe, expect, it } from '@jest/globals';

import type { ChatMessage } from '../../../../screens/ComunidadScreen';
import { alLlegarMensajes, ESTADO_INICIAL } from '../bajadaDelChat';
import { LEYENDA_DEL_MENSAJE_BLOQUEADO, esDeUnaPersonaBloqueada, taparMensajesDeBloqueados } from '../mensajesDeBloqueados';

const msg = (id: string, senderId: string | undefined, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  sender: 'X',
  senderId,
  avatar: '',
  isMe: false,
  time: '10:00',
  type: 'text',
  text: `texto ${id}`,
  ...extra,
});

// spec 061 FR-021
describe('tapar los mensajes de quien se bloqueó', () => {
  const lista = [
    msg('1', 'u-luis'),
    msg('2', 'u-ana'),
    msg('3', 'u-luis', { type: 'image_grid', mediaUrl: 'https://s3/foto', mediaPath: 'a/b.jpg', esSticker: true, stickerNombre: 's' }),
    msg('4', 'u-ana', { cita: { estado: 'visible', id: '1', autor: 'Luis', esMia: false, clase: 'texto' as never, resumen: 'texto 1' } }),
  ];

  it('con la lista leída, lo de la persona bloqueada dice la leyenda, sin foto ni cita', () => {
    const r = taparMensajesDeBloqueados(lista, new Set(['u-luis']));
    expect(r[0]).toMatchObject({ type: 'text', text: LEYENDA_DEL_MENSAJE_BLOQUEADO, bloqueado: true });
    expect(r[2]).toMatchObject({ type: 'text', text: LEYENDA_DEL_MENSAJE_BLOQUEADO, mediaUrl: undefined, mediaPath: undefined, esSticker: false });
    expect(r[1]).toBe(lista[1]);
  });

  it('la cita de un mensaje tapado no filtra lo que decía', () => {
    const r = taparMensajesDeBloqueados(lista, new Set(['u-luis']));
    expect(r[3].cita).toMatchObject({ estado: 'visible', resumen: LEYENDA_DEL_MENSAJE_BLOQUEADO });
    expect(JSON.stringify(r[3].cita)).not.toContain('Luis');
  });

  it('la lista aún no leída (null) o vacía no inventa nada: devuelve lo mismo', () => {
    expect(taparMensajesDeBloqueados(lista, null)).toBe(lista);
    expect(taparMensajesDeBloqueados(lista, new Set())).toBe(lista);
  });

  it('al llegar la lista se tapa, y al desbloquear (lista sin esa persona) vuelve el original', () => {
    const tapada = taparMensajesDeBloqueados(lista, new Set(['u-luis']));
    expect(tapada[0].text).toBe(LEYENDA_DEL_MENSAJE_BLOQUEADO);
    const sinBloqueo = taparMensajesDeBloqueados(lista, new Set());
    expect(sinBloqueo[0].text).toBe('texto 1');
  });

  it('nunca tapa lo propio ni lo del programa', () => {
    expect(esDeUnaPersonaBloqueada(msg('9', 'u-luis', { isMe: true }), new Set(['u-luis']))).toBe(false);
    expect(esDeUnaPersonaBloqueada(msg('9', 'u-luis', { esDelPrograma: true }), new Set(['u-luis']))).toBe(false);
    expect(esDeUnaPersonaBloqueada(msg('9', undefined), new Set(['u-luis']))).toBe(false);
  });
});

describe('un mensaje de alguien bloqueado no suma al «↓ N nuevos»', () => {
  const lejos = { abajo: false, nuevosSinVer: 2 };
  it('no suma', () => {
    expect(alLlegarMensajes(lejos, [{ isMe: false, bloqueado: true }]).estado).toBe(lejos);
  });
  it('los demás sí', () => {
    expect(alLlegarMensajes(lejos, [{ isMe: false, bloqueado: true }, { isMe: false }]).estado.nuevosSinVer).toBe(3);
    expect(alLlegarMensajes(ESTADO_INICIAL, [{ isMe: false }]).bajar).toBe(true);
  });
});
