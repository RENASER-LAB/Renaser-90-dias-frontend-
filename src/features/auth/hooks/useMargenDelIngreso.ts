import { useResponsive } from '../../../theme/responsive';

/**
 * El margen lateral del ingreso, con las medidas del mockup aprobado el 2026-12-24 (`docs/mockups/ingreso-nuevo.html`): 16 en teléfonos
 * angostos (< 360), 24 en el resto y 32 en tableta. Solo para login, «Solicitar acceso» y la recuperación; el resto de la app sigue la regla §2.
 */
export function useMargenDelIngreso(): { horizontalPadding: number; angosto: boolean } {
  const { isSmall, isTablet } = useResponsive();
  return { horizontalPadding: isSmall ? 16 : isTablet ? 32 : 24, angosto: isSmall };
}

/** El ancho máximo de la columna del ingreso en tableta (mockup). */
export const ANCHO_DEL_INGRESO = 460;

/** Un teléfono bajo (iPhone SE, 320 × 568): ahí el login se aprieta para que la contraseña y su enlace se vean sin deslizar. */
export const ES_VENTANA_BAJA = 600;

/** Alto de Áureo según el alto de la ventana, para que en un teléfono bajo el formulario siga entrando (mockup). */
export function tamanoDeAureo(gesto: 'saluda' | 'celebra', altoDeLaVentana: number): number {
  if (gesto === 'saluda' && altoDeLaVentana < ES_VENTANA_BAJA) return 52;
  const [minimo, parte, maximo] = gesto === 'saluda' ? [96, 0.19, 176] : [150, 0.3, 260];
  return Math.round(Math.min(maximo, Math.max(minimo, altoDeLaVentana * parte)));
}
