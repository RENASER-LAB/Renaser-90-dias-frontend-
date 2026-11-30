import { describe, expect, it } from '@jest/globals';

import { PUNTOS_DE_RESPALDO, claveDeNormasAceptadas, debePedirNormas, leerNormasAceptadas, normasParaMostrar } from '../normasAceptadas';

// spec 061 FR-030
describe('las normas de la comunidad', () => {
  it('el texto sale del servidor: sus puntos numerados, sin los comentarios', () => {
    const n = normasParaMostrar('<!-- borrador -->\nIntro de prueba:\n\n1. Primero.\n2. Segundo.');
    expect(n).toEqual({ introduccion: 'Intro de prueba:', puntos: ['Primero.', 'Segundo.'], delServidor: true });
  });

  it('solo si el servidor no mandó un texto legible se usa el respaldo local de siete puntos', () => {
    for (const vacio of [null, undefined, '', '<!-- nada -->', 'sin puntos numerados']) {
      const n = normasParaMostrar(vacio);
      expect(n.delServidor).toBe(false);
      expect(n.puntos).toBe(PUNTOS_DE_RESPALDO);
    }
    expect(PUNTOS_DE_RESPALDO).toHaveLength(7);
  });

  it('un borrador que el servidor no exige no se pide; si lo exige, sí', () => {
    const base = { disponible: true, aceptadaEnElServidor: false, aceptadaEnElTelefono: false };
    expect(debePedirNormas({ ...base, borrador: true, exigidas: false })).toBe(false);
    expect(debePedirNormas({ ...base, borrador: true, exigidas: true })).toBe(true);
    expect(debePedirNormas({ ...base, borrador: false, exigidas: false })).toBe(true);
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
