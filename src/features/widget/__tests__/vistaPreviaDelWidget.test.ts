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

  // spec 059 FR-013
  it('cada tamaño y modo tiene su imagen de fondo liviana y el widget no dibuja otro fénix encima', () => {
    const fuente = fs.readFileSync(path.join(raiz, 'src/features/widget/android/WidgetAccionesDeHoy.tsx'), 'utf8');
    let peso = 0;
    for (const tamano of ['ancho', 'cuadrado']) {
      for (const modo of ['claro', 'oscuro']) {
        const archivo = `assets/widget/fondo-${tamano}-${modo}.webp`;
        expect(fuente).toContain(archivo);
        expect(fs.existsSync(path.join(raiz, archivo))).toBe(true);
        peso += fs.statSync(path.join(raiz, archivo)).size;
      }
    }
    // Las cuatro imágenes juntas, bajo 400 KB: el sistema las lleva dentro de cada actualización del widget.
    expect(peso).toBeLessThan(400 * 1024);
    expect(fuente).not.toContain('fenix.png');
  });

  // spec 059 FR-013
  it('el texto se lee sobre cualquier imagen: hay una capa de contraste entre la imagen y el texto', () => {
    const fuente = fs.readFileSync(path.join(raiz, 'src/features/widget/android/WidgetAccionesDeHoy.tsx'), 'utf8');
    expect(fuente).toContain('backgroundGradient');
    expect(fuente.indexOf('<ImageWidget')).toBeLessThan(fuente.indexOf('backgroundGradient'));
  });

  // spec 059 FR-012
  it('el semáforo del widget no va solo con color: ✓ verde, ! ámbar, × rojo y · sin dato, dentro de un círculo', () => {
    const fuente = fs.readFileSync(path.join(raiz, 'src/features/widget/android/WidgetAccionesDeHoy.tsx'), 'utf8');
    expect(fuente).toContain("verde: '✓', ambar: '!', rojo: '×', sinDatos: '·'");
    const ios = fs.readFileSync(path.join(raiz, 'src/features/widget/ios/WidgetAccionesDeHoyIOS.tsx'), 'utf8');
    expect(ios).toContain("verde: '✓', ambar: '!', rojo: '×', sinDatos: '·'");
  });
});
