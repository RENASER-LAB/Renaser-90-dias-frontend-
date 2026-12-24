import { fuentes } from '../../../theme/fuentes';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Interruptor } from '../../../components/Interruptor';
import { BotonSecundario } from '../../../components/Legible';
import { useTheme } from '../../../theme/ThemeContext';
import { useEsMentor } from '../../mentor/hooks/useEsMentor';
import { useWhatsappDeLosAvisos } from '../hooks/useWhatsappDeLosAvisos';
import { lineaDelWhatsapp } from '../utils/whatsappDeLosAvisos';
import { guardarTema, obtenerPreferencias, temasVisibles, type Preferencias, type TemaDeAviso } from '../api/preferenciasDeNotificacion';

/**
 * Los interruptores de Yo → Notificaciones (E-4). Cada toque se guarda en el servidor; si falla,
 * el interruptor vuelve a donde estaba y se dice. Nunca muestra un estado que el servidor no tiene.
 */
export function InterruptoresDeAvisos({ terminoSuPrograma = false }: { terminoSuPrograma?: boolean } = {}) {
  const { c } = useTheme();
  /* «Revisiones de tu líder» (spec 005) es solo para quien acompaña un grupo. */
  const acompanaUnGrupo = useEsMentor();
  const [preferencias, setPreferencias] = useState<Preferencias | null>(null);
  const [fallo, setFallo] = useState(false);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [errorAlGuardar, setErrorAlGuardar] = useState<string | null>(null);
  /* Spec 041 (FR-041): la fila del WhatsApp solo existe si el servidor la lista; solo entonces se lee el número de la ficha, una vez. */
  const whatsapp = useWhatsappDeLosAvisos(preferencias !== null && 'RECORDATORIO_EVENTO_WHATSAPP' in preferencias);
  const lineaDelNumero = lineaDelWhatsapp(whatsapp.lectura, whatsapp.guardado);

  const cargar = useCallback(async () => {
    setFallo(false);
    try {
      setPreferencias(await obtenerPreferencias());
    } catch {
      setFallo(true);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const cambiar = async (tema: TemaDeAviso, encendido: boolean) => {
    if (!preferencias) return;
    const antes = preferencias;
    setGuardando(tema.clave);
    setErrorAlGuardar(null);
    setPreferencias({ ...preferencias, ...Object.fromEntries(tema.tipos.map(t => [t, encendido])) });
    try {
      setPreferencias(await guardarTema(tema, encendido));
    } catch {
      setPreferencias(antes);
      setErrorAlGuardar(`No se pudo guardar «${tema.nombre}». Intenta de nuevo.`);
    } finally {
      setGuardando(null);
    }
  };

  const texto = [estilos.cuerpo, { color: c.textSoft }];

  if (fallo) {
    return (
      <View style={{ gap: 10 }}>
        <Text style={[texto, { color: c.danger }]}>No se pudieron leer tus avisos.</Text>
        <BotonSecundario etiqueta="Reintentar" onPress={() => void cargar()} />
      </View>
    );
  }
  if (!preferencias) return <Text style={texto}>Cargando tus avisos…</Text>;

  const temas = temasVisibles(preferencias, { acompanaUnGrupo, terminoSuPrograma });
  return (
    <View style={{ gap: 10 }}>
      {/* #250: el servidor no guarda nada de un tipo apagado (ni push ni fila en la bandeja): el texto dice lo que pasa. */}
      <Text style={texto}>Elige qué avisos te llegan. Lo que apagues no te llegará.</Text>
      <View style={[estilos.caja, { borderColor: c.border, backgroundColor: c.cardBg }]}>
        {temas.map((tema, i) => (
          <View key={tema.clave} style={[estilos.fila, { borderTopColor: c.divider, borderTopWidth: i === 0 ? 0 : 1 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[estilos.nombre, { color: c.textStrong }]}>{tema.nombre}</Text>
              <Text style={texto}>{tema.detalle}</Text>
              {tema.diceElNumero && lineaDelNumero ? <Text style={texto}>{lineaDelNumero}</Text> : null}
            </View>
            {/* `Interruptor` y no el `Switch` con colores a mano: en la web su pulgar encendido salía
                verde azulado (2026-10-05). */}
            <Interruptor
              valor={tema.encendido}
              deshabilitado={guardando !== null}
              onCambiar={v => void cambiar(tema, v)}
              etiqueta={tema.nombre}
            />
          </View>
        ))}
      </View>
      {errorAlGuardar ? <Text style={[texto, { color: c.danger }]}>{errorAlGuardar}</Text> : null}
      <Text style={texto}>Los recordatorios de cada hábito se eligen en el hábito, desde Plan o Entrenar.</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { fontFamily: fuentes.regular, fontSize: 16, lineHeight: 23 },
  nombre: { fontFamily: fuentes.media, fontSize: 17, lineHeight: 22 },
  caja: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 12 },
});
