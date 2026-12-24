import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Cómo ve cada persona su semana en Plan (2026-12-22): en lista o en camino. Vive en el teléfono, por cuenta, como las preferencias de los
 * recordatorios (`notificaciones/almacenDePreferencias`): es de la persona y cerrar sesión no la borra. Arranca en camino:
 * «desde un inicio debe de aparecer la parte de la ruta para que sea interactivo para las personas» (el dueño, 2026-12-22).
 */
export type VistaDeLaSemana = 'lista' | 'camino';

export const VISTA_DE_ARRANQUE: VistaDeLaSemana = 'camino';

const CLAVE = 'renaser.plan.vistaDeLaSemana.';
/** Lo ya leído en esta sesión: al volver a montar Plan no parpadea de una vista a la otra. */
const leidas = new Map<string, VistaDeLaSemana>();

export function useVistaDeLaSemana(userId: string | null | undefined): [VistaDeLaSemana, () => void] {
  const [vista, setVista] = useState<VistaDeLaSemana>(() => (userId ? leidas.get(userId) : undefined) ?? VISTA_DE_ARRANQUE);

  useEffect(() => {
    if (!userId) return;
    let vigente = true;
    AsyncStorage.getItem(CLAVE + userId)
      .then(guardada => {
        if (!vigente) return;
        const leida: VistaDeLaSemana = guardada === 'camino' || guardada === 'lista' ? guardada : VISTA_DE_ARRANQUE;
        leidas.set(userId, leida);
        setVista(leida);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [userId]);

  const alternar = useCallback(() => {
    const otra: VistaDeLaSemana = vista === 'lista' ? 'camino' : 'lista';
    setVista(otra);
    if (!userId) return;
    leidas.set(userId, otra);
    // Guardar una preferencia no puede tumbar la pantalla.
    AsyncStorage.setItem(CLAVE + userId, otra).catch(() => undefined);
  }, [vista, userId]);

  return [vista, alternar];
}
