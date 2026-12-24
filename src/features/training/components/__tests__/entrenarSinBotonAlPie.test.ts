import { describe, expect, it } from '@jest/globals';
import fs from 'fs';
import path from 'path';

/**
 * Pedido del dueño (2026-12-22): al pie de la lista de Entrenar ya no va «Planificar mis prácticas». Repetía «Tus prácticas ›»
 * (junto a «Por hora») y el engranaje de la cabecera, que son las dos puertas que quedan.
 */

const raiz = path.resolve(__dirname, '../../../..');
const leer = (relativa: string) => fs.readFileSync(path.join(raiz, relativa), 'utf8');

describe('Entrenar no repite la puerta a «Tus prácticas» al pie de la lista', () => {
  it.each([
    'features/training/components/ListaDeHoy.tsx',
    'features/training/components/ListaDeOtroDia.tsx',
    'features/training/components/TrainingPorHora.tsx',
    'screens/TrainingScreen.tsx',
  ])('%s no dibuja el botón: se planifica desde «Tus prácticas ›» o el engranaje', archivo => {
    expect(leer(archivo)).not.toContain('Planificar mis prácticas');
  });

  it('la lista de hoy no recibe cómo abrir «Tus prácticas»', () => {
    expect(leer('features/training/components/ListaDeHoy.tsx')).not.toContain('onAbrirPracticas');
  });

  it('quedan el enlace junto a «Por hora» y el engranaje de la cabecera', () => {
    expect(leer('features/training/components/TrainingPorHora.tsx')).toContain('accessibilityLabel="Abrir tus prácticas"');
    expect(leer('screens/TrainingScreen.tsx')).toContain('etiquetaRight="Tus prácticas: planificar"');
  });
});
