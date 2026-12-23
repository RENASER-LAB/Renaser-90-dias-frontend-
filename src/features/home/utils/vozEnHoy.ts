/** Cómo se ve cada fase de la voz de SER en Hoy y en la Bienvenida (spec 063 FR-009): el gesto de Áureo y el nombre del botón. */
import type { GestoDeAureo } from '../../fenix/components/Aureo';
import type { FaseDeVoz } from '../../renasia/hooks/useConversacionPorVoz';

export function gestoDeLaVoz(fase: FaseDeVoz): GestoDeAureo {
  switch (fase) {
    case 'escuchando':
      return 'escucha';
    case 'pensando':
      return 'piensa';
    case 'hablando':
      return 'habla';
    default:
      return 'reposo';
  }
}

export const ETIQUETA_DE_LA_FASE: Record<FaseDeVoz, string> = {
  reposo: 'Hablarle a tu acompañante',
  escuchando: 'Terminé de hablar',
  pensando: 'Tu acompañante está pensando',
  hablando: 'Callar a tu acompañante',
};
