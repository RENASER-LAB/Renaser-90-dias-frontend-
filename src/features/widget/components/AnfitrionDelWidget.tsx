import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';

import { useAuth } from '../../../context/AuthContext';
import { ApiError } from '../../../services/http/apiClient';
import { anotarRutaDeAviso } from '../../mentor/notificaciones/rutaDeAviso';
import { obtenerResumenHome } from '../../home/api/homeApi';
import * as objetivosApi from '../../objetivos/api/objetivosApi';
import { HAY_WIDGET, publicarEnElWidget } from '../almacen/copiaDelWidget';
import { crearAtendedorDeUrls } from '../utils/atendedorDeUrls';
import { queHacerConLaSesion } from '../utils/sesionDelWidget';
import { copiaParaElWidget, datosDelPrograma, copiaSinPrograma, copiaSinSesion } from '../utils/contenidoDelWidget';

const atendedor = crearAtendedorDeUrls(anotarRutaDeAviso);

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
  const { isAuthenticated, user, sesionCargando } = useAuth();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!HAY_WIDGET) return;
    // Spec 059 FR-017: mientras se rehidrata la sesión no se publica nada (ver `queHacerConLaSesion`).
    const que = queHacerConLaSesion({ sesionCargando, isAuthenticated, userId });
    if (que === 'esperar') return;
    if (que === 'sin-sesion') {
      void publicarEnElWidget(copiaSinSesion(new Date()));
      return;
    }
    let enCurso = false;
    const poner = async () => {
      if (enCurso) return;
      enCurso = true;
      try {
        // El resumen de Hoy (`GET /home`, el que ya lee la app) trae el día del programa, la racha y el semáforo; si falla, el widget sigue con sus acciones.
        const [rocas, resumen] = await Promise.all([objetivosApi.obtenerRocasDeHoy(), obtenerResumenHome().catch(() => null)]);
        await publicarEnElWidget(copiaParaElWidget(rocas, new Date(), datosDelPrograma(resumen)));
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
  }, [isAuthenticated, userId, sesionCargando]);

  useEffect(() => {
    if (!HAY_WIDGET) return;
    void Linking.getInitialURL().then(atendedor.inicial).catch(() => {});
    const suscripcion = Linking.addEventListener('url', ({ url }) => atendedor.evento(url));
    return () => suscripcion.remove();
  }, []);

  return null;
}
