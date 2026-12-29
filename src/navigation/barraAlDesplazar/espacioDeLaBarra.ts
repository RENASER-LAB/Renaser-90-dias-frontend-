import { useSyncExternalStore } from 'react';

/**
 * Lo que la barra de pestañas le tapa a la pantalla por abajo (2026-12-29: flota, ya no ocupa lugar). Lo mide y lo dice `TabBar`; es 0 si no hay
 * barra o si la pantalla la quitó. Es un solo número para toda la app: hay una sola barra.
 *
 * Va aparte de `BarraInferior`, sin dependencias, para que una lista pueda dejarle su lugar sin arrastrar el gesto de esconderla.
 */
let espacio = 0;
const avisos = new Set<() => void>();

export function fijarEspacioDeLaBarra(alto: number): void {
  if (espacio === alto) return;
  espacio = alto;
  avisos.forEach(aviso => aviso());
}

function suscribir(aviso: () => void): () => void {
  avisos.add(aviso);
  return () => {
    avisos.delete(aviso);
  };
}

const leer = () => espacio;

export function useEspacioDeLaBarra(): number {
  return useSyncExternalStore(suscribir, leer, leer);
}
