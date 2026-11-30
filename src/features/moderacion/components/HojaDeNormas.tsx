import React, { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { BotonPrincipal, BotonSecundario } from '../../../components/Legible';
import { mensajeDeError } from '../../../services/http/apiClient';
import { tacto } from '../../../utils/tacto';
import { useTheme } from '../../../theme/ThemeContext';
import { aceptarReglas } from '../api/moderacionApi';
import { leerEstadoDeModeracion, marcarNormasAceptadas, terminarNormas } from '../estado/moderacionUi';
import { TEXTOS_DE_NORMAS, VERSION_DE_NORMAS_POR_OMISION } from '../utils/normasAceptadas';
import { clasificarFalloDeModeracion } from '../utils/reglasDeBloqueo';
import { TextoDeLasNormas } from './TextoDeLasNormas';

/**
 * «Normas de la comunidad» antes de la primera publicación, comentario o mensaje (spec 061, FR-030). «Acepto las normas» guarda
 * en el servidor y recién entonces deja seguir (un toque, un pedido); «Ahora no» y el gesto de volver cierran sin aceptar.
 * Quien la abrió espera la respuesta (`pedirNormas`): al aceptar, su acción sigue sola con lo que escribió.
 */
export function HojaDeNormas({ visible, usuarioId, alCerrar }: { visible: boolean; usuarioId: string | null; alCerrar: () => void }) {
  const { c, t } = useTheme();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enCurso = useRef(false);

  const cerrarSinAceptar = useCallback(() => {
    if (enCurso.current) return;
    setError(null);
    terminarNormas(false);
    alCerrar();
  }, [alCerrar]);

  const aceptar = useCallback(async () => {
    if (enCurso.current) return;
    enCurso.current = true;
    setGuardando(true);
    setError(null);
    try {
      await aceptarReglas(leerEstadoDeModeracion().reglas?.version ?? VERSION_DE_NORMAS_POR_OMISION);
      if (usuarioId) marcarNormasAceptadas(usuarioId);
      tacto.logro();
      terminarNormas(true);
      alCerrar();
    } catch (e) {
      tacto.error();
      setError(clasificarFalloDeModeracion(e) === 'sin_red' ? TEXTOS_DE_NORMAS.sinConexion : mensajeDeError(e, TEXTOS_DE_NORMAS.noSePudo));
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  }, [usuarioId, alCerrar]);

  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={cerrarSinAceptar}
      titulo={TEXTOS_DE_NORMAS.titulo}
      tamano="grande"
      etiquetaCerrar="Cerrar las normas sin aceptarlas"
      pie={
        <View style={estilos.pie}>
          {error ? (
            <Text accessibilityRole="alert" style={[t.body, { color: c.danger, fontSize: 15, lineHeight: 21 }]}>
              {error}
            </Text>
          ) : null}
          <BotonPrincipal
            etiqueta={guardando ? TEXTOS_DE_NORMAS.aceptando : TEXTOS_DE_NORMAS.aceptar}
            onPress={() => void aceptar()}
            cargando={guardando}
            deshabilitado={guardando}
          />
          <BotonSecundario etiqueta={TEXTOS_DE_NORMAS.ahoraNo} onPress={cerrarSinAceptar} deshabilitado={guardando} />
        </View>
      }
    >
      <ScrollView contentContainerStyle={estilos.cuerpo} keyboardShouldPersistTaps="handled">
        <TextoDeLasNormas />
      </ScrollView>
    </HojaDesdeAbajo>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { paddingHorizontal: 20, paddingBottom: 16 },
  pie: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 10 },
});
