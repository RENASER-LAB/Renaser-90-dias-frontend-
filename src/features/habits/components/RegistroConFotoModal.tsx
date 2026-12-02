import { fuentes } from '../../../theme/fuentes';
import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GoldButton } from '../../../components/GoldButton';
import { Icon } from '../../../components/Icon';
import { useSystemBackHandler } from '../../../hooks/useSystemBackHandler';
import { useTheme } from '../../../theme/ThemeContext';
import { useResponsive } from '../../../theme/responsive';
import type { PropsRegistroConFotoModal } from '../hooks/useRegistroConFoto';
import { HojaDeOrigenDeLaFoto } from './HojaDeOrigenDeLaFoto';
import {
  formatoKm,
  leerKilometros,
  PREGUNTA_DE_KILOMETROS,
  PREGUNTA_DEL_REGISTRO,
  respuestaValida,
  totalConHoy,
} from '../utils/registroConFoto';
import { ModalConZonaSegura } from '../../../components/ModalConZonaSegura';

/**
 * La pantalla partida del REGISTRO CON FOTO (pedido del dueño, 2026-09-26): arriba la foto que se
 * acaba de sacar, abajo "¿Qué sentiste?" con su campo y el botón para terminar. La pregunta sale
 * SOLO en los tres rituales (D-172), y ahí la respuesta es obligatoria; en los demás no hay pregunta
 * y la foto se registra sola apenas aparece (`useRegistroConFoto`). Se puede volver a sacar la foto
 * sin perder lo escrito.
 *
 * KILÓMETROS DIARIOS (D-226): en vez de "¿Qué sentiste?" pide "¿Cuántos km recorriste hoy?" con
 * teclado numérico (coma o punto) y muestra el total recorrido del programa con lo de hoy sumado.
 *
 * Solo dibuja: el estado y la subida viven en `useRegistroConFoto`, y es el mismo componente en
 * Training, en el chat del acompañante y en la hoja del orbe.
 *
 * También dibuja la hoja «Tomar foto / Elegir de la galería» (`origen`, #41), que solo se abre en
 * KILÓMETROS DIARIOS: antes de que haya foto, sola; y con la pantalla partida abierta («Cambiar
 * foto»), DENTRO de su `Modal` —en iOS un `Modal` hermano no se presenta sobre otro—.
 *
 * **Dónde se monta importa en iOS:** si se abre desde algo que ya es un `Modal` (el chat), tiene
 * que montarse DENTRO de ese modal; montado al lado, iOS no lo presenta.
 */
