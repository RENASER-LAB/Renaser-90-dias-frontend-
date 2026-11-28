import { describe, expect, it, jest } from '@jest/globals';

import { crearAtendedorDeUrls } from '../atendedorDeUrls';

const URL = 'renaser://objetivos/2026-11-26?eje=CUERPO';

describe('Atendedor de las URL del widget (spec 059)', () => {
  it('la URL de arranque se atiende una sola vez', () => {
    const anotar = jest.fn();
    const a = crearAtendedorDeUrls(anotar);
    a.inicial(URL);
    a.inicial(URL);
    expect(anotar).toHaveBeenCalledTimes(1);
    expect(anotar).toHaveBeenCalledWith('/objetivos/2026-11-26?eje=CUERPO&completar=1');
  });

  it('un toque nuevo en la misma acción se atiende otra vez (el evento url no se descarta)', () => {
    const anotar = jest.fn();
    const a = crearAtendedorDeUrls(anotar);
    a.inicial(URL);
    a.evento(URL);
    a.evento(URL);
    expect(anotar).toHaveBeenCalledTimes(3);
  });

  it('ignora lo que no es del widget', () => {
    const anotar = jest.fn();
    const a = crearAtendedorDeUrls(anotar);
    a.inicial(null);
    a.evento('https://ejemplo.com');
    a.evento('renaser://entrar');
    expect(anotar).not.toHaveBeenCalled();
  });
});
