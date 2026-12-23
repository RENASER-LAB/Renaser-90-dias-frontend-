import { fuentes } from '../../../theme/fuentes';
import { ofrecerPantallaCompleta } from '../pantalla/permisoDePantalla';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Alert } from '../../../components/Alerta';
import { Interruptor } from '../../../components/Interruptor';
import { BotonSecundario } from '../../../components/Legible';
import { useTheme } from '../../../theme/ThemeContext';
import * as habitsApi from '../../habits/api/habitsApi';
import { HoraPickerModal } from '../../habits/components/HoraPickerModal';
import * as recordatorios from '../../habits/notificaciones/recordatoriosDeHabito';
import { cambiarHoraDelHabito } from '../../habits/utils/cambioDeHora';
import { avisoDeTodosLosDias } from '../../training/utils/alarmaDeLaFila';
import { DIAS_A_LA_VISTA, listarProximos } from '../../eventos/api/eventosApi';
import {
  cancelarTodasLasAlarmasDeEventos,
  reprogramarConSonidoNuevo,
  sincronizarAlarmasDeEventos,
} from '../../eventos/notificaciones/alarmasDeEventos';
import {
  guardarPreferenciasDeAlarmas,
  preferenciasDeAlarmas,
  PREFERENCIAS_POR_DEFECTO,
  type PreferenciasDeAlarmas,
} from '../preferenciasDeAlarmas';
import { escucharSonido, probarSonido } from '../probarSonido';
import { alarmaPuestaEnEsteTelefono, cambiarAlarmaDeDespertar } from '../alarmaDeDespertar';
import { pasarAlarmasAlSonido } from '../cambioDeSonido';
import { textoDelCambioDeDespertar } from '../textoDelCambioDeDespertar';
import { type SonidoDeAlarma } from '../sonidoDeAlarma';
import { RecordatorioDeAcciones } from '../../objetivos/components/RecordatorioDeAcciones';
import type { PagosDeLaPersona } from '../../pagos/api/pagosSchemas';
import { ControlDeRecordatoriosDePago } from '../../pagos/components/ControlDeRecordatoriosDePago';
import { AvisoAlarmaExacta } from './AvisoAlarmaExacta';
import { GuiaDeBateria } from './GuiaDeBateria';
import { SelectorDeSonido } from './SelectorDeSonido';

/** El hábito de despertar, por su clave de sistema (el título lo puede renombrar el aprendiz). */
const CLAVE_DESPERTAR = 'WAKE_UP';

interface Despertar {
  habitoId: string;
  titulo: string;
  /** `HH:mm`, o vacío si no tiene hora. */
  hora: string;
  limitTime: string | null;
  recordatorioServidor: { activo: boolean; minutosAntes: number | null };
  /** Si ESTE teléfono tiene la alarma puesta. */
  alarmaPuesta: boolean;
  /** No todos los días tienen el mismo aviso (se eligió así en su Horario): decir «todos los días» sería falso. */
  soloAlgunosDias: boolean;
}

/**
 * Yo → Alarmas (E-10, decisión del dueño del 26/09): encender o apagar cada alarma (Despertar,
 * eventos y, desde la tarde del mismo día, las acciones de los objetivos), elegir el sonido y la hora.
 * El sonido rige para todas las alarmas locales, incluida la «Voz». Sin tablas nuevas: la alarma de Despertar es el recordatorio
 * del hábito `WAKE_UP` (las mismas preferencias de siempre, `habit-preferences`), y lo demás vive en
 * el teléfono (`preferenciasDeAlarmas`).
 *
 * Desde 2026-09-27 (decisión del dueño) el sonido se elige en `SelectorDeSonido`: los cuatro de
 * siempre, y los grupos «Para alertar» y «Para relajar», cada opción con ▶ para escucharla antes de
 * elegirla (`escucharSonido`). La «Voz» es la de Dora y en los hábitos dice su nombre.
 *
 * En web y en Expo Go no hay alarmas locales: la sección lo dice y no ofrece nada que no funcione.
 */
