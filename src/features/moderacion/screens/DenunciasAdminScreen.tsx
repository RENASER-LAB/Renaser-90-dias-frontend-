import { ScrollBajoLaBarra } from '../../../navigation/barraAlDesplazar/ScrollBajoLaBarra';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvisoDeAbajo } from '../../../components/AvisoDeAbajo';
import { ControlSegmentado } from '../../../components/ControlSegmentado';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { BotonPeligro, BotonPrincipal, BotonSecundario } from '../../../components/Legible';
import { Presionable } from '../../../components/Presionable';
import { useSystemBackHandler } from '../../../hooks/useSystemBackHandler';
import { useOcultarBarraAlDesplazar } from '../../../navigation/barraAlDesplazar/BarraInferior';
import { useResponsive } from '../../../theme/responsive';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { CabeceraAdmin } from '../../admin/components/CabeceraAdmin';
import { RotuloDeFormacion } from '../../formaciones/components/RotuloDeFormacion';
import { SelectorDeFormacionDeLaComunidad } from '../../formaciones/components/SelectorDeFormacionDeLaComunidad';
import { ESPACIO_PARA_LANZADOR } from '../../renasia/components/RenasiaLauncher';
import { ErrorDeCarga } from '../../sinRed/components/ErrorDeCarga';
import { useBandejaDeDenuncias, type FiltroDeLaBandeja } from '../hooks/useBandejaDeDenuncias';
import type { DenunciaDeLaBandeja } from '../types/moderacion.types';
import { etiquetaDelMotivo } from '../utils/motivosDeDenuncia';
import { ETIQUETA_DE_TIPO, plazoDeLaDenuncia, textoDePersonas } from '../utils/plazoDeDenuncia';

const FILTROS = [
  { valor: 'ABIERTA' as FiltroDeLaBandeja, etiqueta: 'Abiertas' },
  { valor: 'RESUELTA' as FiltroDeLaBandeja, etiqueta: 'Resueltas' },
];

/**
 * «Denuncias» (Administración → Más opciones; ADMIN y ALCHEMIST; spec 061): las abiertas por urgencia y plazo, o las resueltas,
 * con el selector de formación de siempre. Tocar una fila abre su detalle en una hoja: la copia del contenido, cuántas personas y
 * por qué, y las acciones («Ocultar», «Eliminar para siempre», «Suspender a la persona», «Desestimar»). **Nunca** quién denunció.
 */
