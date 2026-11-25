import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';

import { useAuth } from '../../../context/AuthContext';
import { ApiError } from '../../../services/http/apiClient';
import { anotarRutaDeAviso } from '../../mentor/notificaciones/rutaDeAviso';
import * as objetivosApi from '../../objetivos/api/objetivosApi';
import { HAY_WIDGET, publicarEnElWidget } from '../almacen/copiaDelWidget';
import { copiaParaElWidget, copiaSinPrograma, copiaSinSesion, rutaDelEnlaceDelWidget } from '../utils/contenidoDelWidget';

/** Un toque se atiende una sola vez: `getInitialURL` devuelve la misma URL de arranque mientras viva el proceso. */
let ultimaUrlAtendida: string | null = null;

function atenderUrl(url: string | null): void {
  if (!url || url === ultimaUrlAtendida) return;
  const ruta = rutaDelEnlaceDelWidget(url);
  if (!ruta) return;
  ultimaUrlAtendida = url;
  anotarRutaDeAviso(ruta);
}

/**
 * Spec 059: pone al día el widget de acciones de hoy y atiende sus toques. Vive en `App.tsx` junto a `SincronizadorDeAcciones`;
 * ninguna pestaña cambia. No pinta nada.
 *
 * - Con sesión: al abrir la app, al volver a primer plano y al irse a segundo plano (así lo que se completó dentro de la app ya está en
 *   el widget cuando la persona vuelve a la pantalla de inicio) lee `GET /rocks/today` y deja la copia mínima.
 * - Sin sesión: deja «Entra a NaSer…», para que otra cuenta del mismo teléfono nunca vea las acciones de la anterior.
 * - Un toque en el widget abre la app con `renaser://objetivos/{fecha}[?eje=]`, que se convierte en la ruta del aviso de una acción
 *   (la misma que ya abre `AbridorDeAvisos`, D-218). Se atiende con la app cerrada (`getInitialURL`) y abierta (`url`).
 */
export function AnfitrionDelWidget(): null {
  const { isAuthenticated, user } = useAuth();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!HAY_WIDGET) return;
    if (!isAuthenticated || !userId) {
      void publicarEnElWidget(copiaSinSesion(new Date()));
      return;
    }
    let enCurso = false;
    const poner = async () => {
      if (enCurso) return;
      enCurso = true;
      try {
        const rocas = await objetivosApi.obtenerRocasDeHoy();
        await publicarEnElWidget(copiaParaElWidget(rocas, new Date()));
      } catch (e) {
        // Sin programa (el servidor niega las acciones): el widget lo dice. Sin red u otro fallo: se deja la última copia.
        if (e instanceof ApiError && e.esProhibido) await publicarEnElWidget(copiaSinPrograma(new Date()));
      } finally {
        enCurso = false;
      }
    };
    void poner();
    const suscripcion = AppState.addEventListener('change', estado => {
      if (estado === 'active' || estado === 'background') void poner();
    });
    return () => suscripcion.remove();
  }, [isAuthenticated, userId]);

  useEffect(() => {
    if (!HAY_WIDGET) return;
    void Linking.getInitialURL().then(atenderUrl).catch(() => {});
    const suscripcion = Linking.addEventListener('url', ({ url }) => atenderUrl(url));
    return () => suscripcion.remove();
  }, []);

  return null;
}
