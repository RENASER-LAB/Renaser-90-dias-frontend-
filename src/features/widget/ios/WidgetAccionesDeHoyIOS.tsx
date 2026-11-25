import { HStack, Image, Link, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  padding,
  widgetURL,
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
 */
export const NOMBRE_DEL_WIDGET_IOS = 'AccionesDeHoy';

const AccionesDeHoyIOS = (props: ContenidoDelWidget, environment: WidgetEnvironment) => {
  'widget';
  const oscuro = environment.colorScheme === 'dark';
  const fondo = oscuro ? '#161513' : '#FDFCFA';
  const texto = oscuro ? '#F6F4EE' : '#1E1B18';
  const suave = oscuro ? '#C5BEB3' : '#4A453D';
  const dorado = oscuro ? '#C6A45C' : '#856C35';
  const verde = oscuro ? '#70D2A0' : '#2F7D57';
  const pequeno = environment.widgetFamily === 'systemSmall';

  if (props.tipo !== 'CON_ACCIONES') {
    return (
      <VStack
        alignment="leading"
        spacing={4}
        modifiers={[widgetURL(props.enlace), containerBackground(fondo, 'widget'), frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'leading' })]}
      >
        <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(dorado)]}>NaSer</Text>
        <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(texto), lineLimit(3)]}>{props.texto}</Text>
      </VStack>
    );
  }

  if (pequeno) {
    const s = props.siguiente;
    return (
      <VStack
        alignment="leading"
        spacing={2}
        modifiers={[
          widgetURL(s ? s.enlace : props.enlaceDelPlan),
          containerBackground(fondo, 'widget'),
          frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'leading' }),
        ]}
      >
        <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(dorado)]}>NaSer · hoy</Text>
        <Text modifiers={[font({ size: 26, weight: 'bold' }), foregroundStyle(texto)]}>{`${props.cumplidas} de ${props.total}`}</Text>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(texto), lineLimit(2)]}>
          {s ? `${s.hora ? `${s.hora} · ` : ''}${s.titulo}` : 'Todo cumplido hoy'}
        </Text>
      </VStack>
    );
  }

  return (
    <VStack
      alignment="leading"
      spacing={6}
      modifiers={[widgetURL(props.enlaceDelPlan), containerBackground(fondo, 'widget'), frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' })]}
    >
      <HStack spacing={6}>
        <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(dorado)]}>{props.encabezado}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 11 }), foregroundStyle(suave)]}>{props.actualizadoA}</Text>
      </HStack>
      {props.visibles.map(a => (
        <Link key={a.id} destination={a.enlace}>
          <HStack spacing={8} modifiers={[frame({ maxWidth: 10000, alignment: 'leading' }), padding({ vertical: 2 })]}>
            <Image
              systemName={a.cumplida ? 'checkmark.circle.fill' : 'circle'}
              size={18}
              color={a.cumplida ? verde : a.esSiguiente ? dorado : suave}
            />
            <Text modifiers={[font({ size: 14, weight: a.esSiguiente ? 'bold' : 'regular' }), foregroundStyle(a.cumplida ? suave : texto), lineLimit(1)]}>
              {a.titulo}
            </Text>
            <Spacer />
            <Text modifiers={[font({ size: 12 }), foregroundStyle(a.esSiguiente ? dorado : suave)]}>{a.hora ?? ''}</Text>
          </HStack>
        </Link>
      ))}
      {props.sobran > 0 ? <Text modifiers={[font({ size: 12 }), foregroundStyle(suave)]}>{`+${props.sobran} más`}</Text> : <Spacer />}
    </VStack>
  );
};

export default createWidget<ContenidoDelWidget>(NOMBRE_DEL_WIDGET_IOS, AccionesDeHoyIOS);
