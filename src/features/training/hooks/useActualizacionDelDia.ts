import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { elDiaSigueAbierto, milisegundosDelDia, type ContextoDelDia } from '../../habits/api/diaDeHabitosApi';

type Opciones = {
  activa: boolean;
  contexto: ContextoDelDia | null | undefined;
  actualizar: (invalidar?: boolean) => Promise<void>;
};

/**
 * El foco lo entrega la pantalla. Los timers y oyentes solo viven mientras Training está activo.
 *
 * > **Corregido el 2026-12-24.** Cada vez que se volvía a la pestaña o a la app se BORRABA la lista y se pedía de cero: Entrenar se veía en blanco hasta que
 * > contestaba el servidor. Ahora, si el día que se muestra sigue abierto, la lista se queda y se actualiza detrás; se borra solo si ese día ya cerró (o no
 * > se sabe), que es lo que cuida de no ofrecer los hábitos de ayer.
 */
export function useActualizacionDelDia({ activa, contexto, actualizar }: Opciones): void {
  const contextoRef = useRef(contexto);
  contextoRef.current = contexto;
  /** ¿Hay que borrar lo que se ve antes de volver a pedir? */
  const hayQueBorrar = () => !contextoRef.current || !elDiaSigueAbierto(contextoRef.current);

  useEffect(() => {
    if (!activa) return;
    void actualizar(hayQueBorrar());
  }, [activa, actualizar]);

  useEffect(() => {
    if (!activa) return;
    let enPrimerPlano = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
    const visible = () => enPrimerPlano && (Platform.OS !== 'web' || document.visibilityState !== 'hidden');
    const alVolver = () => { if (visible()) void actualizar(hayQueBorrar()); };
    const suscripcion = AppState.addEventListener('change', estado => {
      const estabaActivo = enPrimerPlano;
      enPrimerPlano = estado === 'active';
      if (enPrimerPlano && !estabaActivo) alVolver();
    });
    // También recupera si el sistema suspendió un timer o no llegó un evento de actividad.
    const revision = setInterval(() => {
      if (!visible()) return;
      if (hayQueBorrar()) void actualizar(true);
    }, 60_000);
    if (Platform.OS === 'web') {
      window.addEventListener('focus', alVolver);
      document.addEventListener('visibilitychange', alVolver);
    }
    return () => {
      suscripcion.remove(); clearInterval(revision);
      if (Platform.OS === 'web') {
        window.removeEventListener('focus', alVolver);
        document.removeEventListener('visibilitychange', alVolver);
      }
    };
  }, [activa, actualizar]);

  useEffect(() => {
    if (!activa || !contexto) return;
    const timer = setTimeout(() => { void actualizar(true); }, Math.max(0, milisegundosDelDia(contexto)));
    return () => clearTimeout(timer);
  }, [activa, contexto, actualizar]);
}
