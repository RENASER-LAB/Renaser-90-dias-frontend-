import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Visto en el emulador el 2026-12-28: al abrir Entrenar decía «Hoy no tienes nada planificado» medio segundo, con 19 hábitos por llegar. La
 * pantalla copia los hábitos a su propio estado; hasta que la copia no está, la lista sigue «cargando».
 */
const pantalla = fs.readFileSync(path.resolve(__dirname, '../TrainingScreen.tsx'), 'utf8');

describe('Entrenar mientras llegan los hábitos', () => {
  it('no da la lista por lista hasta haberla copiado', () => {
    expect(pantalla).toMatch(/cargandoBackend \|\| \(errorBackend === null && !listaCopiada\) \? 'cargando'/);
    const copia = pantalla.slice(pantalla.indexOf('useLayoutEffect(() => {'), pantalla.indexOf('}, [cargandoBackend, errorBackend, habitsDelBackend, planHabitsDelBackend]);'));
    expect(copia).toMatch(/setHabits\(habitsDelBackend\);[\s\S]*setListaCopiada\(true\);[\s\S]*else[\s\S]*setListaCopiada\(false\);/);
  });
});