export function SeccionAlarmas({ userId, pagos = null }: { userId: string; /** Spec 032: lo último que dijo el servidor del pago de la persona; con cronograma se ofrecen los recordatorios de pago. */ pagos?: PagosDeLaPersona | null }) {
  const { c } = useTheme();
  const [prefs, setPrefs] = useState<PreferenciasDeAlarmas>(PREFERENCIAS_POR_DEFECTO);
  const [despertar, setDespertar] = useState<Despertar | null | 'sin_habito' | 'fallo'>(null);
  const [eligiendoHora, setEligiendoHora] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const cargarDespertar = useCallback(async () => {
    try {
      const [catalogo, preferencias] = await Promise.all([habitsApi.obtenerCatalogo(), habitsApi.obtenerPreferencias()]);
      const habito = catalogo.find(h => h.systemKey === CLAVE_DESPERTAR && !h.locked);
      if (!habito) {
        setDespertar('sin_habito');
        return;
      }
      const pref = preferencias.find(p => p.habitId === habito.id);
      setDespertar({
        habitoId: habito.id,
        titulo: habito.title,
        hora: pref?.triggerTime ? pref.triggerTime.slice(0, 5) : '',
        limitTime: pref?.limitTime ?? null,
        recordatorioServidor: { activo: pref?.reminderEnabled ?? false, minutosAntes: pref?.reminderMinutesBefore ?? null },
        alarmaPuesta: await alarmaPuestaEnEsteTelefono(userId, habito.id),
        soloAlgunosDias: (pref?.weekdays?.length ?? 0) > 0 && avisoDeTodosLosDias(pref) === null,
      });
    } catch {
      setDespertar('fallo');
    }
  }, [userId]);

  useEffect(() => {
    void preferenciasDeAlarmas(userId).then(setPrefs);
    if (recordatorios.HAY_RECORDATORIOS_LOCALES) void cargarDespertar();
  }, [userId, cargarDespertar]);

  if (!recordatorios.HAY_RECORDATORIOS_LOCALES) {
    return (
      <Text style={[estilos.cuerpo, { color: c.textSoft }]}>
        Las alarmas suenan en la app del teléfono. Desde aquí no se pueden programar.
      </Text>
    );
  }

  const guardarPrefs = async (nuevas: PreferenciasDeAlarmas) => {
    setPrefs(nuevas);
    await guardarPreferenciasDeAlarmas(userId, nuevas);
  };

  /** Despertar: prender = alarma a la hora exacta; apagar = sin alarma. El servidor se entera (E-2), con el mismo dato que la lista de Entrenar. */
  const cambiarDespertar = async (encender: boolean) => {
    if (!despertar || typeof despertar === 'string') return;
    if (encender && !despertar.hora) {
      Alert.alert('Primero elige la hora', 'Toca «Cambiar hora» y elige a qué hora te despiertas.');
      return;
    }
    setOcupado(true);
    try {
      const recordatorio = encender ? { activo: true, minutosAntes: 0 } : { activo: false, minutosAntes: null };
      const ok = await cambiarAlarmaDeDespertar(userId, despertar, encender);
      if (encender && ok) void ofrecerPantallaCompleta();
      if (encender && !ok) {
        Alert.alert('Falta el permiso', 'Este teléfono no tiene permiso para avisarte. Actívalo en los ajustes del teléfono.');
      }
      setDespertar({ ...despertar, recordatorioServidor: recordatorio, alarmaPuesta: encender && ok, soloAlgunosDias: false });
    } catch {
      Alert.alert('No se pudo guardar', 'Intenta de nuevo en unos segundos.');
    } finally {
      setOcupado(false);
    }
  };

  const cambiarHoraDespertar = async (hora: string) => {
    setEligiendoHora(false);
    if (!despertar || typeof despertar === 'string') return;
    setOcupado(true);
    try {
      const { resultado } = await cambiarHoraDelHabito({
        userId,
        habitoId: despertar.habitoId,
        titulo: despertar.titulo,
        horaNueva: hora,
        limitTime: despertar.limitTime,
        recordatorio: despertar.recordatorioServidor,
        horaAnterior: despertar.hora || undefined,
      });
      setDespertar({ ...despertar, hora });
      if (resultado.deferred) {
        // D-217: la alarma respeta la fecha del cambio. Antes decía «La alarma ya quedó a esa hora», y
        // era cierto: sonaba hoy a la hora nueva, que el servidor todavía no aplicaba.
        Alert.alert(
          'Guardado',
          textoDelCambioDeDespertar(hora, despertar.hora || null),
        );
      }
    } catch {
      Alert.alert('No se pudo cambiar la hora', 'Intenta de nuevo en unos segundos.');
    } finally {
      setOcupado(false);
    }
  };

  const cambiarEventos = async (encender: boolean) => {
    await guardarPrefs({ ...prefs, eventosActivas: encender });
    if (!encender) {
      await cancelarTodasLasAlarmasDeEventos(userId);
      return;
    }
    try {
      const ahora = Date.now();
      const lista = await listarProximos(ahora);
      await sincronizarAlarmasDeEventos(userId, lista, {
        desdeMs: ahora - 60 * 60 * 1000,
        hastaMs: ahora + DIAS_A_LA_VISTA * 24 * 60 * 60 * 1000,
      });
    } catch {
      // Sin red: las alarmas se ponen la próxima vez que se abra Eventos.
    }
  };

  /** Cambiar el sonido cambia el canal (Android), así que se reprograma lo que ya estaba puesto. */
  const cambiarSonido = async (sonido: SonidoDeAlarma) => {
    if (sonido === prefs.sonido) return;
    const anterior = prefs.sonido;
    setOcupado(true);
    try {
      await guardarPrefs({ ...prefs, sonido });
      // Todos los hábitos —Despertar incluido— y las acciones de los objetivos pasan al canal nuevo tal
      // cual están programados, y los que coinciden vuelven a sonar como uno solo (`cambioDeSonido.ts`).
      await pasarAlarmasAlSonido(userId, sonido, despertar && typeof despertar !== 'string' ? despertar : null, Date.now(), anterior);
      try {
        await reprogramarConSonidoNuevo(userId, await listarProximos(Date.now()));
      } catch {
        // Sin red: las de eventos se quedan con el sonido anterior hasta el próximo «Voy».
      }
    } finally {
      setOcupado(false);
    }
  };

  const probar = async () => {
    if (!(await probarSonido(prefs.sonido))) {
      Alert.alert('No se pudo probar', 'Este teléfono no tiene permiso para avisarte. Actívalo en los ajustes del teléfono.');
    }
  };

  /** «Escuchar» (2026-09-27): oír una opción antes de elegirla. No cambia lo elegido. */
  const escuchar = async (sonido: SonidoDeAlarma) => {
    if (!(await escucharSonido(sonido))) {
      Alert.alert('No se pudo reproducir', 'Este teléfono no tiene permiso para avisarte. Actívalo en los ajustes del teléfono.');
    }
  };

  const texto = [estilos.cuerpo, { color: c.textSoft }];
  const caja = [estilos.caja, { borderColor: c.border, backgroundColor: c.cardBg }];
  const hayDespertar = despertar !== null && typeof despertar !== 'string';

  return (
    <View style={{ gap: 18 }}>
      <AvisoAlarmaExacta />
      <GuiaDeBateria />
      <View style={{ gap: 8 }}>
        <Text style={[estilos.titulo, { color: c.textStrong }]}>Despertar</Text>
        {despertar === null ? <Text style={texto}>Cargando…</Text> : null}
        {despertar === 'sin_habito' ? <Text style={texto}>Todavía no tienes el hábito de despertar en tu plan.</Text> : null}
        {despertar === 'fallo' ? (
          <View style={{ gap: 8 }}>
            <Text style={[texto, { color: c.danger }]}>No se pudo leer tu hora de despertar.</Text>
            <BotonSecundario etiqueta="Reintentar" onPress={() => void cargarDespertar()} />
          </View>
        ) : null}
        {hayDespertar ? (
          <View style={caja}>
            <View style={estilos.fila}>
              <View style={{ flex: 1 }}>
                <Text style={[estilos.nombre, { color: c.textStrong }]}>
                  {despertar.hora ? `Alarma a las ${despertar.hora}` : 'Sin hora elegida'}
                </Text>
                <Text style={texto}>
                  {!despertar.alarmaPuesta ? 'Apagada en este teléfono.' : despertar.soloAlgunosDias ? 'Suena algunos días.' : 'Suena todos los días.'}
                </Text>
              </View>
              <Interruptor
                valor={despertar.alarmaPuesta}
                deshabilitado={ocupado}
                onCambiar={v => void cambiarDespertar(v)}
                etiqueta="Alarma de despertar"
              />
            </View>
            <View style={{ paddingBottom: 14 }}>
              <BotonSecundario etiqueta="Cambiar hora" icono="clock" deshabilitado={ocupado} onPress={() => setEligiendoHora(true)} />
            </View>
          </View>
        ) : null}
      </View>

      <View style={{ gap: 8 }}>
        <Text style={[estilos.titulo, { color: c.textStrong }]}>Eventos</Text>
        <View style={caja}>
          <View style={estilos.fila}>
            <View style={{ flex: 1 }}>
              <Text style={[estilos.nombre, { color: c.textStrong }]}>Alarma de los eventos a los que vas</Text>
              <Text style={texto}>Cuando dices «Voy», suena antes de que empiece.</Text>
            </View>
            <Interruptor
              valor={prefs.eventosActivas}
              onCambiar={v => void cambiarEventos(v)}
              etiqueta="Alarma de los eventos a los que vas"
            />
          </View>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={[estilos.titulo, { color: c.textStrong }]}>Acciones de tus objetivos</Text>
        <RecordatorioDeAcciones userId={userId} tonoDeYo={prefs.sonido} />
      </View>

      {/* Spec 032: solo con un cronograma de pagos (quien no tiene nada que recordar no ve la sección). Es el mismo control que abre «Mi ingreso». */}
      {pagos?.modo === 'CON_CRONOGRAMA' ? (
        <View style={{ gap: 8 }}>
          <Text style={[estilos.titulo, { color: c.textStrong }]}>Recordatorios de pago</Text>
          <ControlDeRecordatoriosDePago userId={userId} pagos={pagos} />
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Text style={[estilos.titulo, { color: c.textStrong }]}>Sonido</Text>
        <Text style={texto}>Para todas tus alarmas: hábitos, despertar, eventos y acciones de tus objetivos.</Text>
        {/* «▶» con el selector de texto (U+FE0E): sin él, Android lo pinta como el emoji ▶️. */}
        <Text style={texto}>Toca ▶{'\uFE0E'} para escuchar cada uno antes de elegirlo.</Text>
        <SelectorDeSonido
          elegido={prefs.sonido}
          ocupado={ocupado}
          onElegir={s => void cambiarSonido(s)}
          onEscuchar={s => void escuchar(s)}
        />
        <BotonSecundario etiqueta="Probar el sonido" icono="play" onPress={() => void probar()} />
      </View>

      {hayDespertar ? (
        <HoraPickerModal
          visible={eligiendoHora}
          tituloHabito={despertar.titulo}
          horaInicial={despertar.hora}
          onConfirmar={hora => void cambiarHoraDespertar(hora)}
          onCerrar={() => setEligiendoHora(false)}
        />
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: fuentes.media, fontSize: 19, lineHeight: 25 },
  cuerpo: { fontFamily: fuentes.regular, fontSize: 16, lineHeight: 23 },
  nombre: { fontFamily: fuentes.media, fontSize: 17, lineHeight: 22 },
  caja: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 12 },
});
