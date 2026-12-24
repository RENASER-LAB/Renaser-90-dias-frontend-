import { fuentes } from '../../../theme/fuentes';
import { ofrecerPantallaCompleta } from '../pantalla/permisoDePantalla';
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { Alert } from '../../../components/Alerta';
import { Interruptor } from '../../../components/Interruptor';
import { Presionable } from '../../../components/Presionable';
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
import { useEscucharTono } from '../hooks/useEscucharTono';
import { alarmaPuestaEnEsteTelefono, cambiarAlarmaDeDespertar } from '../alarmaDeDespertar';
import { pasarAlarmasAlSonido } from '../cambioDeSonido';
import { textoDelCambioDeDespertar } from '../textoDelCambioDeDespertar';
import { type SonidoDeAlarma } from '../sonidoDeAlarma';
import { RecordatorioDeAcciones } from '../../objetivos/components/RecordatorioDeAcciones';
import type { PagosDeLaPersona } from '../../pagos/api/pagosSchemas';
import { ControlDeRecordatoriosDePago } from '../../pagos/components/ControlDeRecordatoriosDePago';
import { FilaDeAjuste, GrupoDeAjustes } from '../../yo/components/FilasDeAjustes';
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
 * > **Cambiado 2026-12-24 (pedido del dueño: «mucho texto»).** Una fila por alarma con su interruptor; las acciones y los pagos se abren al tocarlos, y los tonos
 * > van en una lista sin explicaciones. Se quitó «Probar el sonido»: cada tono ya tiene su ▶.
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
  /** «Escuchar» (2026-09-27): oír una opción antes de elegirla. No cambia lo elegido. */
  const tono = useEscucharTono();
  /** Lo que se abre al tocar su fila: así la pantalla entra de un vistazo. */
  const [abierta, setAbierta] = useState<'acciones' | 'pagos' | null>(null);
  const alternar = (cual: 'acciones' | 'pagos') => setAbierta(previa => (previa === cual ? null : cual));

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

  const hayDespertar = despertar !== null && typeof despertar !== 'string';

  return (
    <View style={{ gap: 24 }}>
      <AvisoAlarmaExacta />
      <View>
        <GrupoDeAjustes>
          {hayDespertar ? (
            <FilaDeAjuste
              icono="alarmClock"
              titulo="Despertar"
              detalle={despertar.alarmaPuesta && despertar.soloAlgunosDias ? 'Algunos días' : null}
              accesorio={
                <View style={estilos.controles}>
                  <Presionable
                    onPress={() => setEligiendoHora(true)}
                    disabled={ocupado}
                    accessibilityRole="button"
                    accessibilityLabel={despertar.hora ? `Cambiar la hora de despertar, ${despertar.hora}` : 'Elegir la hora de despertar'}
                    style={estilos.hora}
                  >
                    <Text style={[estilos.textoDeLaHora, { color: c.goldInk }]}>{despertar.hora || 'Elegir hora'}</Text>
                  </Presionable>
                  <Interruptor
                    valor={despertar.alarmaPuesta}
                    deshabilitado={ocupado}
                    onCambiar={v => void cambiarDespertar(v)}
                    etiqueta="Alarma de despertar"
                  />
                </View>
              }
            />
          ) : null}
          {despertar === 'fallo' ? (
            <FilaDeAjuste icono="alarmClock" titulo="Despertar" detalle="No se pudo leer tu hora. Toca para reintentar" sinChevron onPress={() => void cargarDespertar()} />
          ) : null}
          <FilaDeAjuste
            icono="calendar"
            titulo="Eventos a los que vas"
            accesorio={
              <Interruptor valor={prefs.eventosActivas} onCambiar={v => void cambiarEventos(v)} etiqueta="Alarma de los eventos a los que vas" />
            }
          />
          <FilaDeAjuste
            icono="target"
            titulo="Acciones de tus objetivos"
            etiqueta={`Acciones de tus objetivos, ${abierta === 'acciones' ? 'ocultar' : 'ver'} sus avisos`}
            onPress={() => alternar('acciones')}
          />
          {/* Spec 032: solo con un cronograma de pagos (quien no tiene nada que recordar no ve la fila). Es el mismo control que abre «Mi ingreso». */}
          {pagos?.modo === 'CON_CRONOGRAMA' ? (
            <FilaDeAjuste
              icono="wallet"
              titulo="Pagos"
              etiqueta={`Pagos, ${abierta === 'pagos' ? 'ocultar' : 'ver'} sus recordatorios`}
              onPress={() => alternar('pagos')}
            />
          ) : null}
          {Platform.OS === 'android' ? <GuiaDeBateria enFila /> : null}
        </GrupoDeAjustes>
      </View>

      {abierta === 'acciones' ? (
        <View style={{ gap: 12 }}>
          <Text accessibilityRole="header" style={[estilos.titulo, { color: c.textStrong }]}>Acciones de tus objetivos</Text>
          <RecordatorioDeAcciones userId={userId} tonoDeYo={prefs.sonido} directo />
        </View>
      ) : null}
      {abierta === 'pagos' && pagos ? (
        <View style={{ gap: 12 }}>
          <Text accessibilityRole="header" style={[estilos.titulo, { color: c.textStrong }]}>Pagos</Text>
          <ControlDeRecordatoriosDePago userId={userId} pagos={pagos} />
        </View>
      ) : null}

      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={[estilos.titulo, { color: c.textStrong }]}>Tono</Text>
        <SelectorDeSonido
          elegido={prefs.sonido}
          ocupado={ocupado}
          onElegir={s => void cambiarSonido(s)}
          onEscuchar={s => void tono.alternar(s)}
          sonando={tono.sonando}
        />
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
  titulo: { fontFamily: fuentes.seminegrita, fontSize: 19, lineHeight: 25 },
  cuerpo: { fontFamily: fuentes.regular, fontSize: 16, lineHeight: 23 },
  controles: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hora: { minHeight: 48, minWidth: 56, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  textoDeLaHora: { fontFamily: fuentes.seminegrita, fontSize: 16, lineHeight: 22, fontVariant: ['tabular-nums'] },
});
