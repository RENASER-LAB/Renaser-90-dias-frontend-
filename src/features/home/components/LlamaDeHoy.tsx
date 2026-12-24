import React from 'react';
import Svg, { Path } from 'react-native-svg';

/** Los dos tonos de la llama, los dorados de Áureo: es un dibujo, se ve igual en claro y en oscuro. */
const TONOS = { afuera: '#F07D12', adentro: '#FFC04A' } as const;

/** La llama pintada que marca hoy en la tira de la semana (mockup `hoy-fenix.html`). Adorno: el día lo dice la etiqueta. */
export function LlamaDeHoy({ alto = 44 }: { alto?: number }) {
  return (
    <Svg testID="llama-de-hoy" width={(alto * 49) / 65} height={alto} viewBox="0 0 49 65">
      <Path fill={TONOS.afuera} d="M23 2C27 15 5 19 8 40C1 36 3 25 6 22C-7 42 6 62 24 62C45 62 55 41 40 20C41 24 40 28 38 30C38 18 33 9 23 2Z" />
      <Path fill={TONOS.adentro} d="M22 22C23 32 10 34 10 46C10 64 39 65 39 46Q39 38 33 34Q32 40 30 41Q31 30 22 22" />
    </Svg>
  );
}
