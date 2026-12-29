import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';

import { alCambiarLasCapasObligatorias, hayCapaObligatoriaAbierta } from '../../../navigation/capasObligatorias';
import { claveDelDia } from '../../fenix/utils/hitosDelFenix';
import { momentoDeLaUltimaRutaDeAviso } from '../../mentor/notificaciones/rutaDeAviso';
import { esUnaLlegadaPorEnlace, tocaLaBienvenida } from '../utils/bienvenida';

export const CLAVE_DE_LA_BIENVENIDA = 'hoy.bienvenida.';
/** Lo que se espera a que un aviso tocado llegue a anotarse antes de decidir. */
export const ESPERA_A_LOS_AVISOS_MS = 700;
/** Lo más que Hoy puede quedar sin dibujarse mientras se decide: si el teléfono tarda, se ve Hoy y no un hueco. */
export const TOPE_PARA_DECIDIR_MS = 1500;

/** Cuándo arrancó la app. Al abrirla, la espera cuenta desde acá y no desde que se dibuja Hoy: así Hoy no se ve un instante antes de la Bienvenida. */
const ARRANQUE = Date.now();

/** ¿La app se abrió por un aviso, una alarma, el widget o un enlace? `desde` = a partir de cuándo cuenta una ruta anotada. */
async function llegoPorOtroLado(desde: number): Promise<boolean> {
  const falta = desde > 0 ? ESPERA_A_LOS_AVISOS_MS : ESPERA_A_LOS_AVISOS_MS - (Date.now() - ARRANQUE);
  if (falta > 0) await new Promise(r => setTimeout(r, falta));
  const ruta = momentoDeLaUltimaRutaDeAviso();
  if (ruta !== null && ruta >= desde) return true;
  if (desde > 0) return false; // Al volver del fondo, la URL de arranque ya no dice nada.
  const url = await Linking.getInitialURL().catch(() => null);
  if (esUnaLlegadaPorEnlace(url)) return true;
  if (Platform.OS === 'web') return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const N = require('expo-notifications') as typeof import('expo-notifications');
    return Boolean(await N.getLastNotificationResponseAsync());
  } catch {
    return false;
  }
}

/**
 * La Bienvenida de Hoy. Se decide al montar Hoy y cuando la app vuelve a primer plano en otro día; se anota en el momento de mostrarla (si la
 * app se cierra a la mitad, no vuelve). Con una capa obligatoria encima (Código Renaser, arranque guiado, recorrido) no se dibuja, y si la
 * persona sale de Hoy se descarta. `decidiendo` es cierto solo al abrir la app, hasta saber si toca: Hoy espera sin dibujarse, para no
 * verse un instante antes de la Bienvenida (29/12). Sin almacenamiento no se muestra: es un extra, nunca algo que pueda trabar la app.
 */
export function useBienvenidaDelDia(usuarioId: string | null | undefined): { visible: boolean; decidiendo: boolean; abrir: () => void; cerrar: () => void } {
  const [pendiente, setPendiente] = useState(false);
  const [decidiendo, setDecidiendo] = useState(Boolean(usuarioId));
  const enfocada = useIsFocused();
  const enfocadaRef = useRef(enfocada);
  enfocadaRef.current = enfocada;
  const hayCapa = useSyncExternalStore(alCambiarLasCapasObligatorias, hayCapaObligatoriaAbierta, hayCapaObligatoriaAbierta);
  const turno = useRef(0);

  const revisar = useCallback(
    async (desde: number) => {
      if (!usuarioId) return;
      const mio = ++turno.current;
      try {
        const vistaEl = await AsyncStorage.getItem(CLAVE_DE_LA_BIENVENIDA + usuarioId);
        const hoy = claveDelDia(new Date());
        if (vistaEl === hoy) return;
        const otroLado = await llegoPorOtroLado(desde);
        if (mio !== turno.current || !enfocadaRef.current) return;
        if (!tocaLaBienvenida({ vistaEl, hoy, llegoPorOtroLado: otroLado }) || hayCapaObligatoriaAbierta()) return;
        await AsyncStorage.setItem(CLAVE_DE_LA_BIENVENIDA + usuarioId, hoy);
        setPendiente(true);
      } catch {
        // Sin almacenamiento no hay bienvenida.
      } finally {
        if (mio === turno.current) setDecidiendo(false);
      }
    },
    [usuarioId],
  );

  useEffect(() => {
    const tope = setTimeout(() => setDecidiendo(false), TOPE_PARA_DECIDIR_MS);
    return () => clearTimeout(tope);
  }, []);

  useEffect(() => {
    void revisar(0);
    const suscripcion = AppState.addEventListener('change', estado => {
      if (estado === 'active') void revisar(Date.now() - 1000);
    });
    return () => {
      turno.current += 1;
      suscripcion?.remove();
    };
  }, [revisar]);

  useEffect(() => {
    if (!enfocada) setPendiente(false);
  }, [enfocada]);

  const abrir = useCallback(() => setPendiente(true), []);
  const cerrar = useCallback(() => setPendiente(false), []);
  return { visible: pendiente && enfocada && !hayCapa, decidiendo: decidiendo && !hayCapa, abrir, cerrar };
}
