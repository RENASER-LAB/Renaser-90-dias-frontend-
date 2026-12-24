import { expect, test } from '@jest/globals';

import { temasVisibles } from '../api/preferenciasDeNotificacion';

const CLAVE = 'habitos-tras-terminar';
const tema = (preferencias: Record<string, boolean>, terminoSuPrograma?: boolean) =>
  temasVisibles(preferencias, { terminoSuPrograma }).find(t => t.clave === CLAVE);

// spec 065 FR-025
test('«Avisos de tus hábitos» solo se ofrece a quien terminó su programa', () => {
  const preferencias = { HABITOS_TRAS_TERMINAR: false };
  expect(tema(preferencias)).toBeUndefined();
  expect(tema(preferencias, false)).toBeUndefined();
  expect(tema(preferencias, true)?.nombre).toBe('Avisos de tus hábitos');
});

// spec 065 FR-024
test('viene apagado y muestra lo que dijo el servidor', () => {
  expect(tema({ HABITOS_TRAS_TERMINAR: false }, true)?.encendido).toBe(false);
  expect(tema({ HABITOS_TRAS_TERMINAR: true }, true)?.encendido).toBe(true);
});

test('contra un servidor anterior, que no lo lista, no se ofrece', () => {
  expect(tema({ MENSAJE_CHAT: true }, true)).toBeUndefined();
});
