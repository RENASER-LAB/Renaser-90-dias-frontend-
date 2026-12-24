/**
 * La celebración del fin del programa (spec 058 FR-028): sale sola una vez por programa, la primera vez que la persona abre Plan con el
 * programa recién terminado, y se puede volver a ver desde «Mi recorrido». El perfil (`POST /users/me`) solo se pide desde el último día.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import * as authApi from '../../../auth/api/authApi';
import { aUsuario } from '../../../auth/api/usuarioMapper';
import type { ResumenHomeApi } from '../../../home/types/home.types';
import { plazoDelObjetivo } from '../../utils/nombreDelObjetivo';
import type { EjeObjetivo, RocaDiariaApi, RocaMaestraApi } from '../../types/objetivos.types';
import { recordarElFinalVisto, yaVioElFinal } from '../estado/memoria';
import {
  contenidoDelFinal,
  metaDelFinal,
  terminoElPrograma,
  terminoHacePoco,
  todasLasMetasCumplidas,
  type ContenidoDeCelebracion,
  type FinDelPrograma,
} from '../utils/reglas';

interface Entrada {
  userId: string | null | undefined;
  nombre: string | null | undefined;
  resumen: ResumenHomeApi | null;
  ejes: readonly EjeObjetivo[];
  rocas: readonly RocaMaestraApi[];
  /** Los objetivos ya se leyeron bien: sin eso no se sabe si la meta se cumplió. */
  rocasListas: boolean;
  accionesDeHoy: { leidas: boolean; rocas: readonly RocaDiariaApi[] };
}

export function useCelebracionDelFinal({ userId, nombre, resumen, ejes, rocas, rocasListas, accionesDeHoy }: Entrada) {
  const duracionDias = resumen?.duracionDias ?? 90;
  const enElUltimoDia = Boolean(resumen?.inscrito) && (resumen?.diaPrograma ?? 0) >= duracionDias;
  const [fin, setFin] = useState<FinDelPrograma | null>(null);
  const [abierta, setAbierta] = useState(false);
  const enfocado = useRef(false);

  useFocusEffect(
    useCallback(() => {
      enfocado.current = true;
      let vigente = true;
      if (enElUltimoDia && userId) {
        authApi
          .miPerfil()
          .then(api => {
            if (vigente) setFin(aUsuario(api).finDelPrograma ?? null);
          })
          // Sin el perfil no se sabe si terminó: se vuelve a preguntar en la próxima visita.
          .catch(() => undefined);
      }
      return () => {
        vigente = false;
        enfocado.current = false;
        setAbierta(false);
      };
    }, [enElUltimoDia, userId]),
  );

  const terminado =
    enElUltimoDia &&
    terminoElPrograma(fin, new Date(), {
      leidas: accionesDeHoy.leidas,
      total: accionesDeHoy.rocas.length,
      pendientes: accionesDeHoy.rocas.filter(r => !r.completada).length,
    });
  const completadoEn = fin?.completadoEn ?? null;

  useEffect(() => {
    if (!terminado || !rocasListas || !userId || !completadoEn || !terminoHacePoco(completadoEn, new Date())) return undefined;
    let vigente = true;
    void yaVioElFinal(userId, completadoEn).then(vista => {
      if (!vigente || vista || !enfocado.current) return;
      setAbierta(true);
      void recordarElFinalVisto(userId, completadoEn);
    });
    return () => {
      vigente = false;
    };
  }, [terminado, rocasListas, userId, completadoEn]);

  const meta = metaDelFinal(rocas, ejes);
  const contenido: ContenidoDeCelebracion | null =
    abierta && resumen
      ? contenidoDelFinal({
          nombre,
          duracionDias,
          plazo: plazoDelObjetivo(resumen.duracionDias, resumen.formacion),
          meta,
          todasCumplidas: todasLasMetasCumplidas(rocas),
          mejorRacha: resumen.rachaMaxima,
          puntos: resumen.puntosLiga,
        })
      : null;

  return {
    /** Solo con el programa terminado se ofrece volver a verla. */
    terminado: terminado && rocasListas,
    contenido,
    /** La meta de la que habla, para «Anotar mi avance». */
    meta,
    abrir: useCallback(() => setAbierta(true), []),
    cerrar: useCallback(() => setAbierta(false), []),
  };
}