export function RegistroConFotoModal({
  registro,
  origen,
  respuesta,
  enviando,
  error,
  onCambiarRespuesta,
  onRetomarFoto,
  onTerminar,
  onCerrar,
}: PropsRegistroConFotoModal) {
  const { c, t } = useTheme();
  const { horizontalPadding, contentMaxWidth, isTablet } = useResponsive();
  const visible = registro !== null;
  const conPregunta = registro?.conPregunta ?? true;
  const medicion = registro?.medicion ?? null;
  const respuestaLista = medicion ? leerKilometros(respuesta) !== null : respuestaValida(respuesta, conPregunta);
  const puedeTerminar = respuestaLista && !enviando;

  // La regla §6 de .arnes/AGENTS.md: el gesto lateral cierra esta pantalla, nunca la app. Durante el envío se consume
  // sin cerrar: cortar a mitad dejaría la foto subida y el registro sin cerrar.
  useSystemBackHandler(
    useCallback(() => {
      if (!enviando) onCerrar();
      return true;
    }, [enviando, onCerrar]),
    visible,
  );

  if (!registro) return <HojaDeOrigenDeLaFoto origen={origen} />;

  return (
    <ModalConZonaSegura visible animationType="slide" onRequestClose={() => !enviando && onCerrar()} statusBarTranslucent>
      <SafeAreaView style={[estilos.raiz, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={estilos.raiz} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          {/* Mitad de arriba: la foto. */}
          <View style={[estilos.mitadFoto, { backgroundColor: c.cardBgAlt, borderBottomColor: c.border }]}>
            {registro.archivo ? (
              <Image
                source={{ uri: registro.archivo.uri }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
                accessibilityLabel={`Foto de ${registro.titulo}`}
              />
            ) : (
              <View style={estilos.sinFoto}>
                <Icon name="checkCircle" size={30} color={c.success} />
                <Text style={[t.body, { color: c.textStrong, textAlign: 'center' }]}>
                  Tu foto ya quedó guardada
                </Text>
                <Text style={[t.small, { color: c.textSoft, textAlign: 'center' }]}>
                  {conPregunta || medicion ? 'Solo falta tu respuesta para terminar.' : 'Solo falta registrarla.'}
                </Text>
              </View>
            )}
            {!registro.evidenciaYaSubida ? (
              <Pressable
                onPress={onRetomarFoto}
                disabled={enviando}
                accessibilityRole="button"
                accessibilityLabel={medicion ? 'Cambiar la foto' : 'Tomar otra foto'}
                style={[estilos.retomar, { backgroundColor: c.bg, borderColor: c.borderStrong, opacity: enviando ? 0.5 : 1 }]}
              >
                <Icon name="camera" size={16} color={c.goldInk} />
                <Text style={[t.micro, { color: c.textStrong, fontFamily: fuentes.negrita, fontSize: 11.5 }]}>
                  {medicion ? 'CAMBIAR FOTO' : 'TOMAR OTRA'}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* Mitad de abajo: la pregunta. Un único scroll (regla §2 de .arnes/AGENTS.md). */}
          <ScrollView
            style={estilos.raiz}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              estilos.contenido,
              {
                paddingHorizontal: horizontalPadding,
                maxWidth: contentMaxWidth,
                alignSelf: isTablet ? 'center' : 'stretch',
                width: isTablet ? '100%' : undefined,
              },
            ]}
          >
            <Text style={[t.micro, { color: c.goldInk, fontFamily: fuentes.negrita }]} numberOfLines={2}>
              {registro.titulo.toUpperCase()}
            </Text>
            {medicion ? (
              <>
                <Text style={[t.screenTitle, { color: c.textStrong, fontSize: 24 }]}>{PREGUNTA_DE_KILOMETROS}</Text>
                <View style={estilos.filaKm}>
                  <TextInput
                    value={respuesta}
                    onChangeText={onCambiarRespuesta}
                    placeholder="0,0"
                    placeholderTextColor={c.tabInactive}
                    keyboardType="decimal-pad"
                    inputMode="decimal"
                    maxLength={6}
                    editable={!enviando}
                    accessibilityLabel={PREGUNTA_DE_KILOMETROS}
                    style={[
                      estilos.campoKm,
                      { color: c.textStrong, borderColor: error ? c.danger : c.border, backgroundColor: c.cardBgAlt },
                    ]}
                  />
                  <Text style={[t.cardTitle, { color: c.textSoft }]}>km</Text>
                </View>
                <Text style={[t.body, { color: c.textSoft }]} accessibilityLiveRegion="polite">
                  Total recorrido: {formatoKm(totalConHoy(medicion, respuesta))} km
                </Text>
              </>
            ) : conPregunta ? (
              <>
                <Text style={[t.screenTitle, { color: c.textStrong, fontSize: 24 }]}>{PREGUNTA_DEL_REGISTRO}</Text>
                <TextInput
                  value={respuesta}
                  onChangeText={onCambiarRespuesta}
                  placeholder="Cuéntalo con tus palabras"
                  placeholderTextColor={c.tabInactive}
                  multiline
                  editable={!enviando}
                  accessibilityLabel={PREGUNTA_DEL_REGISTRO}
                  style={[
                    estilos.campo,
                    { color: c.textStrong, borderColor: error ? c.danger : c.border, backgroundColor: c.cardBgAlt },
                  ]}
                />
              </>
            ) : (
              <Text style={[t.body, { color: c.textSoft }]}>
                {enviando ? 'Registrando tu foto…' : error ? 'No se pudo registrar tu foto.' : 'Tu foto está lista.'}
              </Text>
            )}

            {error ? (
              <View style={[estilos.error, { borderColor: c.danger }]}>
                <Text style={[t.small, { color: c.danger, fontSize: 13 }]}>{error}</Text>
              </View>
            ) : null}

            <GoldButton
              label={
                enviando ? 'Registrando…' : error ? 'Reintentar' : conPregunta && !medicion ? 'Terminar' : 'Registrar'
              }
              onPress={onTerminar}
              loading={enviando}
              disabled={!puedeTerminar}
            />
            {!respuestaLista ? (
              <Text style={[t.small, { color: c.textSoft, textAlign: 'center' }]}>
                {medicion ? 'Escribe los km de hoy (más que cero).' : 'Escribe qué sentiste para poder terminar.'}
              </Text>
            ) : null}

            <Pressable
              onPress={onCerrar}
              disabled={enviando}
              accessibilityRole="button"
              style={[estilos.cancelar, { borderColor: c.border, opacity: enviando ? 0.4 : 1 }]}
            >
              {enviando ? (
                <ActivityIndicator size="small" color={c.textSoft} />
              ) : (
                <Text style={{ color: c.textSoft, fontFamily: fuentes.media, fontSize: 16, letterSpacing: 0 }}>
                  Cancelar
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <HojaDeOrigenDeLaFoto origen={origen} />
    </ModalConZonaSegura>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1 },
  mitadFoto: { flex: 1, borderBottomWidth: 1, overflow: 'hidden', justifyContent: 'center' },
  sinFoto: { alignItems: 'center', gap: 8, paddingHorizontal: 24 },
  retomar: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  contenido: { flexGrow: 1, gap: 12, paddingTop: 18, paddingBottom: 36 },
  campo: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: fuentes.regular,
    textAlignVertical: 'top',
  },
  filaKm: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  campoKm: {
    flex: 1,
    minHeight: 56,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 24,
    fontFamily: fuentes.media,
  },
  error: { borderWidth: 1, borderRadius: 10, padding: 10 },
  cancelar: { minHeight: 48, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
