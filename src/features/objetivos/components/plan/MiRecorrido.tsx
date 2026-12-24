import React, { useState } from 'react';
import { Image, ImageBackground, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../../components/Icon';
import { Presionable } from '../../../../components/Presionable';
import { LLENAR_EL_FONDO } from '../../../../theme/fondoDeImagen';
import { fuentes } from '../../../../theme/fuentes';
import { useResponsive } from '../../../../theme/responsive';
import { useTheme } from '../../../../theme/ThemeContext';
import { fasesEnOrden } from '../../../home/utils/faseEnCurso';
import { ESPACIO_PARA_LANZADOR } from '../../../renasia/components/RenasiaLauncher';
import { estadoDeLasFases } from '../../../yo/utils/estadoDeLasFases';
import { PIEZAS_DE_NAVIDAD, type FaseConDibujo } from '../../arte/dibujosDePlan';
import { coloresPropiosDePlan, esNavidadEnPlan } from '../../arte/paletaDePlan';
import { TINTAS_DE_FASE } from '../../arte/tintasDeFase';
import { useAnimalDeLaFase } from '../../hooks/useAnimalDeLaFase';
import { medidasDeLaTarjetaDeRecorrido } from '../../utils/medidasDeLaTarjetaDeRecorrido';
import { AnimalDeAdministracion } from './AnimalDeAdministracion';

/**
 * «Mi recorrido» (2026-12-22): el avance por fases y las cuatro tarjetas. Se abre desde la franja de Plan. Cuál es la fase lo dice el
 * servidor (`estadoDeLasFases`, lo mismo que Yo) y los rangos salen del plazo de la persona (`fasesEnOrden`). Las tarjetas no abren
 * nada: en el mockup abren un detalle de la fase que la app no tiene.
 */
export function MiRecorrido({
  fase,
  dia,
  duracionDias,
  numeroSemana,
  alVolver,
  alVerCelebracion,
}: {
  fase: string | null | undefined;
  dia: number;
  duracionDias: number;
  numeroSemana: number;
  alVolver: () => void;
  /** Solo con el programa terminado (spec 058 FR-028). */
  alVerCelebracion?: () => void;
}) {
  const { c, mode } = useTheme();
  const { horizontalPadding, contentMaxWidth, isTablet } = useResponsive();
  const navidad = esNavidadEnPlan();
  const oscuro = mode === 'dark';
  const propios = coloresPropiosDePlan(mode, navidad);
  const rangos = fasesEnOrden(duracionDias);
  const fases = estadoDeLasFases(fase).map((f, i) => ({ ...f, primerDia: rangos[i].primerDia, ultimoDia: rangos[i].ultimoDia }));

  return (
    <View style={estilos.pantalla}>
      <View style={[estilos.cabecera, { paddingHorizontal: horizontalPadding }]}>
        <Presionable onPress={alVolver} accessibilityRole="button" accessibilityLabel="Volver a Plan" style={estilos.volver}>
          <Icon name="arrowLeft" size={TAMANO_ICONO.grande} color={c.textStrong} />
        </Presionable>
        <Text style={[estilos.titulo, { color: c.textStrong }]} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">
          Mi recorrido
        </Text>
        {navidad ? <Image source={PIEZAS_DE_NAVIDAD.acebo} style={estilos.acebo} resizeMode="contain" accessible={false} /> : null}
      </View>
      <ScrollView
        contentContainerStyle={[
          estilos.contenido,
          { paddingHorizontal: horizontalPadding, maxWidth: contentMaxWidth, width: isTablet ? '100%' : undefined, alignSelf: isTablet ? 'center' : 'stretch' },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={estilos.encabezado}>
          <Text style={[estilos.dia, { color: c.textStrong }]}>
            Día {dia} <Text style={[estilos.de, { color: c.textSoft }]}>de {duracionDias}</Text>
          </Text>
          <Presionable
            onPress={alVolver}
            accessibilityRole="button"
            accessibilityLabel={`Semana ${numeroSemana}. Volver a Plan`}
            hitSlop={5}
            style={[estilos.pastilla, { backgroundColor: propios.botonFondo }]}
          >
            <Text style={[estilos.textoDePastilla, { color: propios.botonTinta }]}>Semana {numeroSemana}</Text>
            <Icon name="arrow" size={TAMANO_ICONO.chico} color={propios.botonTinta} />
          </Presionable>
        </View>
        <View style={estilos.barras} accessible accessibilityRole="progressbar" accessibilityLabel={`Día ${dia} de ${duracionDias}`}>
          {fases.map(f => {
            const largo = f.ultimoDia - f.primerDia + 1;
            const lleno = Math.max(0, Math.min(1, (dia - f.primerDia + 1) / largo));
            return (
              <View key={f.clave} style={[estilos.riel, { flex: largo, backgroundColor: c.divider }]}>
                <View style={{ width: `${lleno * 100}%`, height: '100%', borderRadius: 5, backgroundColor: c.gold }} />
              </View>
            );
          })}
        </View>
        {fases.map(f => (
          <TarjetaDelRecorrido
            key={f.clave}
            numero={f.numero as FaseConDibujo}
            nombre={f.nombre}
            estado={f.estado}
            primerDia={f.primerDia}
            ultimoDia={f.ultimoDia}
            navidad={navidad}
            oscuro={oscuro}
          />
        ))}
        {alVerCelebracion ? (
          <Presionable onPress={alVerCelebracion} accessibilityRole="button" accessibilityLabel="Ver mi celebración" style={[estilos.filaDeCelebracion, { borderColor: c.divider }]}>
            <Icon name="award" size={TAMANO_ICONO.grande} color={c.goldInk} />
            <Text style={[estilos.textoDeCelebracion, { color: c.textStrong }]}>Ver mi celebración</Text>
            <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.textSoft} />
          </Presionable>
        ) : null}
      </ScrollView>
    </View>
  );
}

/** Donde va el animal dentro de la tarjeta (medido en el mockup). */
const LUGAR_DEL_ANIMAL = { right: '1%', top: '8.3%', width: '34%', height: '91.7%' } as const;

function TarjetaDelRecorrido({
  numero,
  nombre,
  estado,
  primerDia,
  ultimoDia,
  navidad,
  oscuro,
}: {
  numero: FaseConDibujo;
  nombre: string;
  estado: 'lograda' | 'actual' | 'futura';
  primerDia: number;
  ultimoDia: number;
  navidad: boolean;
  oscuro: boolean;
}) {
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const ventana = useWindowDimensions();
  /* Hasta el primer `onLayout` se estima con la ventana; después manda el ancho real. */
  const [anchoMedido, setAnchoMedido] = useState<number | null>(null);
  const ancho = anchoMedido ?? Math.min(ventana.width, contentMaxWidth ?? ventana.width) - horizontalPadding * 2;
  const medidas = medidasDeLaTarjetaDeRecorrido(ancho, ventana.fontScale, nombre);
  const animal = useAnimalDeLaFase('recorrido', numero, { navidad, oscuro });
  const tinta = TINTAS_DE_FASE[numero][oscuro ? 'noche' : 'dia'];
  const rotulo = `Fase 0${numero} · Días ${primerDia}–${ultimoDia}`;
  const dicho = estado === 'actual' ? 'Estás aquí' : estado === 'lograda' ? 'Completada' : `Desde el día ${primerDia}`;
  return (
    <View accessible accessibilityLabel={`${rotulo}, ${nombre}, ${dicho}`} onLayout={(e: LayoutChangeEvent) => setAnchoMedido(e.nativeEvent.layout.width)}>
      <ImageBackground
        source={animal.dibujo}
        style={[estilos.tarjeta, estado === 'actual' && { borderColor: oscuro ? '#87C6EC' : '#2B7FAE' }]}
        imageStyle={[LLENAR_EL_FONDO, { borderRadius: Math.max(20, Math.round(ancho * 0.06)) }]}
        resizeMode="cover"
      >
        {animal.configurado ? <AnimalDeAdministracion imagen={animal.configurado} alFallar={animal.alFallar} lugar={LUGAR_DEL_ANIMAL} /> : null}
        <View style={[estilos.textosDeTarjeta, { width: medidas.anchoDelTexto }]}>
          <Text style={[estilos.rotuloDeTarjeta, { color: tinta.rotulo }]} numberOfLines={1} adjustsFontSizeToFit>
            {rotulo}
          </Text>
          <Text
            style={[estilos.nombreDeTarjeta, { color: tinta.titulo, fontSize: medidas.tamanoDelNombre, lineHeight: medidas.interlinea }]}
            numberOfLines={medidas.lineas}
            adjustsFontSizeToFit
          >
            {nombre}
          </Text>
          {estado === 'actual' ? (
            <View style={estilos.aqui}>
              <Text style={estilos.textoAqui}>{dicho}</Text>
              <Icon name="arrow" size={TAMANO_ICONO.chico} color="#FFFFFF" />
            </View>
          ) : (
            <View style={estilos.estado}>
              <Icon name={estado === 'lograda' ? 'checkCircle' : 'lock'} size={TAMANO_ICONO.chico} color={tinta.titulo} />
              <Text style={[estilos.textoDeEstado, { color: tinta.titulo }]}>{dicho}</Text>
            </View>
          )}
        </View>
      </ImageBackground>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 12, paddingBottom: 6 },
  volver: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: -12 },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 30, lineHeight: 36, letterSpacing: -1, flexShrink: 1 },
  acebo: { width: 28, height: 28 },
  contenido: { flexGrow: 1, gap: 11, paddingTop: 8, paddingBottom: ESPACIO_PARA_LANZADOR },
  encabezado: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  dia: { fontFamily: fuentes.redondaFuerte, fontSize: 24, lineHeight: 30, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  de: { fontFamily: fuentes.redonda, fontSize: 16, letterSpacing: -0.4 },
  pastilla: { minHeight: 40, borderRadius: 100, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16 },
  textoDePastilla: { fontFamily: fuentes.redondaFuerte, fontSize: 15 },
  barras: { flexDirection: 'row', gap: 4, marginBottom: 6 },
  riel: { height: 7, borderRadius: 5, overflow: 'hidden' },
  tarjeta: { width: '100%', aspectRatio: 975 / 357, justifyContent: 'center', borderRadius: 20, borderWidth: 2, borderColor: 'transparent' },
  textosDeTarjeta: { marginLeft: 14, gap: 4 },
  rotuloDeTarjeta: { fontFamily: fuentes.redondaFuerte, fontSize: 11.5, lineHeight: 15 },
  nombreDeTarjeta: { fontFamily: fuentes.redondaFuerte, letterSpacing: -0.5 },
  estado: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 22 },
  textoDeEstado: { fontFamily: fuentes.redondaFuerte, fontSize: 13, lineHeight: 16 },
  aqui: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: '#154A67', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 3 },
  filaDeCelebracion: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderBottomWidth: 1, paddingHorizontal: 4 },
  textoDeCelebracion: { flex: 1, fontFamily: fuentes.redondaFuerte, fontSize: 16 },
  textoAqui: { fontFamily: fuentes.redondaFuerte, fontSize: 13, lineHeight: 16, color: '#FFFFFF' },
});
