import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { BotonPrincipal, BotonSecundario } from '../../../components/Legible';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import type { PasoDeLaDenuncia } from '../hooks/useDenunciar';
import type { DestinoDeModeracion } from '../types/moderacion.types';
import {
  DETALLE_MAXIMO,
  LINEA_DE_SEGURIDAD,
  MOTIVOS_DE_DENUNCIA,
  TEXTOS_DE_DENUNCIA,
  etiquetaDelMotivo,
} from '../utils/motivosDeDenuncia';
import { FilaDeOpcion } from './FilaDeOpcion';

/**
 * La hoja de denuncia (spec 061, textos del dueño del 30/11): 1) «¿Por qué quieres denunciar esto?» con los ocho motivos,
 * 2) «Cuéntanos más (opcional)» con contador de 500 y «Enviar denuncia», 3) «Gracias por avisarnos». En un mensaje, la línea de
 * que viajan ese mensaje y los 5 anteriores. El paso 2 lleva una ‹ que vuelve al 1 (`alVolver`), y el gesto de volver también.
 */
export function HojaDeDenuncia({
  destino,
  paso,
  motivo,
  detalle,
  enviando,
  error,
  yaDenunciada,
  motivoEnviado,
  alCambiarDetalle,
  alElegirMotivo,
  alVolver,
  alEnviar,
  alCerrar,
  alBloquear,
  puedeBloquear,
}: {
  destino: DestinoDeModeracion | null;
  paso: PasoDeLaDenuncia;
  motivo: string | null;
  detalle: string;
  enviando: boolean;
  error: string | null;
  yaDenunciada: boolean;
  /** El motivo de la denuncia que se acaba de enviar (el paso final puede sumar la línea de seguridad). */
  motivoEnviado: string | null;
  alCambiarDetalle: (texto: string) => void;
  alElegirMotivo: (codigo: string) => void;
  alVolver: () => void;
  alEnviar: () => void;
  alCerrar: () => void;
  alBloquear: () => void;
  /** Mostrar «Bloquear a …» en el último paso (hay a quién y el servidor lo ofrece). */
  puedeBloquear: boolean;
}) {
  const { c, t } = useTheme();
  const nombre = destino?.autorNombre ?? '';
  return (
    <HojaDesdeAbajo
      visible={destino !== null}
      alCerrar={alCerrar}
      titulo={paso === 'listo' ? TEXTOS_DE_DENUNCIA.gracias : paso === 'detalle' ? TEXTOS_DE_DENUNCIA.tituloDetalle : TEXTOS_DE_DENUNCIA.titulo}
      subtitulo={paso === 'detalle' && motivo ? etiquetaDelMotivo(motivo) : undefined}
      alVolver={paso === 'detalle' ? alVolver : undefined}
      etiquetaVolver="Volver a los motivos"
      etiquetaCerrar="Cerrar la denuncia"
    >
      {paso === 'motivo' ? (
        <View style={estilos.lista}>
          {destino?.tipo === 'MENSAJE' ? (
            <Text style={[t.body, estilos.nota, { color: c.textSoft }]}>{TEXTOS_DE_DENUNCIA.avisoDelMensaje}</Text>
          ) : null}
          {MOTIVOS_DE_DENUNCIA.map(m => (
            <FilaDeOpcion key={m.codigo} etiqueta={m.etiqueta} alTocar={() => alElegirMotivo(m.codigo)} />
          ))}
        </View>
      ) : null}

      {paso === 'detalle' ? (
        <View style={estilos.cuerpo}>
          <TextInput
            value={detalle}
            onChangeText={alCambiarDetalle}
            editable={!enviando}
            multiline
            maxLength={DETALLE_MAXIMO}
            placeholder={`${TEXTOS_DE_DENUNCIA.marcaDelDetalle}…`}
            placeholderTextColor={c.textSoft}
            accessibilityLabel={TEXTOS_DE_DENUNCIA.tituloDetalle}
            style={[estilos.campo, { color: c.textStrong, borderColor: c.border, backgroundColor: c.cardBg, fontFamily: fuentes.regular }]}
          />
          <Text style={[t.small, estilos.contador, { color: c.textSoft }]} accessibilityLabel={`${detalle.length} de ${DETALLE_MAXIMO} caracteres`}>
            {detalle.length} de {DETALLE_MAXIMO}
          </Text>
          {error ? (
            <Text accessibilityRole="alert" style={[t.body, estilos.error, { color: c.danger }]}>
              {error}
            </Text>
          ) : null}
          <BotonPrincipal
            etiqueta={enviando ? TEXTOS_DE_DENUNCIA.enviando : TEXTOS_DE_DENUNCIA.enviar}
            onPress={alEnviar}
            cargando={enviando}
            deshabilitado={enviando}
          />
          <BotonSecundario etiqueta={TEXTOS_DE_DENUNCIA.volver} onPress={alVolver} deshabilitado={enviando} />
        </View>
      ) : null}

      {paso === 'listo' ? (
        <View style={estilos.cuerpo}>
          <Text style={[t.body, estilos.parrafo, { color: c.text }]}>
            {yaDenunciada ? TEXTOS_DE_DENUNCIA.yaDenunciada : TEXTOS_DE_DENUNCIA.graciasDetalle}
          </Text>
          <MensajeDeSeguridad visible={motivoEnviado === 'SEGURIDAD'} />
          {puedeBloquear ? <BotonSecundario etiqueta={`Bloquear a ${nombre}`} onPress={alBloquear} /> : null}
          <BotonPrincipal etiqueta={TEXTOS_DE_DENUNCIA.listo} onPress={alCerrar} />
        </View>
      ) : null}
    </HojaDesdeAbajo>
  );
}

function MensajeDeSeguridad({ visible }: { visible: boolean }) {
  const { c, t } = useTheme();
  if (!visible) return null;
  return <Text style={[t.body, estilos.parrafo, { color: c.text }]}>{LINEA_DE_SEGURIDAD}</Text>;
}

const estilos = StyleSheet.create({
  lista: { paddingBottom: 8 },
  nota: { fontSize: 15, lineHeight: 21, paddingHorizontal: 20, paddingBottom: 8 },
  cuerpo: { paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
  campo: { minHeight: 96, maxHeight: 180, borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 16, lineHeight: 22, textAlignVertical: 'top' },
  contador: { textAlign: 'right' },
  error: { fontSize: 15, lineHeight: 21 },
  parrafo: { fontSize: 16, lineHeight: 23 },
});
