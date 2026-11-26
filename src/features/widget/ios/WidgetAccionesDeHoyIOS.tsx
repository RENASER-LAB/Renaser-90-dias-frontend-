import { HStack, Link, Rectangle, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  clipShape,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  strokeBorder,
  widgetURL,
  multilineTextAlignment,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { ContenidoDelWidget } from '../utils/contenidoDelWidget';

/**
 * Spec 059: el widget de «Tus acciones de hoy» en iPhone (WidgetKit, con `expo-widgets`). Mismo contenido que el de Android: lo decide
 * `contenidoDelWidget` y llega ya armado como props de cada entrada de la línea de tiempo (`repintarElWidgetIOS`).
 *
 * El cuerpo de la función `'widget'` corre en un entorno aislado: sin imports, sin variables del módulo, sin funciones auxiliares. Por eso
 * los colores (los de `tokens.ts`, copiados) y los textos van adentro. Mediano: hasta 3 acciones, cada una un `Link` a su hoja. Pequeño:
 * el contador y la siguiente; WidgetKit solo deja un `widgetURL` en el pequeño, que abre la hoja de la siguiente.
 *
 * Diseño aprobado el 26/11 (la ruta en chico), hasta donde WidgetKit lo permite: nodos redondos unidos por una línea, hecho en dorado
 * con ✓, el siguiente más grande con borde dorado y su hora, lo que falta apagado. Sin el fénix a color: `expo-widgets` no carga
 * imágenes propias en el widget, así que la marca va en texto. Sin dispositivo, no se pudo ver en pantalla.
 */
export const NOMBRE_DEL_WIDGET_IOS = 'AccionesDeHoy';

const AccionesDeHoyIOS = (props: ContenidoDelWidget, environment: WidgetEnvironment) => {
  'widget';
  const oscuro = environment.colorScheme === 'dark';
  const fondo = oscuro ? '#0F0D0A' : '#FBF8F1';
  const texto = oscuro ? '#F3EBDA' : '#1E1B18';
  const suave = oscuro ? '#9C8A68' : '#6A6358';
  const marca = oscuro ? '#D9BC82' : '#7E6531';
  const contador = oscuro ? '#E6C67F' : '#7E6531';
  const oro = '#B2924F';
  const checkSobreOro = oscuro ? '#1A1509' : '#FFFFFF';
  const siguienteFondo = oscuro ? '#1A1610' : '#FFFFFF';
  const siguienteBorde = oscuro ? '#E6C67F' : '#B2924F';
  const siguienteHora = oscuro ? '#E6C67F' : '#1E1B18';
  const faltaFondo = oscuro ? '#241F17' : '#EFE8DA';
  const faltaHora = oscuro ? '#9C8A68' : '#8A8276';
  const lineaApagada = oscuro ? '#3A3226' : '#E6DCC8';
  const pequeno = environment.widgetFamily === 'systemSmall';
  const marco = frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' });

  if (props.tipo !== 'CON_ACCIONES') {
    const sinAcciones = props.tipo === 'SIN_ACCIONES';
    return (
      <VStack alignment="leading" spacing={4} modifiers={[widgetURL(props.enlace), containerBackground(fondo, 'widget'), marco]}>
        <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(marca)]}>{sinAcciones ? 'NaSer · hoy' : 'NaSer'}</Text>
        <Text modifiers={[font({ size: 18, weight: 'bold' }), foregroundStyle(texto), lineLimit(3)]}>{props.texto}</Text>
        {sinAcciones ? <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(marca)]}>Toca para ir a Plan ›</Text> : null}
      </VStack>
    );
  }

  const nodo = (a: any) => {
    const lado = a.esSiguiente ? (pequeno ? 26 : 46) : pequeno ? 20 : 34;
    const etiqueta = a.cumplida ? '✓' : pequeno ? '' : (a.hora ?? '');
    const colorTexto = a.cumplida ? checkSobreOro : a.esSiguiente ? siguienteHora : faltaHora;
    const relleno = a.cumplida ? oro : a.esSiguiente ? siguienteFondo : faltaFondo;
    const modificadores = [
      font({ size: a.cumplida ? 15 : 10, weight: 'bold' }),
      foregroundStyle(colorTexto),
      frame({ width: lado, height: lado }),
      background(relleno),
      clipShape('circle'),
    ];
    if (a.esSiguiente) modificadores.push(strokeBorder({ content: siguienteBorde, style: { lineWidth: pequeno ? 2 : 3 }, shape: 'circle' }));
    return <Text modifiers={modificadores}>{etiqueta}</Text>;
  };

  const ruta = (acciones: any[], conEnlace: boolean) => (
    <HStack spacing={0}>
      {acciones.map((a: any, i: number) => (
        <HStack key={a.id} spacing={0}>
          {i > 0 ? (
            <Rectangle
              modifiers={[
                foregroundStyle(acciones[i - 1].cumplida ? oro : lineaApagada),
                frame({ minWidth: 6, maxWidth: 10000, height: 3 }),
                clipShape('capsule'),
              ]}
            />
          ) : null}
          {conEnlace ? <Link destination={a.enlace}>{nodo(a)}</Link> : nodo(a)}
        </HStack>
      ))}
    </HStack>
  );

  if (props.todoCumplido) {
    return (
      <VStack alignment="leading" spacing={4} modifiers={[widgetURL(props.enlaceDelPlan), containerBackground(fondo, 'widget'), marco]}>
        <Text modifiers={[font({ size: 20, weight: 'bold' }), foregroundStyle(texto)]}>Día cumplido</Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(suave), lineLimit(2)]}>
          {`${props.cumplidas} de ${props.total}${props.manana ? `. Mañana te esperan ${props.manana}.` : ''}`}
        </Text>
        {ruta(props.visibles, false)}
      </VStack>
    );
  }

  if (pequeno) {
    const s = props.siguiente;
    return (
      <VStack
        alignment="leading"
        spacing={4}
        modifiers={[widgetURL(s ? s.enlace : props.enlaceDelPlan), containerBackground(fondo, 'widget'), marco]}
      >
        <HStack>
          <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(marca)]}>NaSer</Text>
          <Spacer />
          <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(contador)]}>{`${props.cumplidas}/${props.total}`}</Text>
        </HStack>
        {ruta(props.visibles, false)}
        <Spacer />
        <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(marca)]}>{s && s.hora ? `Sigue · ${s.hora}` : 'Sigue'}</Text>
        <Text modifiers={[font({ size: 19, weight: 'bold' }), foregroundStyle(texto), lineLimit(1)]}>{s ? s.titulo : ''}</Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={8} modifiers={[widgetURL(props.enlaceDelPlan), containerBackground(fondo, 'widget'), marco]}>
      <HStack>
        <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(marca)]}>NaSer · hoy</Text>
        <Spacer />
        <Text modifiers={[font({ size: 26, weight: 'bold' }), foregroundStyle(contador)]}>{String(props.cumplidas)}</Text>
        <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(suave)]}>{` de ${props.total}`}</Text>
      </HStack>
      {ruta(props.visibles, true)}
      <HStack spacing={4}>
        {props.visibles.map((a: any, i: number) => (
          <Text
            key={a.id}
            modifiers={[
              font({ size: 11, weight: a.esSiguiente ? 'bold' : 'regular' }),
              foregroundStyle(a.esSiguiente ? texto : suave),
              lineLimit(1),
              frame({ maxWidth: 10000, alignment: i === 0 ? 'leading' : i === props.visibles.length - 1 ? 'trailing' : 'center' }),
              multilineTextAlignment(i === 0 ? 'leading' : i === props.visibles.length - 1 ? 'trailing' : 'center'),
            ]}
          >
            {a.titulo}
          </Text>
        ))}
      </HStack>
    </VStack>
  );
};

export default createWidget<ContenidoDelWidget>(NOMBRE_DEL_WIDGET_IOS, AccionesDeHoyIOS);
