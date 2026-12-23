import { StyleSheet } from 'react-native';

import { fuentes } from '../../../theme/fuentes';

/** La letra redonda de Hoy, medida del mockup (spec 063). Los pesos 850–900 del HTML son Nunito 800, el más grueso que trae la app. */
export const letraDeHoy = StyleSheet.create({
  seccion: { fontFamily: fuentes.redondaFuerte, fontSize: 20, lineHeight: 26, letterSpacing: -0.6 },
  enlace: { fontFamily: fuentes.redondaFuerte, fontSize: 13.5, lineHeight: 18, letterSpacing: -0.2 },
  boton: { fontFamily: fuentes.redondaFuerte, fontSize: 15.5, lineHeight: 19, letterSpacing: -0.4 },
  nota: { fontFamily: fuentes.redonda, fontSize: 13, lineHeight: 19, letterSpacing: -0.2 },
  cifras: { fontVariant: ['tabular-nums'] },
});
