/**
 * «Compartir mi logro»: arma una imagen vertical (el último cuadro y los textos) fuera de pantalla y la entrega con el mismo camino que el
 * podio de Comunidad (`compartirImagenDelPodio`: hoja de compartir en el teléfono, archivo en la web).
 */
import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Alert } from '../../../../components/Alerta';
import { GoldButton } from '../../../../components/GoldButton';
import { fuentes } from '../../../../theme/fuentes';
import { useTheme } from '../../../../theme/ThemeContext';
import { compartirImagenDelPodio, entornoDeLaPlataforma } from '../../../ranking/utils/compartirImagenDelPodio';
import { letra } from '../../components/hojas/estiloDeHoja';
import type { Escena } from '../escenas';
import type { ContenidoDeCelebracion } from '../utils/reglas';

/** Si la imagen no avisa que cargó, se captura igual: es local. */
const ESPERA_DE_LA_IMAGEN_MS = 1500;

export function CompartirLogro({ contenido, escena }: { contenido: ContenidoDeCelebracion; escena: Escena }) {
  const { c } = useTheme();
  const [preparando, setPreparando] = useState(false);
  const [lista, setLista] = useState(false);
  const tarjeta = useRef<View>(null);

  useEffect(() => {
    if (!preparando) return undefined;
    const reloj = setTimeout(() => setLista(true), ESPERA_DE_LA_IMAGEN_MS);
    return () => clearTimeout(reloj);
  }, [preparando]);

  useEffect(() => {
    if (!preparando || !lista) return undefined;
    let vigente = true;
    const reloj = setTimeout(async () => {
      const base = entornoDeLaPlataforma();
      const resultado = await compartirImagenDelPodio(
        { vista: tarjeta.current, nombreDelArchivo: 'mi-logro-renaser.png' },
        { ...base, compartir: uri => base.compartir(uri, { titulo: 'Compartir mi logro' }) },
      );
      if (!vigente) return;
      setPreparando(false);
      setLista(false);
      if (!resultado.ok && resultado.motivo !== 'cancelado') Alert.alert('No pudimos preparar la imagen', 'Inténtalo de nuevo en un momento.');
    }, 100);
    return () => {
      vigente = false;
      clearTimeout(reloj);
    };
  }, [preparando, lista]);

  return (
    <>
      <GoldButton label="Compartir mi logro" onPress={() => setPreparando(true)} loading={preparando} textStyle={letra.boton} />
      {preparando ? (
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={estilos.fueraDePantalla}>
          <View ref={tarjeta} collapsable={false} style={[estilos.tarjeta, { backgroundColor: c.bg }]}>
            <Image source={escena.cuadro} style={estilos.cuadro} resizeMode="cover" onLoadEnd={() => setLista(true)} />
            <View style={estilos.textos}>
              <Text allowFontScaling={false} style={[estilos.ceja, { color: c.goldInk }]}>{contenido.ceja}</Text>
              <Text allowFontScaling={false} style={[estilos.titulo, { color: c.textStrong }]}>{contenido.titulo}</Text>
              {contenido.linea ? <Text allowFontScaling={false} style={[estilos.linea, { color: c.textSoft }]}>{contenido.linea}</Text> : null}
              <View style={estilos.cifras}>
                {contenido.cifras.map(cifra => (
                  <View key={cifra.rotulo} style={estilos.cifra}>
                    <Text allowFontScaling={false} style={[estilos.valor, { color: c.textStrong }]}>{cifra.valor}</Text>
                    <Text allowFontScaling={false} style={[estilos.rotulo, { color: c.textSoft }]}>{cifra.rotulo}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>
      ) : null}
    </>
  );
}

const estilos = StyleSheet.create({
  fueraDePantalla: { position: 'absolute', left: -10_000, top: 0 },
  /* 540 × 960, como la tarjeta del podio: sale a 1080 × 1920. */
  tarjeta: { width: 540, height: 960, overflow: 'hidden' },
  cuadro: { position: 'absolute', top: 0, left: 0, width: 540, height: 1168 },
  textos: { position: 'absolute', left: 36, right: 36, top: 640, alignItems: 'center', gap: 10 },
  ceja: { fontFamily: fuentes.redondaFuerte, fontSize: 20 },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 40, lineHeight: 46, letterSpacing: -1.2, textAlign: 'center' },
  linea: { fontFamily: fuentes.redonda, fontSize: 22, lineHeight: 30, textAlign: 'center' },
  cifras: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 16 },
  cifra: { flex: 1, alignItems: 'center' },
  valor: { fontFamily: fuentes.redondaFuerte, fontSize: 34 },
  rotulo: { fontFamily: fuentes.redonda, fontSize: 18 },
});
