import { rutaDelEnlaceDelWidget } from './contenidoDelWidget';

/**
 * Spec 059: qué hacer con una URL del widget. `getInitialURL` devuelve la MISMA url de arranque mientras viva el proceso, así que esa
 * se atiende una sola vez; el evento `url` es un toque nuevo cada vez, aunque sea la misma acción otra vez (si se descarta, tocar la
 * misma acción por segunda vez en el mismo arranque no abría nada).
 */
export function crearAtendedorDeUrls(anotar: (ruta: string) => unknown) {
  let ultimaInicial: string | null = null;
  const atender = (url: string | null | undefined): void => {
    const ruta = rutaDelEnlaceDelWidget(url);
    if (ruta) anotar(ruta);
  };
  return {
    inicial(url: string | null | undefined): void {
      if (!url || url === ultimaInicial) return;
      if (rutaDelEnlaceDelWidget(url)) ultimaInicial = url;
      atender(url);
    },
    evento(url: string | null | undefined): void {
      atender(url);
    },
  };
}
