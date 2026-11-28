import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { leerLaCopiaDelWidget } from '../almacen/copiaDelWidget';
import { contenidoDelWidget } from '../utils/contenidoDelWidget';
import { widgetDeAccionesDeHoy } from './WidgetAccionesDeHoy';

/**
 * Spec 059: lo que Android pide cuando el widget se agrega, se redimensiona o toca refrescarse (cada 30 min, y a la medianoche por
 * el cambio de día lo recalcula `contenidoDelWidget`). Lee la copia que dejó la app y la pinta; los toques abren la app con
 * `OPEN_URI` y no pasan por acá.
 */
export async function tareaDelWidget(props: WidgetTaskHandlerProps): Promise<void> {
  if (props.widgetAction === 'WIDGET_DELETED' || props.widgetAction === 'WIDGET_CLICK') return;
  const copia = await leerLaCopiaDelWidget();
  props.renderWidget(widgetDeAccionesDeHoy(props.widgetInfo.widgetName, contenidoDelWidget(copia, new Date()), props.widgetInfo.height, props.widgetInfo.width));
}
