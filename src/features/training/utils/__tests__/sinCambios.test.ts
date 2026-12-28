import { describe, expect, it } from '@jest/globals';

import { mismaRespuesta, mismosElementos } from '../sinCambios';

describe('mismosElementos (#368)', () => {
  it('iguales aunque sean otro conjunto o vengan en otro orden', () => {
    expect(mismosElementos(new Set(), new Set())).toBe(true);
    expect(mismosElementos(new Set(['a', 'b']), new Set(['b', 'a']))).toBe(true);
  });
  it('distintos si entra, sale o se cambia uno', () => {
    expect(mismosElementos(new Set(), new Set(['a']))).toBe(false);
    expect(mismosElementos(new Set(['a', 'b']), new Set(['a']))).toBe(false);
    expect(mismosElementos(new Set(['a']), new Set(['b']))).toBe(false);
  });
});

describe('mismaRespuesta (#368)', () => {
  const evento = { evento: { id: 'e', titulo: 'Sesión' }, iniciaEn: '2026-12-28T15:00:00Z', asistencia: null };
  it('igual si trae lo mismo', () => {
    expect(mismaRespuesta([], [])).toBe(true);
    expect(mismaRespuesta([evento], [{ ...evento, evento: { ...evento.evento } }])).toBe(true);
  });
  it('distinta si un evento se mueve, cambia de nombre o de asistencia, se cancela o entra otro', () => {
    expect(mismaRespuesta([evento], [{ ...evento, iniciaEn: '2026-12-28T16:00:00Z' }])).toBe(false);
    expect(mismaRespuesta([evento], [{ ...evento, evento: { id: 'e', titulo: 'Otra' } }])).toBe(false);
    expect(mismaRespuesta([evento], [{ ...evento, asistencia: 'VOY' }])).toBe(false);
    expect(mismaRespuesta([evento], [])).toBe(false);
    expect(mismaRespuesta([evento], [evento, evento])).toBe(false);
  });
});
