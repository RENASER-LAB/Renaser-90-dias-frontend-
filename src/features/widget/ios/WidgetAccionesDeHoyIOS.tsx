import { HStack, Link, Rectangle, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  clipShape,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  padding,
  strikethrough,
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
 * los colores y los textos van adentro.
 *
 * Diseño aprobado el 27/11 (propuesta 2), hasta donde WidgetKit lo permite: «Hoy · Día N» y el chip del semáforo (círculo con su
 * símbolo ✓ ! × ·), el título del estado y la cuenta «N de 3», y una fila por acción con su eje (hecha con ✓ y tachada, la siguiente con
 * anillo y en negrita). Mediano: cada fila es un `Link` a la hoja de su acción. Pequeño: el chip, «N de 3», una barra con un tramo por
 * acción y los ejes; WidgetKit solo deja un `widgetURL` en el pequeño y abre Plan del día.
 *
 * Sin la imagen de fondo del fénix: `expo-widgets` no carga imágenes propias en el widget, así que el fondo es un color liso crema
 * o negro. Sin dispositivo, no se pudo ver en pantalla.
 */
export const NOMBRE_DEL_WIDGET_IOS = 'AccionesDeHoy';

const AccionesDeHoyIOS = (props: ContenidoDelWidget, environment: WidgetEnvironment) => {
  'widget';
  const oscuro = environment.colorScheme === 'dark';
  const fondo = oscuro ? '#0F0D0A' : '#FBF1DC';
  const texto = oscuro ? '#F6F4EE' : '#1E1B18';
  const suave = oscuro ? '#C5BEB3' : '#5B5448';
  const marca = oscuro ? '#D6B26A' : '#8A6D2F';
  const oro = oscuro ? '#D6B26A' : '#B08D4A';
  const checkSobreOro = oscuro ? '#1A1612' : '#FFFFFF';
  const vacioBorde = oscuro ? '#6E5D3C' : '#C9B48A';
  const apagado = oscuro ? '#8F897F' : '#8C867B';
  const barraApagada = oscuro ? '#3A3224' : '#E8DCC0';
  const chipFondo = oscuro ? '#2A2418' : '#FFFFFF';
  const circulos: any = { verde: '#2F8A4E', ambar: '#C27C12', rojo: '#C2453E', sinDatos: '#A39B8D' };
  const tintas: any = oscuro
    ? { verde: '#6FD08F', ambar: '#F0B75A', rojo: '#F08A83', sinDatos: '#B7AFA3' }
    : { verde: '#2F8A4E', ambar: '#C27C12', rojo: '#C2453E', sinDatos: '#7A7366' };
  const simbolos: any = { verde: '✓', ambar: '!', rojo: '×', sinDatos: '·' };
  const palabras: any = { verde: 'En verde', ambar: 'En ámbar', rojo: 'En rojo', sinDatos: 'Sin dato' };
  const pequeno = environment.widgetFamily === 'systemSmall';
  const marco = frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' });

  const chip = (programa: any) => {
    const estado = programa && programa.semaforo ? programa.semaforo.estado : 'sinDatos';
    const pct = programa && programa.semaforo && programa.semaforo.porcentaje !== null ? ` · ${programa.semaforo.porcentaje} %` : '';
    return (
      <HStack spacing={4} modifiers={[padding({ leading: 3, trailing: 8, vertical: 3 }), background(chipFondo), clipShape('capsule')]}>
        <Text
          modifiers={[
            font({ size: 11, weight: 'bold' }),
            foregroundStyle('#FFFFFF'),
            frame({ width: 16, height: 16 }),
            background(circulos[estado]),
            clipShape('circle'),
          ]}
        >
          {simbolos[estado]}
        </Text>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(tintas[estado])]}>{`${palabras[estado]}${estado === 'sinDatos' ? '' : pct}`}</Text>
      </HStack>
    );
  };

  if (props.tipo !== 'CON_ACCIONES') {
    const sinAgendar = props.tipo === 'SIN_ACCIONES';
    return (
      <VStack alignment="leading" spacing={5} modifiers={[widgetURL(props.enlace), containerBackground(fondo, 'widget'), marco]}>
        {sinAgendar ? chip((props as any).programa) : <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(marca)]}>NaSer</Text>}
        <Text modifiers={[font({ size: pequeno ? 16 : 20, weight: 'bold' }), foregroundStyle(texto), lineLimit(2)]}>{props.titulo}</Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(suave), lineLimit(2)]}>{props.detalle}</Text>
        <Text
          modifiers={[
            font({ size: 12, weight: 'bold' }),
            foregroundStyle(oscuro ? '#1A1612' : '#FFFFFF'),
            padding({ horizontal: 12, vertical: 6 }),
            background(oro),
            clipShape('capsule'),
          ]}
        >
          {props.boton}
        </Text>
      </VStack>
    );
  }

  const cuenta = (tam: number) => (
    <HStack spacing={2}>
      <Text modifiers={[font({ size: tam, weight: 'bold' }), foregroundStyle(texto)]}>{String(props.cumplidas)}</Text>
      <Text modifiers={[font({ size: Math.round(tam * 0.55), weight: 'bold' }), foregroundStyle(suave)]}>{` de ${props.total}`}</Text>
    </HStack>
  );

  if (pequeno) {
    return (
      <VStack alignment="center" spacing={5} modifiers={[widgetURL(props.enlaceDelPlan), containerBackground(fondo, 'widget'), marco]}>
        <Spacer />
        {chip(props.programa)}
        {cuenta(26)}
        <HStack spacing={4}>
          {Array.from({ length: Math.min(props.total, 8) }).map((_: any, i: number) => (
            <Rectangle
              key={String(i)}
              modifiers={[foregroundStyle(i < props.cumplidas ? oro : barraApagada), frame({ minWidth: 10, maxWidth: 10000, height: 5 }), clipShape('capsule')]}
            />
          ))}
        </HStack>
        <Text modifiers={[font({ size: 10 }), foregroundStyle(suave), lineLimit(1)]}>{props.ejes}</Text>
      </VStack>
    );
  }

  const fila = (a: any) => (
    <Link key={a.id} destination={a.enlace}>
      <HStack spacing={6}>
        <Text
          modifiers={[
            font({ size: 10, weight: 'bold' }),
            foregroundStyle(a.cumplida ? checkSobreOro : texto),
            frame({ width: 16, height: 16 }),
            background(a.cumplida ? oro : fondo),
            clipShape('circle'),
            strokeBorder({ content: a.cumplida || a.esSiguiente ? oro : vacioBorde, style: { lineWidth: 2 }, shape: 'circle' }),
          ]}
        >
          {a.cumplida ? '✓' : ''}
        </Text>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(marca), frame({ width: 64, alignment: 'leading' }), lineLimit(1)]}>{a.eje}</Text>
        <Text
          modifiers={[
            font({ size: 12, weight: a.esSiguiente ? 'bold' : 'regular' }),
            foregroundStyle(a.cumplida ? apagado : texto),
            strikethrough({ isActive: a.cumplida, pattern: 'solid' }),
            lineLimit(1),
          ]}
        >
          {a.titulo}
        </Text>
      </HStack>
    </Link>
  );

  return (
    <VStack alignment="leading" spacing={5} modifiers={[widgetURL(props.enlaceDelPlan), containerBackground(fondo, 'widget'), marco]}>
      <HStack>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(marca)]}>{props.programa.diaCorto ? `Hoy · ${props.programa.diaCorto}` : 'Hoy'}</Text>
        <Spacer />
        {chip(props.programa)}
      </HStack>
      <HStack>
        <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(texto), lineLimit(1), multilineTextAlignment('leading')]}>{props.titulo}</Text>
        <Spacer />
        {cuenta(20)}
      </HStack>
      {props.visibles.map((a: any) => fila(a))}
    </VStack>
  );
};

export default createWidget<ContenidoDelWidget>(NOMBRE_DEL_WIDGET_IOS, AccionesDeHoyIOS);
