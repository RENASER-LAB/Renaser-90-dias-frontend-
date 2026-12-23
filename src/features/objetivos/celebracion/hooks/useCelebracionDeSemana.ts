/**
 * La celebración del cierre de semana (spec 058 FR-029): se prepara al guardar bien el «Cierre de semana» y se muestra cuando la hoja ya se
 * cerró. Las acciones de la semana las cuenta el servidor (el 80/20): las lecturas de Plan no traen los días que ya pasaron.
 */
import { useCallback, useRef, useState } from 'react';

import { obtenerOchentaVeinteDeLaPersona } from '../../../ochenta-veinte/api/ochentaVeinteApi';
import type { EjeObjetivo } from '../../types/objetivos.types';
import { contenidoDeLaSemana, type ContenidoDeCelebracion, type DatosDeLaSemana } from '../utils/reglas';

/** Lo que se espera a las cifras de la semana; sin ellas la celebración sale igual, sin las acciones. */
export const ESPERA_DE_LAS_CIFRAS_MS = 1500;

export async function accionesDeLaSemana(eje: EjeObjetivo, numeroSemana: number): Promise<DatosDeLaSemana['acciones']> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const tope = new Promise<null>(resolver => {
    reloj = setTimeout(() => resolver(null), ESPERA_DE_LAS_CIFRAS_MS);
  });
  const lectura = (async () => {
    const vista = await obtenerOchentaVeinteDeLaPersona('SEMANA', null);
    const delEje = vista.numero === numeroSemana ? vista.cifras.porEje.find(c => c.eje === eje) : undefined;
    return delEje ? { hechas: delEje.cumplidas, total: delEje.planificadas } : null;
  })().catch(() => null);
  const acciones = await Promise.race([lectura, tope]);
  clearTimeout(reloj);
  return acciones;
}

export function useCelebracionDeSemana() {
  const porSalir = useRef<Omit<DatosDeLaSemana, 'acciones'> | null>(null);
  const [contenido, setContenido] = useState<ContenidoDeCelebracion | null>(null);
  return {
    contenido,
    /** La semana quedó cerrada: sale cuando la hoja termine de irse. */
    preparar: useCallback((datos: Omit<DatosDeLaSemana, 'acciones'>) => {
      porSalir.current = datos;
    }, []),
    alCerrarseLaHoja: useCallback(async () => {
      const datos = porSalir.current;
      porSalir.current = null;
      if (!datos) return;
      const acciones = await accionesDeLaSemana(datos.eje, datos.numeroSemana);
      setContenido(contenidoDeLaSemana({ ...datos, acciones }));
    }, []),
    cerrar: useCallback(() => setContenido(null), []),
  };
}