export function DenunciasAdminScreen({ onVolver }: { onVolver: () => void }) {
  const barraAlDesplazar = useOcultarBarraAlDesplazar();
  const { c, t } = useTheme();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const e = useBandejaDeDenuncias();

  useSystemBackHandler(() => {
    onVolver();
    return true;
  });

  const cuerpo = [t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <CabeceraAdmin titulo="Denuncias" subtitulo="Lo que denunció la comunidad" onVolver={onVolver} />
      <View style={{ flex: 1 }}>
        <ScrollBajoLaBarra
          {...barraAlDesplazar}
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: horizontalPadding,
            paddingBottom: 36 + ESPACIO_PARA_LANZADOR,
            maxWidth: contentMaxWidth,
            width: '100%',
            alignSelf: 'center',
            gap: 12,
          }}
        >
          <SelectorDeFormacionDeLaComunidad />
          <ControlSegmentado opciones={FILTROS} valor={e.filtro} onCambiar={e.setFiltro} accessibilityLabel="Estado de las denuncias" />

          {e.cargando && !e.filas ? <Text style={cuerpo}>Cargando las denuncias…</Text> : null}
          {!e.cargando && e.fallo && !e.filas ? (
            <View style={{ gap: 10 }}>
              <ErrorDeCarga mensaje={e.fallo} />
              <BotonSecundario etiqueta="Reintentar" onPress={() => void e.recargar()} />
            </View>
          ) : null}
          {e.filas && e.filas.length === 0 ? (
            <Text style={cuerpo}>{e.filtro === 'ABIERTA' ? 'No hay denuncias abiertas.' : 'Todavía no hay denuncias resueltas.'}</Text>
          ) : null}

          {e.filas?.map(f => (
            <FilaDeDenuncia key={f.id} fila={f} alAbrir={() => void e.abrir(f.id)} />
          ))}

          {e.filas && e.hayMas ? (
            <View style={{ gap: 8 }}>
              {e.falloAlTraerMas ? (
                <Text accessibilityRole="alert" style={[t.body, { color: c.danger, fontSize: 16, lineHeight: 23 }]}>
                  No se pudieron traer más denuncias.
                </Text>
              ) : null}
              <BotonSecundario etiqueta={e.falloAlTraerMas ? 'Reintentar' : 'Ver más denuncias'} cargando={e.cargandoMas} onPress={() => void e.traerMas()} />
            </View>
          ) : null}
        </ScrollBajoLaBarra>
        <AvisoDeAbajo aviso={e.aviso} onTerminar={e.cerrarAviso} />
      </View>

      <HojaDesdeAbajo
        visible={e.abierta !== null}
        alCerrar={e.cerrar}
        titulo={e.detalle ? ETIQUETA_DE_TIPO[e.detalle.tipo] ?? 'Denuncia' : 'Denuncia'}
        subtitulo={e.detalle ? plazoDeLaDenuncia(e.detalle.venceEn, Date.now())?.texto : undefined}
        tamano="grande"
        etiquetaCerrar="Cerrar la denuncia"
      >
        <ScrollView contentContainerStyle={estilos.detalle}>
          {e.cargandoDetalle ? <Text style={cuerpo}>Cargando…</Text> : null}
          {e.falloDelDetalle ? <ErrorDeCarga mensaje={e.falloDelDetalle} /> : null}
          {e.detalle ? (
            <>
              <RotuloDeFormacion formation={e.detalle.formacion} />
              {e.detalle.autorNombre ? <Text style={[t.body, { color: c.textStrong, fontSize: 16, fontFamily: fuentes.media }]}>De {e.detalle.autorNombre}</Text> : null}
              <View style={[estilos.caja, { borderColor: c.border, backgroundColor: c.cardBg }]}>
                <Text style={[t.body, { color: e.detalle.copiaTexto ? c.text : c.textSoft, fontSize: 16, lineHeight: 23 }]}>
                  {e.detalle.copiaTexto || 'Sin texto'}
                </Text>
              </View>
              {e.detalle.contexto.length > 0 ? (
                <View style={{ gap: 6 }}>
                  <Text style={[t.body, { color: c.textSoft, fontSize: 15 }]}>Los mensajes de antes</Text>
                  {e.detalle.contexto.map((m, i) => (
                    <Text key={i} style={[t.body, { color: c.text, fontSize: 15, lineHeight: 21 }]}>
                      {m.autor}: {m.texto}
                    </Text>
                  ))}
                </View>
              ) : null}
              <View style={[estilos.caja, { borderColor: c.border, backgroundColor: c.cardBg }]}>
                <Text style={[t.body, { color: c.textStrong, fontSize: 16, fontFamily: fuentes.media }]}>
                  {e.detalle.personas === 1 ? '1 persona la denunció' : `${e.detalle.personas} personas la denunciaron`}
                </Text>
                {e.detalle.motivos.map(m => (
                  <Text key={m.motivo} style={[t.body, { color: c.textSoft, fontSize: 15 }]}>
                    {etiquetaDelMotivo(m.motivo)}: {m.cantidad}
                  </Text>
                ))}
              </View>
              {e.detalle.estado === 'ABIERTA' ? (
                <View style={{ gap: 10 }}>
                  <BotonPrincipal
                    etiqueta="Ocultar"
                    cargando={e.resolviendo === 'OCULTAR'}
                    deshabilitado={e.resolviendo !== null}
                    onPress={() => void e.resolver('OCULTAR')}
                  />
                  <BotonSecundario
                    etiqueta="Desestimar"
                    cargando={e.resolviendo === 'DESESTIMAR'}
                    deshabilitado={e.resolviendo !== null}
                    onPress={() => void e.resolver('DESESTIMAR')}
                  />
                  {e.detalle.tipo === 'PUBLICACION' ? (
                    <BotonPeligro
                      etiqueta="Eliminar para siempre"
                      cargando={e.resolviendo === 'ELIMINAR'}
                      deshabilitado={e.resolviendo !== null}
                      onPress={() => e.confirmarYResolver('ELIMINAR')}
                    />
                  ) : null}
                  <BotonPeligro
                    etiqueta="Suspender a la persona"
                    cargando={e.resolviendo === 'SUSPENDER'}
                    deshabilitado={e.resolviendo !== null}
                    onPress={() => e.confirmarYResolver('SUSPENDER')}
                  />
                </View>
              ) : (
                <Text style={cuerpo}>Ya está resuelta{e.detalle.accion ? `: ${e.detalle.accion.toLowerCase().replace(/_/g, ' ')}` : ''}.</Text>
              )}
            </>
          ) : null}
        </ScrollView>
      </HojaDesdeAbajo>
    </SafeAreaView>
  );
}

function FilaDeDenuncia({ fila, alAbrir }: { fila: DenunciaDeLaBandeja; alAbrir: () => void }) {
  const { c, t } = useTheme();
  const plazo = fila.estado === 'ABIERTA' ? plazoDeLaDenuncia(fila.venceEn, Date.now()) : null;
  return (
    <Presionable
      onPress={alAbrir}
      accessibilityRole="button"
      accessibilityLabel={`${ETIQUETA_DE_TIPO[fila.tipo] ?? 'Denuncia'}. ${etiquetaDelMotivo(fila.motivoPrincipal)}. ${textoDePersonas(fila.personas)}${plazo ? `. ${plazo.texto}` : ''}`}
      style={[estilos.fila, { backgroundColor: c.cardBg, borderColor: fila.prioridadAlta ? c.danger : c.border }]}
    >
      <RotuloDeFormacion formation={fila.formacion} />
      <View style={estilos.cabecera}>
        <Text style={[t.body, { color: c.textStrong, fontSize: 16, fontFamily: fuentes.negrita, flexShrink: 1 }]}>{ETIQUETA_DE_TIPO[fila.tipo] ?? 'Denuncia'}</Text>
        {plazo ? (
          <Text style={[t.body, { fontSize: 14, fontFamily: fuentes.seminegrita, color: plazo.vencida ? c.danger : c.goldInk }]}>{plazo.texto}</Text>
        ) : null}
      </View>
      <Text style={[t.body, { color: c.text, fontSize: 16 }]}>{etiquetaDelMotivo(fila.motivoPrincipal)}</Text>
      <Text style={[t.body, { color: c.textSoft, fontSize: 14 }]}>
        {textoDePersonas(fila.personas)}
      </Text>
      {fila.ocultadaSola ? <Text style={[t.body, { color: c.danger, fontSize: 14, fontFamily: fuentes.seminegrita }]}>Oculta por denuncias</Text> : null}
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  fila: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 6, minHeight: 48 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  detalle: { paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  caja: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 4 },
});
