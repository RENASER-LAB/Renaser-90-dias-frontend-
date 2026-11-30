import { describe, expect, it } from '@jest/globals';

import { plazoDeLaDenuncia, textoDePersonas } from '../plazoDeDenuncia';

const AHORA = Date.parse('2026-12-01T12:00:00Z');

// spec 061 FR-015 FR-018
describe('el plazo de una denuncia en la bandeja', () => {
  it('dice cuánto falta, en horas o en minutos', () => {
    expect(plazoDeLaDenuncia('2026-12-02T06:00:00Z', AHORA)).toEqual({ texto: 'Vence en 18 h', vencida: false });
    expect(plazoDeLaDenuncia('2026-12-01T12:40:00Z', AHORA)).toEqual({ texto: 'Vence en 40 min', vencida: false });
  });
  it('vencida se marca para pintarla en rojo', () => {
    expect(plazoDeLaDenuncia('2026-12-01T10:00:00Z', AHORA)).toEqual({ texto: 'Venció hace 2 h', vencida: true });
  });
  it('sin fecha o con una fecha rara no dice nada', () => {
    expect(plazoDeLaDenuncia(null, AHORA)).toBeNull();
    expect(plazoDeLaDenuncia('mañana', AHORA)).toBeNull();
  });
  it('cuenta personas en singular y plural', () => {
    expect(textoDePersonas(1)).toBe('1 persona');
    expect(textoDePersonas(3)).toBe('3 personas');
  });
});
