import { contenidoDelWidget, type CopiaDelWidget } from '../utils/contenidoDelWidget';
import WidgetAccionesDeHoyIOS from './WidgetAccionesDeHoyIOS';

/**
 * Spec 059: en iPhone el widget no corre código propio: WidgetKit pinta la línea de tiempo que la app le dejó. Se dejan dos entradas:
 * lo de ahora y lo de un minuto después de la medianoche (`contenidoDelWidget` ya sabe que una copia de otro día no es de hoy), así
 * a las 00:00 el widget deja de mostrar las acciones de ayer aunque la app no se abra.
 */
export function repintarElWidgetIOS(copia: CopiaDelWidget): void {
  const ahora = new Date();
  const despuesDeMedianoche = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1, 0, 1, 0, 0);
  WidgetAccionesDeHoyIOS.updateTimeline([
    { date: ahora, props: contenidoDelWidget(copia, ahora) },
    { date: despuesDeMedianoche, props: contenidoDelWidget(copia, despuesDeMedianoche) },
  ]);
}
