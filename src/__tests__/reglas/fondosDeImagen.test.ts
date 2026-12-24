/**
 * En la web, un `ImageBackground` sin alto en su `imageStyle` pinta la imagen con el alto del archivo y tapa lo que sigue (2026-12-24: la fase de Plan sobre
 * «Semana 1» y la de Yo sobre «Tu semáforo»). En el teléfono no se nota. Se arregla con `LLENAR_EL_FONDO` (`src/theme/fondoDeImagen.ts`).
 */
import { describe, expect, it } from '@jest/globals';
import fs from 'fs';
import path from 'path';

const RAIZ = path.join(__dirname, '../..');

function pantallas(carpeta: string): string[] {
  return fs.readdirSync(carpeta, { withFileTypes: true }).flatMap(e => {
    if (e.name === '__tests__') return [];
    const ruta = path.join(carpeta, e.name);
    return e.isDirectory() ? pantallas(ruta) : e.name.endsWith('.tsx') ? [ruta] : [];
  });
}

describe('las imágenes de fondo', () => {
  it('llenan su caja también en la web', () => {
    const usos = pantallas(RAIZ).flatMap(ruta =>
      [...fs.readFileSync(ruta, 'utf8').matchAll(/<ImageBackground\b[\s\S]*?\n\s*>/g)].map(m => ({
        archivo: path.relative(RAIZ, ruta),
        llena: /imageStyle=\{[^\n]*LLENAR_EL_FONDO/.test(m[0]),
      })),
    );
    expect(usos.length).toBeGreaterThan(0);
    expect(usos.filter(u => !u.llena)).toEqual([]);
  });
});
