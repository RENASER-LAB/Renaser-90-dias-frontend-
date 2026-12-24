import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import * as objetivosApi from '../api/objetivosApi';
import { llegoAlUltimoDia, type SemanaDespuesDelPrograma } from '../utils/despuesDelPrograma';

/**
 * La semana de quien ya llegó a su último día, leída del servidor. `null` para quien sigue en su programa (no se pide nada) y mientras no
 * se pudo leer: la pantalla queda como antes y vuelve a preguntar en la próxima visita.
 */
export function useSemanaDespuesDelPrograma(diaPrograma: number, duracionDias?: number | null): SemanaDespuesDelPrograma | null {
  const termino = llegoAlUltimoDia(diaPrograma, duracionDias);
  const [semana, setSemana] = useState<SemanaDespuesDelPrograma | null>(null);

  useFocusEffect(
    useCallback(() => {
      let vigente = true;
      if (termino) {
        objetivosApi
          .obtenerSemanaEnCurso()
          .then(leida => {
            if (vigente) setSemana(leida);
          })
          .catch(() => undefined);
      }
      return () => {
        vigente = false;
      };
    }, [termino]),
  );

  return termino ? semana : null;
}
