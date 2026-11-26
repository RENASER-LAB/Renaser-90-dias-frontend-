import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

// Spec 059 (diseño): el selector de widgets de Android muestra una vista previa real (no solo el ícono) de cada widget,
// y el widget dibuja el fénix a color y nunca un fragmento vacío (el renderizador del widget no lo soporta: «Symbol(react.fragment) is not a function»).
describe('Vista previa y dibujo del widget de Android', () => {
  const raiz = path.resolve(__dirname, '../../../..');
  const widgets: { name: string; previewImage?: string }[] = JSON.parse(fs.readFileSync(path.join(raiz, 'app.json'), 'utf8')).expo.plugins.find(
    (p: unknown) => Array.isArray(p) && p[0] === 'react-native-android-widget',
  )[1].widgets;

  it('cada widget declara una vista previa que existe en el repo', () => {
    expect(widgets.length).toBeGreaterThanOrEqual(2);
    for (const w of widgets) {
      expect(w.previewImage).toBeTruthy();
      expect(fs.existsSync(path.join(raiz, w.previewImage as string))).toBe(true);
    }
  });

  it('el dibujo no usa fragmentos vacíos (usa null)', () => {
    const fuente = fs.readFileSync(path.join(raiz, 'src/features/widget/android/WidgetAccionesDeHoy.tsx'), 'utf8');
    expect(fuente).not.toContain('<></>');
  });
});
