import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Visto en el navegador el 2026-12-24: al enfocar un campo salía un recuadro negro dentro del dorado, y con el ojo de la contraseña
 * al lado el candado desaparecía. Se lee el código porque Jest no dibuja la web.
 */
const campo = fs.readFileSync(path.resolve(__dirname, '../components/CampoDelIngreso.tsx'), 'utf8');

describe('El campo del ingreso en la web', () => {
  it('no deja que el navegador pinte su recuadro: el foco lo dice el borde dorado', () => {
    expect(campo).toMatch(/Platform\.OS === 'web' \? \(\{ outlineStyle: 'none' \}/);
    expect(campo).toMatch(/style=\{\[styles\.texto, SIN_RECUADRO_DEL_NAVEGADOR/);
    expect(campo).toContain("enfocado ? c.gold : 'transparent'");
  });

  it('el texto se encoge antes que el ícono', () => {
    expect(campo).toMatch(/texto: \{ flex: 1, minWidth: 0,/);
  });
});
