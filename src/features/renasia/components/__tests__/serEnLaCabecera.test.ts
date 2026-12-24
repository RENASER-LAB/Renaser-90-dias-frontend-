import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

import { alPedirAbrirSer, pedirAbrirSer } from '../../state/serEnLaCabecera';

/** SER en la cabecera de Entrenar, Comunidad y Yo (rediseño del 2026-12-14): una sola entrada por pantalla y un solo panel. */
describe('SER en la cabecera', () => {
  it('el globo abre el panel de `RenasiaLauncher`, y al desmontarse deja de escuchar', () => {
    let veces = 0;
    const quitar = alPedirAbrirSer(() => { veces += 1; });
    pedirAbrirSer();
    quitar();
    pedirAbrirSer();
    expect(veces).toBe(1);
  });

  it('las tres pestañas rediseñadas lo llevan en TODAS sus cabeceras; Hoy y Plan siguen con el fénix flotante', () => {
    const leer = (n: string) => fs.readFileSync(path.resolve(__dirname, '../../../../screens', `${n}.tsx`), 'utf-8');
    for (const pantalla of ['TrainingScreen', 'ComunidadScreen', 'YoScreen']) {
      const texto = leer(pantalla);
      expect((texto.match(/<ScreenHeader\s+antes=\{<BotonDeSerEnLaCabecera \/>\}/g) ?? []).length).toBe((texto.match(/<ScreenHeader\b/g) ?? []).length);
    }
    for (const pantalla of ['HoyScreen', 'PlanScreen']) expect(leer(pantalla)).not.toContain('BotonDeSerEnLaCabecera');
  });
});
