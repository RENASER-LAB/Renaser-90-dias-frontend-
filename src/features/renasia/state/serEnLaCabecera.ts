import { useSyncExternalStore } from 'react';

/**
 * «Escribir a SER» desde la cabecera (rediseño de Entrenar, Comunidad y Yo, 2026-12-14).
 *
 * En esas tres pestañas SER se abre con el globo de la cabecera, como en el mockup del dueño, y el botón flotante del fénix no se dibuja:
 * serían dos entradas a lo mismo en la misma pantalla. El panel sigue siendo UNO, el de `RenasiaLauncher`, montado sobre el navegador; este
 * módulo es la señal entre los dos (mismo criterio que `chatEnPantalla`: un contador y un `Set` de oyentes).
 *
 * Donde no está esa cabecera (Hoy, Plan, Ajustes, las pantallas de cada rol) el botón flotante sigue como siempre.
 */

let cabeceras = 0;
const oyentes = new Set<() => void>();
const alPedir = new Set<() => void>();

/** Lo llama el globo de la cabecera mientras su pestaña está a la vista; devuelve cómo quitarlo. */
export function marcarSerEnLaCabecera(): () => void {
  cabeceras += 1;
  oyentes.forEach(o => o());
  return () => {
    cabeceras = Math.max(0, cabeceras - 1);
    oyentes.forEach(o => o());
  };
}

/** Abre el panel de SER. */
export function pedirAbrirSer(): void {
  alPedir.forEach(abrir => abrir());
}

/** `RenasiaLauncher` escucha el pedido. */
export function alPedirAbrirSer(abrir: () => void): () => void {
  alPedir.add(abrir);
  return () => {
    alPedir.delete(abrir);
  };
}

function suscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

const leer = () => cabeceras > 0;

/** `true` si la pantalla a la vista ya tiene a SER en su cabecera. */
export function useSerEnLaCabecera(): boolean {
  return useSyncExternalStore(suscribir, leer, leer);
}
