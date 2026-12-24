/**
 * La celebración del cierre de semana (spec 058 FR-029): una sola por semana, al cerrar la última área que la tenía armada. Se prepara al
 * guardar bien ese «Cierre de semana» y se muestra cuando la hoja ya se cerró. Las acciones de la semana las cuenta el servidor (el 80/20): las lecturas de Plan no traen los días que ya pasaron.
 */
import { useCallback, useRef, useState } from 'react';

import { obtenerOchentaVeinteDeLaPersona } from '../../../ochenta-veinte/api/ochentaVeinteApi';
import type { EjeObjetivo } from '../../types/objetivos.types';
import { contenidoDeLaSemana, type ContenidoDeCelebracion, type DatosDeLaSemana } from '../utils/reglas';

/** Lo que se espera a las cifras de la semana; sin ellas la celebración sale igual, sin las acciones. */
export const ESPERA_DE_LAS_CIFRAS_MS = 1500;

/** Las acciones de esas áreas juntas. */
export async function accionesDeLaSemana(ejes: readonly EjeObjetivo[], numeroSemana: number): Promise<DatosDeLaSemana['acciones']> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const tope = new Promise<null>(resolver => {
    reloj = setTimeout(() => resolver(null), ESPERA_DE_LAS_CIFRAS_MS);
  });
  const lectura = (async () => {
    const vista = await obtenerOchentaVeinteDeLaPersona('SEMANA', null);
    if (vista.numero !== numeroSemana) return null;
    const delasAreas = vista.cifras.porEje.filter(c => ejes.some(eje => eje === c.eje));
    return {
      hechas: delasAreas.reduce((suma, c) => suma + c.cumplidas, 0),
      total: delasAreas.reduce((suma, c) => suma + c.planificadas, 0),
    };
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
      const acciones = await accionesDeLaSemana(datos.ejes, datos.numeroSemana);
      setContenido(contenidoDeLaSemana({ ...datos, acciones }));
    }, []),
    cerrar: useCallback(() => setContenido(null), []),
  };
}
