/**
 * Issue #224: los botones flotantes (el fénix de SER a la derecha y la burbuja «SER» de la guía a la izquierda) se
 * esconden con la barra de pestañas mientras se baja por una lista, y vuelven al subir. Así no tapan el texto que
 * se está leyendo. Al final de cada lista queda además el hueco de `ESPACIO_PARA_LANZADOR`, para que lo último se
 * vea y se toque con el botón de vuelta.
 */
import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

import { DIAMETRO, ESPACIO_PARA_LANZADOR, MARGEN_DERECHO } from '../../../features/renasia/components/lugarDelLanzador';
import { posicionDelFlotante, RECORRIDO_PARA_SALIR } from '../logicaDelFlotante';

const RAIZ = path.resolve(__dirname, '../../../..');
const leer = (archivo: string) => fs.readFileSync(path.join(RAIZ, archivo), 'utf8');

describe('la posición del botón flotante según la barra', () => {
  it('con la barra a la vista el botón está donde siempre: sin mover y opaco', () => {
    expect(posicionDelFlotante({ escondida: 0, altoQueGana: 62, lado: 'derecha', reducirMovimiento: false })).toEqual({
      translateX: 0,
      translateY: 0,
      opacity: 1,
    });
  });

  it('con la barra escondida el botón baja lo mismo que ella y sale por su borde, transparente', () => {
    expect(posicionDelFlotante({ escondida: 1, altoQueGana: 62, lado: 'derecha', reducirMovimiento: false })).toEqual({
      translateX: RECORRIDO_PARA_SALIR,
      translateY: 62,
      opacity: 0,
    });
    expect(posicionDelFlotante({ escondida: 1, altoQueGana: 62, lado: 'izquierda', reducirMovimiento: false }).translateX).toBe(-RECORRIDO_PARA_SALIR);
  });

  it('el recorrido de salida saca el botón entero de la pantalla (su ancho, su margen y la sombra)', () => {
    expect(RECORRIDO_PARA_SALIR).toBeGreaterThanOrEqual(DIAMETRO + MARGEN_DERECHO + 8);
  });

  it('a mitad de la transición todo va a la par: ni medio tapando ni salto', () => {
    const p = posicionDelFlotante({ escondida: 0.5, altoQueGana: 60, lado: 'derecha', reducirMovimiento: false });
    expect(p).toEqual({ translateX: RECORRIDO_PARA_SALIR / 2, translateY: 30, opacity: 0.5 });
  });

  it('con «Reducir movimiento» no se desliza: solo se desvanece', () => {
    expect(posicionDelFlotante({ escondida: 1, altoQueGana: 62, lado: 'derecha', reducirMovimiento: true })).toEqual({
      translateX: 0,
      translateY: 0,
      opacity: 0,
    });
  });
});

describe('quién usa la posición', () => {
  it('el fénix de SER y la burbuja de la guía la usan, y esconden también los toques', () => {
    const fenix = leer('src/features/renasia/components/RenasiaLauncher.tsx');
    const burbuja = leer('src/features/sparkie/components/SparkieOverlay.tsx');
    expect(fenix).toMatch(/useFlotanteQueSeEsconde\('derecha'\)/);
    expect(burbuja).toMatch(/useFlotanteQueSeEsconde\('izquierda'\)/);
    // Escondido y con opacidad 0 no puede quedar un botón invisible comiéndose los toques de lo que hay debajo.
    expect(fenix).toMatch(/pointerEvents=\{[^}]*escondido/);
    expect(burbuja).toMatch(/pointerEvents=\{[^}]*escondido/);
  });

  it('el hueco al final de cada lista cubre el botón entero', () => {
    expect(ESPACIO_PARA_LANZADOR).toBeGreaterThanOrEqual(DIAMETRO + 16);
  });
});
