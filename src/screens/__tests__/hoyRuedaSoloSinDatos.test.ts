/** Velocidad del aprendiz (2026-12-23): al volver a Hoy se relee por detrás, sin la rueda de carga encima de lo que ya se ve. */
import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

describe('la rueda de carga de Hoy', () => {
  it('sale al tirar o mientras no hay resumen, no en cada relectura', () => {
    const hoy = fs.readFileSync(path.resolve(__dirname, '..', 'HoyScreen.tsx'), 'utf-8');
    expect(hoy).toContain('refreshing={refreshing || (cargandoResumen && !resumen)}');
  });
});
