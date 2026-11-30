import { describe, expect, it } from '@jest/globals';

import { PUNTOS_DE_LAS_NORMAS, claveDeNormasAceptadas, debePedirNormas, leerNormasAceptadas } from '../normasAceptadas';

// spec 061 FR-030
describe('las normas de la comunidad', () => {
  it('son siete puntos y nombran el correo de contacto', () => {
    expect(PUNTOS_DE_LAS_NORMAS).toHaveLength(7);
    expect(PUNTOS_DE_LAS_NORMAS[6]).toContain('renaserlab@gmail.com');
  });

  it('se piden solo si el servidor las ofrece y esta cuenta no las aceptó', () => {
    expect(debePedirNormas({ disponible: false, aceptadaEnElServidor: false, aceptadaEnElTelefono: false })).toBe(false);
    expect(debePedirNormas({ disponible: true, aceptadaEnElServidor: false, aceptadaEnElTelefono: false })).toBe(true);
    expect(debePedirNormas({ disponible: true, aceptadaEnElServidor: true, aceptadaEnElTelefono: false })).toBe(false);
    expect(debePedirNormas({ disponible: true, aceptadaEnElServidor: false, aceptadaEnElTelefono: true })).toBe(false);
  });

  it('lo recordado se separa por cuenta y por versión; algo ilegible cuenta como sin aceptar', () => {
    expect(claveDeNormasAceptadas('u1', 1)).not.toBe(claveDeNormasAceptadas('u2', 1));
    expect(claveDeNormasAceptadas('u1', 1)).not.toBe(claveDeNormasAceptadas('u1', 2));
    expect(leerNormasAceptadas('1')).toBe(true);
    expect(leerNormasAceptadas(null)).toBe(false);
    expect(leerNormasAceptadas('{roto')).toBe(false);
  });
});
