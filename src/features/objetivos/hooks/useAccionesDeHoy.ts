import { esSinSenal } from '../../sinRed/utils/sinSenal';
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import * as objetivosApi from '../api/objetivosApi';
import { publicarEnElWidget } from '../../widget/almacen/copiaDelWidget';
import { copiaParaElWidget } from '../../widget/utils/contenidoDelWidget';
import type { RocaDiariaApi } from '../types/objetivos.types';

/**
 * Las acciones de HOY para «Tus acciones de hoy» de Plan (spec 016): la misma lectura que Hoy y Training ya hacen
 * (`GET /rocks/today`), una sola vez cada vez que Plan vuelve al foco. Así lo que se registró en Training se ve al volver.
 *
 * `rocas` es `null` hasta la primera respuesta. Si una relectura falla se conserva lo último que se leyó y se avisa
 * (`fallo`): quitar de la vista lo que ya se tenía por un problema de red sería castigar a quien no hizo nada.
 */
export function useAccionesDeHoy() {
  const [rocas, setRocas] = useState<RocaDiariaApi[] | null>(null);
  const [fallo, setFallo] = useState(false);
  /** Cuándo llegó la última lectura buena (ms): quien necesita datos de DESPUÉS de cierto momento (el toque del widget) lo compara. */
  const [leidoEn, setLeidoEn] = useState(0);
  const consulta = useRef(0);

  const recargar = useCallback(async () => {
    const esta = ++consulta.current;
    try {
      const deHoy = await objetivosApi.obtenerRocasDeHoy();
      if (esta !== consulta.current) return;
      setRocas(deHoy);
      setLeidoEn(Date.now());
      // Spec 059: lo mismo que se ve en Plan queda en el widget de la pantalla de inicio.
      void publicarEnElWidget(copiaParaElWidget(deHoy, new Date()));
      setFallo(false);
    } catch (e) {
      if (esta !== consulta.current) return;
      setFallo(true);
      // Issue #298: sin señal, si lo guardado fuera de hoy no habría fallado; lo que quedaba es de otro día.
      if (esSinSenal(e)) setRocas(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void recargar();
    }, [recargar]),
  );

  return { rocas, fallo, leidoEn, recargar };
}
