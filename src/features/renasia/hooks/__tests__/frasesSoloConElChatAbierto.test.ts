/** Velocidad del aprendiz (2026-12-23): Hoy monta el chat de SER cerrado; cerrado no lee los hábitos de hoy. */
import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

describe('el chat de SER cerrado', () => {
  it('no pide los hábitos de hoy para sesgar el dictado', () => {
    const panel = fs.readFileSync(path.resolve(__dirname, '..', '..', 'screens', 'RenasiaPanel.tsx'), 'utf-8');
    expect(panel).toContain("useFrasesDeHabitos(visible && agent === 'COMPANION')");
  });
});
