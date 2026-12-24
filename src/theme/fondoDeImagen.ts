/**
 * Para el `imageStyle` de todo `ImageBackground`. En la web la imagen conserva el alto de su archivo si no se le dice otro, y el dibujo de la fase tapaba lo
 * de abajo (visto el 2026-12-24 en Plan y en Yo). En el teléfono no cambia nada: ahí ya llenaba su caja.
 */
export const LLENAR_EL_FONDO = { width: '100%', height: '100%' } as const;
