/**
 * Diseño inicial del widget de Android (spec 059, FR-016). El plugin de la librería deja `initialLayout="@layout/rn_widget"`, un lienzo
 * vacío que el launcher enseña como un recuadro gris lila con el ícono de la app mientras la tarea de JavaScript no pinta (teléfono recién
 * reiniciado, widget recién agregado). `plugins/withDisenoInicialDelWidget.js` lo cambia por una tarjeta de la marca con «Abre NaSer…».
 * Si falla: el plugin salió de `app.json` o dejó de reemplazar el diseño; en un build nuevo el widget vuelve a verse gris y vacío.
 */
import { describe, expect, it } from '@jest/globals';
import fs from 'fs';
import path from 'path';

const raiz = path.resolve(__dirname, '..', '..');
const expo = JSON.parse(fs.readFileSync(path.join(raiz, 'app.json'), 'utf-8')).expo as Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require(path.join(raiz, 'plugins', 'withDisenoInicialDelWidget.js')) as {
  proveedorConDisenoInicial: (xml: string) => string;
  xmlDelLayout: () => string;
  ARCHIVOS: () => Record<string, string>;
  LAYOUT_ORIGINAL: string;
  LAYOUT_INICIAL: string;
  TEXTO_INICIAL: string;
};
const nombreDe = (p: unknown) => (Array.isArray(p) ? p[0] : p);

// spec 059 FR-016
describe('diseño inicial del widget de Android', () => {
  it('el plugin está en app.json', () => {
    expect((expo.plugins as unknown[]).map(nombreDe)).toContain('./plugins/withDisenoInicialDelWidget');
  });

  it('cambia el diseño inicial del proveedor y no toca el resto', () => {
    const original = `<appwidget-provider\n    android:initialLayout="${plugin.LAYOUT_ORIGINAL}"\n    android:updatePeriodMillis="1800000" />`;
    const nuevo = plugin.proveedorConDisenoInicial(original);
    expect(nuevo).toContain(`android:initialLayout="${plugin.LAYOUT_INICIAL}"`);
    expect(nuevo).not.toContain(plugin.LAYOUT_ORIGINAL);
    expect(nuevo).toContain('android:updatePeriodMillis="1800000"');
    expect(plugin.proveedorConDisenoInicial(nuevo)).toBe(nuevo);
  });

  it('trae su layout, su fondo claro y oscuro y sus colores, con el texto en español de Perú', () => {
    expect(Object.keys(plugin.ARCHIVOS()).sort()).toEqual([
      'drawable-night/widget_inicial_fondo.xml',
      'drawable/widget_inicial_fondo.xml',
      'layout/widget_inicial.xml',
      'values-night/widget_inicial_colores.xml',
      'values/widget_inicial_colores.xml',
    ]);
    expect(plugin.xmlDelLayout()).toContain(plugin.TEXTO_INICIAL);
    expect(plugin.TEXTO_INICIAL).toBe('Abre NaSer para ver tus acciones');
  });

  it('el widget repinta al agregarse, actualizarse y redimensionarse (WIDGET_ADDED / WIDGET_UPDATE / WIDGET_RESIZED)', () => {
    const tarea = fs.readFileSync(path.join(raiz, 'src', 'features', 'widget', 'android', 'tareaDelWidget.tsx'), 'utf-8');
    expect(tarea).toMatch(/WIDGET_DELETED/);
    expect(tarea).toMatch(/WIDGET_CLICK/);
    // Solo esos dos se ignoran: todo lo demás (ADDED, UPDATE, RESIZED) pinta.
    expect(tarea.match(/props\.widgetAction === '/g)?.length).toBe(2);
  });
});
