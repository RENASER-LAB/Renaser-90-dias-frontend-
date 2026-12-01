import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

/**
 * #237 y #226 (2026-12-01): las pruebas de la carrera fallaban «a ratos» con dos procesos de Jest (`mockTareas.fn is not a function`,
 * `stopLocationUpdatesAsync` con 0 llamadas, el aviso «Background location is limited in Expo Go»), y pasaban siempre solas o con
 * `--runInBand` (el CI). Era el módulo de verdad, no el simulado.
 *
 * Causa: `jest.mock('expo-location', fábrica, { virtual: true })` registra el simulacro con un id «virtual». Pero Jest guarda en el
 * proceso (se comparte entre archivos del mismo proceso) el id de cada pareja «archivo que pide el módulo + nombre»: si una prueba
 * anterior de ese proceso hizo `require('expo-location')` SIN simularlo (cualquiera que pase por `apagarLaCarreraAlSalir`), ese id
 * quedó guardado como el del módulo de verdad, y la prueba siguiente —con su simulacro virtual— recibe igual el de verdad. Según qué
 * archivos le toquen a cada proceso, falla o no. Un `jest.mock` sin `virtual` (de un paquete que SÍ está instalado) usa el id del
 * archivo real y es el mismo en todos los casos.
 *
 * La regla: en las pruebas, un paquete que está en `node_modules` se simula SIN `{ virtual: true }`. `virtual` es solo para lo que no
 * existe (un módulo que ninguna instalación tiene).
 *
 * Si falla: quita `{ virtual: true }` de esa llamada a `jest.mock` (el paquete está instalado y se resuelve solo). Si el código que
 * pruebas lo carga con `require` dentro de una función y quieres ignorar por completo el orden, ofrécele un `usar…ParaPruebas`
 * como el de `centroDelMapa.ts` o `tareaDeUbicacion.ts`.
 */

const RAIZ = path.resolve(__dirname, '..', '..', '..');
const rel = (p: string) => path.relative(RAIZ, p).split(path.sep).join('/');

function pruebasDe(dir: string): string[] {
  const salida: string[] = [];
  const pila = [path.join(RAIZ, dir)];
  while (pila.length) {
    const d = pila.pop()!;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name !== 'node_modules') pila.push(p);
      } else if (/\.test\.tsx?$/.test(e.name) && p !== __filename) {
        salida.push(p);
      }
    }
  }
  return salida;
}

/** El nombre del paquete de un módulo: `expo-location/build/x` → `expo-location`, `@a/b/c` → `@a/b`. */
export function paqueteDe(modulo: string): string {
  const partes = modulo.split('/');
  return modulo.startsWith('@') ? partes.slice(0, 2).join('/') : partes[0];
}

/** El texto de la llamada que empieza en `desde` (un `jest.mock(`), hasta su paréntesis de cierre. Entiende textos y comentarios. */
function llamadaCompleta(texto: string, desde: number): string {
  let nivel = 0;
  for (let i = texto.indexOf('(', desde); i < texto.length; i += 1) {
    const c = texto[i];
    if (c === "'" || c === '"' || c === '`') {
      for (i += 1; i < texto.length && texto[i] !== c; i += 1) if (texto[i] === '\\') i += 1;
    } else if (c === '/' && texto[i + 1] === '/') {
      i = texto.indexOf('\n', i) === -1 ? texto.length : texto.indexOf('\n', i);
    } else if (c === '/' && texto[i + 1] === '*') {
      i = texto.indexOf('*/', i) === -1 ? texto.length : texto.indexOf('*/', i) + 1;
    } else if (c === '(') {
      nivel += 1;
    } else if (c === ')') {
      nivel -= 1;
      if (nivel === 0) return texto.slice(desde, i + 1);
    }
  }
  return texto.slice(desde);
}

/** Los paquetes que ese texto de prueba simula con `{ virtual: true }` aunque `existe(paquete)` diga que están instalados. */
export function mocksVirtualesDePaquetesInstalados(texto: string, existe: (paquete: string) => boolean): string[] {
  const halladas: string[] = [];
  for (const m of texto.matchAll(/jest\.(?:mock|doMock)\(\s*(['"])([^'"]+)\1/g)) {
    const modulo = m[2];
    if (modulo.startsWith('.') || modulo.startsWith('/')) continue;
    if (/\bvirtual\s*:\s*true\b/.test(llamadaCompleta(texto, m.index!)) && existe(paqueteDe(modulo))) halladas.push(modulo);
  }
  return halladas;
}

const instalado = (paquete: string) => fs.existsSync(path.join(RAIZ, 'node_modules', paquete));

describe('Los simulacros de paquetes instalados no son virtuales (#237, #226)', () => {
  it('ninguna prueba de src/ simula con { virtual: true } un paquete que está en node_modules', () => {
    const mal = pruebasDe('src').flatMap(f =>
      mocksVirtualesDePaquetesInstalados(fs.readFileSync(f, 'utf8'), instalado).map(
        modulo =>
          `${rel(f)} → jest.mock('${modulo}', …, { virtual: true }): el paquete está instalado, y un simulacro virtual depende de qué ` +
          `pruebas corrieron antes en el mismo proceso de Jest (falla a ratos con dos procesos). Quita { virtual: true }.`,
      ),
    );
    expect(mal).toEqual([]);
  });

  it('la guarda detecta lo que fallaba (una llamada en varias líneas incluida) y deja pasar lo demás', () => {
    const existe = (p: string) => p === 'expo-location' || p === 'expo-task-manager';
    const virtual = (nombre: string) => `jest.mock('${nombre}', () => ({ a: 1 }), { virtual: true });`;
    expect(mocksVirtualesDePaquetesInstalados(virtual('expo-location'), existe)).toEqual(['expo-location']);
    expect(
      mocksVirtualesDePaquetesInstalados(
        "jest.mock('expo-task-manager', () => ({\n  defineTask: jest.fn((n: string) => (x = `(${n}`)),\n}), { virtual: true });",
        existe,
      ),
    ).toEqual(['expo-task-manager']);
    expect(mocksVirtualesDePaquetesInstalados(virtual('expo-location/build/Location'), existe)).toEqual(['expo-location/build/Location']);
    // Sin virtual, un paquete que no existe y una ruta relativa: no son lo que se busca.
    expect(mocksVirtualesDePaquetesInstalados("jest.mock('expo-location', () => ({}));", existe)).toEqual([]);
    expect(mocksVirtualesDePaquetesInstalados(virtual('paquete-que-no-existe'), existe)).toEqual([]);
    expect(mocksVirtualesDePaquetesInstalados("jest.mock('../notificacion', () => ({}), { virtual: true });", existe)).toEqual([]);
    // El `virtual: true` de OTRA llamada no se le pega a la que no lo tiene.
    expect(
      mocksVirtualesDePaquetesInstalados(`jest.mock('expo-location', () => ({}));\n${virtual('paquete-que-no-existe')}`, existe),
    ).toEqual([]);
  });

  it('paqueteDe: el nombre del paquete, con y sin alcance', () => {
    expect(paqueteDe('expo-location')).toBe('expo-location');
    expect(paqueteDe('expo-location/build/Location')).toBe('expo-location');
    expect(paqueteDe('@react-native-async-storage/async-storage/jest/async-storage-mock')).toBe('@react-native-async-storage/async-storage');
  });
});
