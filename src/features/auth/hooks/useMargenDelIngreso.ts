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

/** Alto de Áureo según el alto de la ventana, para que en un teléfono bajo el formulario siga entrando (mockup). */
export function tamanoDeAureo(gesto: 'saluda' | 'celebra', altoDeLaVentana: number): number {
  const [minimo, parte, maximo] = gesto === 'saluda' ? [96, 0.19, 176] : [150, 0.3, 260];
  return Math.round(Math.min(maximo, Math.max(minimo, altoDeLaVentana * parte)));
}
