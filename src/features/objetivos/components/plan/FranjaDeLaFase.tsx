import React, { useState } from 'react';
import { ImageBackground, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../../components/Icon';
import { Presionable } from '../../../../components/Presionable';
import { LLENAR_EL_FONDO } from '../../../../theme/fondoDeImagen';
import { fuentes } from '../../../../theme/fuentes';
import { useTheme } from '../../../../theme/ThemeContext';
import type { FaseConDibujo } from '../../arte/dibujosDePlan';
import { esNavidadEnPlan } from '../../arte/paletaDePlan';
import { TINTAS_DE_FASE } from '../../arte/tintasDeFase';
import { useAnimalDeLaFase } from '../../hooks/useAnimalDeLaFase';
import { AnimalDeAdministracion } from './AnimalDeAdministracion';

/**
 * La franja de la fase (2026-12-22): el animal, «Fase N · Día X de <su plazo>» y el nombre; al tocarla abre «Mi recorrido». La fase, el
 * nombre, el día y el plazo los trae quien la usa (lo mismo que lee Yo): aquí no se escribe ninguno.
 */
export function FranjaDeLaFase({
  numero,
  nombre,
  dia,
  duracionDias,
  alTocar,
}: {
  numero: FaseConDibujo;
  nombre: string;
  dia: number;
  duracionDias: number;
  alTocar: () => void;
}) {
  const { mode } = useTheme();
  const oscuro = mode === 'dark';
  const tinta = TINTAS_DE_FASE[numero][oscuro ? 'noche' : 'dia'];
  const [ancho, setAncho] = useState(0);
  const animal = useAnimalDeLaFase('franja-fase', numero, { navidad: esNavidadEnPlan(), oscuro });
  const linea = `Fase ${numero} · Día ${dia} de ${duracionDias}`;
  return (
    <Presionable onPress={alTocar} accessibilityRole="button" accessibilityLabel={`${linea}, ${nombre}. Abre tu recorrido`}>
      <ImageBackground
        source={animal.dibujo}
        onLayout={(e: LayoutChangeEvent) => setAncho(e.nativeEvent.layout.width)}
        style={estilos.franja}
        imageStyle={[LLENAR_EL_FONDO, { borderRadius: Math.max(16, Math.round(ancho * 0.047)) }]}
        resizeMode="cover"
      >
        {animal.configurado ? <AnimalDeAdministracion imagen={animal.configurado} alFallar={animal.alFallar} lugar={LUGAR_DEL_ANIMAL} /> : null}
        {/* El animal ocupa el primer cuarto del dibujo: el texto empieza después, sea cual sea el ancho. */}
        <View style={[estilos.textos, { marginLeft: Math.round(ancho * 0.235) }]}>
          <Text style={[estilos.linea, { color: tinta.rotulo }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {linea}
          </Text>
          <Text style={[estilos.nombre, nombre.length > 20 && estilos.nombreLargo, { color: tinta.titulo }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
            {nombre}
          </Text>
        </View>
        <View style={estilos.flecha}>
          <Icon name="chevron" size={TAMANO_ICONO.normal} color="#143348" />
        </View>
      </ImageBackground>
    </Presionable>
  );
}

/** Donde va el animal dentro de la franja (medido en el mockup). */
const LUGAR_DEL_ANIMAL = { left: '2%', top: '9.6%', width: '19.2%', height: '90.4%' } as const;

/** El mismo lugar, mientras `/home` no contesta: así la franja no empuja lo de abajo al llegar. */
export function HuecoDeLaFranja() {
  const { c } = useTheme();
  return <View style={[estilos.franja, { backgroundColor: c.border, borderRadius: 16, opacity: 0.6 }]} accessible={false} />;
}

const estilos = StyleSheet.create({
  franja: { width: '100%', aspectRatio: 969 / 198, flexDirection: 'row', alignItems: 'center', gap: 8 },
  textos: { flex: 1, minWidth: 0 },
  linea: { fontFamily: fuentes.redondaFuerte, fontSize: 13, lineHeight: 18 },
  nombre: { fontFamily: fuentes.redondaFuerte, fontSize: 18.5, lineHeight: 22, letterSpacing: -0.5 },
  /* Dos renglones («Sistema de Alto Rendimiento») sin que la primera línea suba hasta las luces. */
  nombreLargo: { fontSize: 16, lineHeight: 18 },
  /* El margen va en la flecha: con `paddingRight` en el contenedor, la imagen de fondo se encogía y no llegaba al borde. */
  flecha: { marginRight: 12, width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
