/**
 * Pruebas unitarias del proyecto.
 *
 * `jest-expo` es el preset oficial de Expo: enseña a Jest a leer TypeScript/JSX y a cargar los
 * módulos nativos de React Native, que con Jest a secas revientan al importarse.
 *
 * **Alcance deliberado: solo `src`.** Los `.spec.ts` de `e2e/` los corre Playwright contra la app
 * levantada y prueban otra cosa —el producto entero, con backend—; si Jest los tomara intentaría
 * ejecutarlos sin navegador y fallarían todos.
 */

/*
 * **Las pruebas corren en la zona del padrón, `America/Lima`, en cualquier máquina.** El CI corre en
 * UTC y la laptop en Lima: una prueba del domingo a las 22:00 de Lima (el lunes 03:00 UTC) daba un
 * resultado en cada lado. Tiene que ir acá y no en la prueba: asignar `process.env.TZ` dentro de un
 * archivo de prueba no cambia nada (Jest le da una copia de `process.env`), y los procesos de Jest
 * se crean después de leer esta configuración, así que heredan la zona. Visto el 2026-09-27 al
 * probar el lunes que se agenda el domingo (E-340 del backend).
 */
process.env.TZ = 'America/Lima';

// parse5 8 (lo usa jsdom), su `entities` y plist 5 (lo usan los plugins de iOS) se publican solo como ESM y Jest no
// los lee sin transformar (issue #336).
// Se suman a las excepciones de `jest-expo`, sin copiar su lista.
const [paquetesDelPreset, ...otrosDelPreset] = require('jest-expo/jest-preset').transformIgnorePatterns;

module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/__tests__/**/*.test.ts', '<rootDir>/src/**/*.test.ts'],
  // `<rootDir>/.claude/` y no `/.claude/`: el checkout principal no corre las pruebas de los worktrees que tiene
  // adentro, pero un worktree (que vive en `.claude/worktrees/…`) sí corre las suyas. Con `/.claude/` a secas la
  // ruta del propio worktree coincidía y Jest decía «No tests found» (issue #47).
  testPathIgnorePatterns: ['/node_modules/', '/e2e/', '<rootDir>/.claude/', '<rootDir>/.arnes/'],
  // Los worktrees de trabajo tienen su propio `package.json` con el mismo `name`, y el mapa de
  // módulos de React Native (Haste) los ve como una colisión de nombres. No rompe, pero ensucia
  // cada corrida con un aviso que no dice nada útil.
  modulePathIgnorePatterns: ['<rootDir>/.claude/'],
  transformIgnorePatterns: [
    paquetesDelPreset.replace('(?!(', '(?!((?:[^/]+/node_modules/)?(?:parse5|entities|plist)/|'),
    ...otrosDelPreset,
  ],
  clearMocks: true,
  setupFiles: ['<rootDir>/jest.setup.js'],
  // Detiene al final de cada archivo las animaciones con retraso que quedaron pendientes (issue #52): ver el archivo.
  setupFilesAfterEnv: ['<rootDir>/jest.setup.afterEnv.js'],
  // El `.riv` del fénix (2026-10-06) se trata como cualquier asset: Jest no lo puede leer como código.
  transform: { '^.+\\.riv$': require.resolve('jest-expo/src/preset/assetFileTransformer.js') },
};
