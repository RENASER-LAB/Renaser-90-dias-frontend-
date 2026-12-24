import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

const leer = (ruta: string) => fs.readFileSync(path.resolve(__dirname, '../../../..', ruta), 'utf8');

/** El dueño, 2026-12-24: el disco con la diana de línea se veía genérico al lado de los dibujos de los hábitos. */
describe('La acción de un objetivo en la lista del día', () => {
  it('lleva su propia ilustración, como los hábitos y los eventos', () => {
    const fila = leer('features/training/components/FilaDelDia.tsx');
    expect(fila).toContain("item.tipo === 'evento' || item.tipo === 'accion' ? item.tipo : undefined");
    expect(fila).not.toContain("'target'");
  });

  it('la ilustración existe y no se ofrece como ícono de un hábito', () => {
    expect(leer('features/habits/components/IlustracionDeHabito.tsx')).toContain("practicas/accion.png'");
    expect(fs.existsSync(path.resolve(__dirname, '../../../../../assets/practicas/accion.png'))).toBe(true);
    const galeria = leer('features/habits/utils/ilustracionDeHabito.ts').split('ILUSTRACIONES_POR_DIMENSION')[1];
    expect(galeria).not.toContain("'accion'");
  });
});
