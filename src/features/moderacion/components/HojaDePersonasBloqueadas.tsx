import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { BotonSecundario } from '../../../components/Legible';
import { AvatarPersona } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { ErrorDeCarga } from '../../sinRed/components/ErrorDeCarga';
import { usePersonasBloqueadas } from '../hooks/usePersonasBloqueadas';
import { BOTON_DESBLOQUEAR, SIN_BLOQUEADAS, detalleDeLaPersonaBloqueada } from '../utils/reglasDeBloqueo';

/**
 * «Personas bloqueadas» (spec 061, FR-023): quién bloqueaste o silenciaste y «Desbloquear». Vacío dice «No tienes personas
 * bloqueadas.»; sin señal, que se cargará sola al volver; una persona en pausa dice por qué. Desbloquear no avisa a nadie.
 * `alCambiar` avisa a la pantalla que debe releer el Muro cuando algo se deshizo.
 */
export function HojaDePersonasBloqueadas({ visible, alCerrar, alCambiar }: { visible: boolean; alCerrar: () => void; alCambiar: () => void }) {
  const { c, t } = useTheme();
  const estado = usePersonasBloqueadas(visible);
  const { filas, cargando, fallo, aviso, ocupadas } = estado;
  return (
    <HojaDesdeAbajo visible={visible} alCerrar={alCerrar} titulo="Personas bloqueadas" tamano="grande" etiquetaCerrar="Cerrar personas bloqueadas">
      <ScrollView contentContainerStyle={estilos.cuerpo}>
        {cargando && !filas ? <Text style={[t.body, { color: c.textSoft, fontSize: 16 }]}>Cargando…</Text> : null}
        {fallo && !filas ? (
          <View style={{ gap: 10 }}>
            <ErrorDeCarga mensaje={fallo} />
            <BotonSecundario etiqueta="Reintentar" onPress={() => void estado.recargar()} />
          </View>
        ) : null}
        {filas && filas.length === 0 ? <Text style={[t.body, { color: c.textSoft, fontSize: 16 }]}>{SIN_BLOQUEADAS}</Text> : null}
        {filas?.map(p => {
          const clave = `${p.usuarioId}:${p.tipo}`;
          return (
            <View key={clave} style={[estilos.fila, { borderColor: c.border, backgroundColor: c.cardBg }]}>
              <AvatarPersona nombre={p.nombre} avatarUrl={p.avatarUrl} size={40} />
              <View style={{ flex: 1, flexShrink: 1 }}>
                <Text numberOfLines={2} style={[t.body, { color: c.textStrong, fontSize: 16 }]}>
                  {p.nombre}
                </Text>
                <Text style={[t.body, { color: c.textSoft, fontSize: 14 }]}>{detalleDeLaPersonaBloqueada(p.estado)}</Text>
              </View>
              <BotonSecundario
                compacto
                etiqueta={BOTON_DESBLOQUEAR}
                accessibilityLabel={`Desbloquear a ${p.nombre}`}
                cargando={!!ocupadas[clave]}
                deshabilitado={!!ocupadas[clave]}
                onPress={() => void estado.desbloquear(p).then(alCambiar)}
              />
            </View>
          );
        })}
        {aviso ? (
          <Text accessibilityLiveRegion="polite" style={[t.body, { color: c.textSoft, fontSize: 15 }]}>
            {aviso}
          </Text>
        ) : null}
      </ScrollView>
    </HojaDesdeAbajo>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 12, flexWrap: 'wrap' },
});
