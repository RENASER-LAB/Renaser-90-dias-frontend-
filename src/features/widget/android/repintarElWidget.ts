import { requestWidgetUpdate } from 'react-native-android-widget';

import { leerLaCopiaDelWidget } from '../almacen/copiaDelWidget';
import { contenidoDelWidget } from '../utils/contenidoDelWidget';
import { NOMBRE_DEL_WIDGET_MEDIANO, NOMBRE_DEL_WIDGET_PEQUENO, widgetDeAccionesDeHoy } from './WidgetAccionesDeHoy';

/** Vuelve a pintar los widgets que haya en la pantalla de inicio con la última copia guardada. */
export async function repintarElWidget(): Promise<void> {
  const copia = await leerLaCopiaDelWidget();
  const contenido = contenidoDelWidget(copia, new Date());
  for (const nombre of [NOMBRE_DEL_WIDGET_MEDIANO, NOMBRE_DEL_WIDGET_PEQUENO]) {
    await requestWidgetUpdate({ widgetName: nombre, renderWidget: info => widgetDeAccionesDeHoy(nombre, contenido, info.height, info.width) });
  }
}
