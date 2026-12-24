/**
 * La franja de fase de Yo (y de la vista previa de Administración): el animal de la derecha NUNCA tapa el texto, y con letra grande la
 * franja crece en vez de cortar.
 */
import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

const fuente = fs.readFileSync(path.join(__dirname, '..', 'TarjetaDeFase.tsx'), 'utf-8');

describe('la franja de fase: el animal no tapa el texto', () => {
  // spec 063 FR-017
  it('la columna del texto termina donde empieza el animal', () => {
    const ancho = Number(fuente.match(/ANCHO_DEL_TEXTO = '(\d+)%'/)![1]);
    const [, derecha, anchoDelAnimal] = fuente.match(/LUGAR_DEL_ANIMAL = \{ right: '(\d+)%', top: '[\d.]+%', width: '(\d+)%'/)!;
    expect(ancho).toBeLessThanOrEqual(100 - Number(derecha) - Number(anchoDelAnimal));
  });

  // spec 063 FR-017
  it('el alto es un mínimo, no una proporción fija, y ningún texto se corta a la fuerza', () => {
    expect(fuente).toContain('minHeight: Math.max(ALTO_MINIMO');
    expect(fuente).not.toMatch(/aspectRatio|numberOfLines/);
  });
});
