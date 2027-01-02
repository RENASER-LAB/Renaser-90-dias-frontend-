import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { Canvas, ClipOp, PaintStyle, Picture, Skia, StrokeCap, StrokeJoin } from '@shopify/react-native-skia';
import type { SkPaint, SkPath, SkPicture } from '@shopify/react-native-skia';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { cuadrosPorDibujo, periodoSuavizado } from '../../renasia/utils/ritmoDelOrbe';
import { PALETA, type Trazo } from './dibujoDeSer';
import type { GestoDeAureo } from './gestosDeSer';
import { CUADROS_POR_SEGUNDO, LADO_DEL_DIBUJO, ORIGEN, SOBRA } from './lienzoDeSer';
import { avanzarSer, crearSer, dibujarSer, pedirGesto, type EstadoDeSer, type Figura } from './motorDeSer';

export interface PropsDeSerVivo {
  gesto: GestoDeAureo;
  size: number;
  navidad: boolean;
  /** `false` lo deja en la pose en la que está: nadie lo ve. */
  activo: boolean;
  /** Ya hay un dibujo en el lienzo: se puede sacar la foto fija que va debajo. */
  alDibujar: () => void;
}

/** `#RRGGBB` o `#RRGGBBAA` a los cuatro números que pide Skia. Se hace una vez. */
const COLORES = PALETA.map(hex => [1, 3, 5, 7].map(i => (i < hex.length ? parseInt(hex.slice(i, i + 2), 16) / 255 : 1)));

type Pinturas = { rellenos: SkPaint[]; bordes: SkPaint[] };

/* Ayudantes primero y el componente al final: cada worklet copia al compilarse los que usa (ver `OrbeDePuntos`). */
function pinturas(): Pinturas {
  'worklet';
  const g = globalThis as { __renaserSerPinturas?: Pinturas };
  if (g.__renaserSerPinturas === undefined) {
    const hacer = (color: number[], borde: boolean) => {
      const p = Skia.Paint();
      p.setAntiAlias(true);
      p.setColor(new Float32Array(color));
      if (borde) {
        p.setStyle(PaintStyle.Stroke);
        p.setStrokeCap(StrokeCap.Round);
        p.setStrokeJoin(StrokeJoin.Round);
      }
      return p;
    };
    g.__renaserSerPinturas = { rellenos: COLORES.map(c => hacer(c, false)), bordes: COLORES.map(c => hacer(c, true)) };
  }
  return g.__renaserSerPinturas;
}

function trazoDeSkia(trazo: Trazo): SkPath {
  'worklet';
  const b = Skia.PathBuilder.Make();
  let i = 0;
  while (i < trazo.length) {
    const orden = trazo[i];
    if (orden === 0) b.moveTo(trazo[i + 1], trazo[i + 2]);
    else if (orden === 1) b.cubicTo(trazo[i + 1], trazo[i + 2], trazo[i + 3], trazo[i + 4], trazo[i + 5], trazo[i + 6]);
    else b.close();
    i += orden === 0 ? 3 : orden === 1 ? 7 : 1;
  }
  return b.detach();
}

function grabar(figuras: Figura[], size: number): SkPicture {
  'worklet';
  const { rellenos, bordes } = pinturas();
  const grabadora = Skia.PictureRecorder();
  const lienzo = grabadora.beginRecording(Skia.XYWHRect(0, 0, size * (1 + 2 * SOBRA.lado), size * (1 + SOBRA.arriba + SOBRA.abajo)));
  const escala = size / LADO_DEL_DIBUJO;
  lienzo.translate(size * SOBRA.lado, size * SOBRA.arriba);
  lienzo.scale(escala, escala);
  lienzo.translate(-ORIGEN.x, -ORIGEN.y);
  let recorte: Trazo | undefined;
  for (const f of figuras) {
    if (f.dentro !== recorte) {
      if (recorte) lienzo.restore();
      if (f.dentro) {
        lienzo.save();
        lienzo.clipPath(trazoDeSkia(f.dentro), ClipOp.Intersect, true);
      }
      recorte = f.dentro;
    }
    const pintura = f.borde ? bordes[f.color] : rellenos[f.color];
    if (f.borde) pintura.setStrokeWidth(f.borde);
    lienzo.drawPath(trazoDeSkia(f.trazo), pintura);
  }
  if (recorte) lienzo.restore();
  return grabadora.finishRecordingAsPicture();
}

/** Lo que muestra el lienzo antes del primer cuadro: nada (debajo está la foto fija). */
const VACIA = grabar([], 1);

/**
 * SER vivo en el teléfono (spec 067). El motor, los resortes y el dibujo corren en el hilo de la interfaz: React solo avisa qué gesto toca.
 * El lienzo es más grande que `size` (`SOBRA`) para que el salto y el ala no se corten, pero no ocupa lugar ni recibe toques.
 */
function SerVivoSinMemo({ gesto, size, navidad, activo, alDibujar }: PropsDeSerVivo) {
  const ser = useSharedValue<EstadoDeSer | null>(null);
  const pedido = useSharedValue<GestoDeAureo>(gesto);
  const foto = useSharedValue<SkPicture>(VACIA);
  const periodo = useSharedValue(0);
  const cuadros = useSharedValue(0);
  const espera = useSharedValue(0);

  useEffect(() => {
    pedido.set(gesto);
  }, [gesto, pedido]);

  const reloj = useFrameCallback(info => {
    'worklet';
    const paso = info.timeSincePreviousFrame ?? 0;
    periodo.set(periodoSuavizado(periodo.get(), paso));
    espera.set(espera.get() + paso);
    cuadros.set(cuadros.get() + 1);
    const primero = ser.get() === null;
    if (!primero && cuadros.get() < cuadrosPorDibujo(periodo.get(), CUADROS_POR_SEGUNDO)) return;
    // El estado nace y vive en este hilo: se cambia en su sitio y no avisa a nadie.
    if (primero) ser.set(crearSer(pedido.get(), 1 + Math.floor(Math.random() * 1e6)));
    const e = ser.get()!;
    if (e.gesto !== pedido.get()) pedirGesto(e, pedido.get());
    avanzarSer(e, primero ? 0 : espera.get() / 1000);
    espera.set(0);
    cuadros.set(0);
    foto.set(grabar(dibujarSer(e, navidad), size));
    if (primero) scheduleOnRN(alDibujar);
  }, false);

  useEffect(() => {
    reloj.setActive(activo);
  }, [activo, reloj]);

  return (
    <Canvas
      pointerEvents="none"
      testID="ser-vivo"
      style={[
        estilos.lienzo,
        { left: -size * SOBRA.lado, top: -size * SOBRA.arriba, width: size * (1 + 2 * SOBRA.lado), height: size * (1 + SOBRA.arriba + SOBRA.abajo) },
      ]}
    >
      <Picture picture={foto} />
    </Canvas>
  );
}

export const SerVivo = React.memo(SerVivoSinMemo);

const estilos = StyleSheet.create({ lienzo: { position: 'absolute' } });
