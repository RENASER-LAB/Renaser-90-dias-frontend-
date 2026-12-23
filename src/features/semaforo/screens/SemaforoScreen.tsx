import { fuentes } from '../../../theme/fuentes';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aparicion } from '../../../components/Aparicion';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { useSystemBackHandler } from '../../../hooks/useSystemBackHandler';
import { ahoraConfiable } from '../../../services/http/relojServidor';
import { useResponsive } from '../../../theme/responsive';
import { useTheme } from '../../../theme/ThemeContext';
import { usePlazoDeLaSesion } from '../../formaciones/hooks/usePlazoDeLaSesion';
import { ESPACIO_PARA_LANZADOR } from '../../renasia/components/RenasiaLauncher';
import { Aureo, type GestoDeAureo } from '../../fenix/components/Aureo';
import { CabeceraDeVista } from '../../yo/components/CabeceraDeYo';
import { ControlDePausa } from '../components/ControlDePausa';
import { MensajeDelSemaforo } from '../components/MensajeDelSemaforo';
import { SieteBarras } from '../components/SieteBarras';
import type { EstadoMiSemaforo } from '../hooks/useMiSemaforo';
import type {
  ColorSemaforo,
  DetalleDelSemaforo,
  DiaDelSemaforo,
  MensajeDelSemaforo as MensajeDelDia,
  SemanaCerrada,
} from '../types/semaforo.types';
import { coloresDelSemaforo } from '../utils/coloresDelSemaforo';
import {
  desgloseDelDia,
  dichoDeLaSemana,
  fechaLarga,
  formatearPorcentaje,
  hoyDeLaPersona,
  palabraDelSemaforo,
  primeraEnMayuscula,
  textoDiasConDatos,
} from '../utils/lecturaDelSemaforo';
import { useOcultarBarraAlDesplazar } from '../../../navigation/barraAlDesplazar/BarraInferior';

/**
 * El detalle del semáforo propio (spec 063 FR-014, mockup «Pasos»): la franja con el rango, el porcentaje, el color con su palabra y Áureo;
 * el mensaje del día; los siete días en barras que se tocan con el detalle del elegido; «¿Cómo se calcula?»; las semanas cerradas y, solo
 * para el staff con programa propio, la pausa.
 *
 * Se abre desde la tarjeta de Yo o desde el aviso del sábado (ruta `/semaforo`). Es estado de Yo y no una ruta del navegador: los cinco tabs
 * no se tocan. Un único scroll. NO recalcula nada: lo que se ve es lo que mandó el servidor.
 *
 * No pide datos: recibe la MISMA lectura que pinta la tarjeta (`useMiSemaforo`).
 */
export function SemaforoScreen({
  semaforo,
  mensaje = null,
  onVolver,
  onPausaCambiada,
}: {
  semaforo: EstadoMiSemaforo;
  /** El mensaje del día de `/home` (spec 006); `null` si no vino. */
  mensaje?: MensajeDelDia | null;
  onVolver: () => void;
  /** Pausar o volver a medir cambia el resumen de `/home`: Yo lo relee con esto. */
  onPausaCambiada?: () => void;
}) {
  const barraAlDesplazar = useOcultarBarraAlDesplazar();
  const { c } = useTheme();
  const { horizontalPadding, contentMaxWidth, isTablet } = useResponsive();

  useSystemBackHandler(() => {
    onVolver();
    return true;
  });

  const { detalle } = semaforo;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <CabeceraDeVista titulo="Tu semáforo" onVolver={onVolver} conAdorno />

      <ScrollView
        {...barraAlDesplazar}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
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
        {detalle ? (
          <Detalle detalle={detalle} mensaje={mensaje} semaforo={semaforo} onPausaCambiada={onPausaCambiada} />
        ) : semaforo.fallo ? (
          <Fallo semaforo={semaforo} />
        ) : (
          <ActivityIndicator color={c.goldInk} style={{ marginTop: 32 }} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** El gesto de Áureo acompaña al color sin burlarse: celebra lo bueno, escucha cuando algo pide atención y, si no, descansa. */
export const GESTO_DEL_COLOR: Record<ColorSemaforo, GestoDeAureo> = {
  VERDE: 'celebra',
  AMARILLO: 'escucha',
  ROJO: 'reposo',
  SIN_DATOS: 'reposo',
};

/** «16 – 22 de diciembre»; si cruza de mes, «29 de noviembre – 5 de diciembre». */
export function rangoCorto(desde: string, hasta: string): string {
  const sinDiaDeSemana = (iso: string) => fechaLarga(iso).split(' ').slice(1).join(' ');
  const inicio = sinDiaDeSemana(desde);
  const fin = sinDiaDeSemana(hasta);
  if (!inicio || !fin) return `${desde} – ${hasta}`;
  return desde.slice(0, 7) === hasta.slice(0, 7) ? `${inicio.split(' ')[0]} – ${fin}` : `${inicio} – ${fin}`;
}

function Detalle({
  detalle,
  mensaje,
  semaforo,
  onPausaCambiada,
}: {
  detalle: DetalleDelSemaforo;
  mensaje: MensajeDelDia | null;
  semaforo: EstadoMiSemaforo;
  onPausaCambiada?: () => void;
}) {
  const { c, t } = useTheme();
  const { width } = useResponsive();
  /* Issue #104: el plazo es el del programa de la persona («90 días», «3 meses», «1 año»). */
  const { plazo } = usePlazoDeLaSesion();
  const cuerpo = [t.body, { color: c.text, fontSize: 16, lineHeight: 23 }];
  const [fechaElegida, setFechaElegida] = useState<string | null>(null);

  if (!detalle.aplica) {
    return (
      <Text style={[cuerpo, { marginTop: 8 }]}>
        {`Tu semáforo se mide cuando tienes el programa de ${plazo} activado. Por ahora no hay nada que medir.`}
      </Text>
    );
  }

  const vigente = detalle.vigente;
  const color: ColorSemaforo = vigente?.color ?? 'SIN_DATOS';
  const { tinta, relleno } = coloresDelSemaforo(color, c);
  const hoy = hoyDeLaPersona(detalle, ahoraConfiable());
  const palabra = palabraDelSemaforo(color, vigente?.etiqueta);
  const dias = vigente?.dias ?? [];
  const elegido = dias.find(d => d.fecha === fechaElegida) ?? dias[dias.length - 1] ?? null;
  const enPausa = detalle.pausa && detalle.pausa.desde <= hoy ? detalle.pausa : null;

  const alCambiarPausa = async (accion: Promise<boolean>) => {
    if (await accion) onPausaCambiada?.();
  };

  return (
    <>
      <View
        style={[estilos.franja, { backgroundColor: c.goldWash }]}
        accessible
        accessibilityLabel={
          `Tu semáforo: ${palabra}` +
          (vigente?.porcentaje != null ? `, ${formatearPorcentaje(vigente.porcentaje)}` : '') +
          (vigente?.diasConDatos != null ? `. ${textoDiasConDatos(vigente.diasConDatos)}.` : '.')
        }
      >
        <View style={estilos.textosDeLaFranja}>
          {vigente ? <Text style={[estilos.rango, { color: c.textSoft }]}>{rangoCorto(vigente.desde, vigente.hasta)}</Text> : null}
          {vigente?.porcentaje != null ? (
            <Text style={[estilos.porcentaje, { color: c.textStrong }]} numberOfLines={1} adjustsFontSizeToFit>
              {formatearPorcentaje(vigente.porcentaje)}
            </Text>
          ) : null}
          <View style={estilos.palabraFila}>
            <View style={[estilos.puntoGrande, color === 'SIN_DATOS' ? { borderWidth: 2, borderColor: relleno } : { backgroundColor: relleno }]} />
            <Text style={[estilos.palabra, { color: tinta }]}>{palabra}</Text>
          </View>
          {enPausa ? <Text style={[estilos.rango, { color: c.textSoft }]}>En pausa hasta el {fechaLarga(enPausa.hasta)}.</Text> : null}
        </View>
        <Aureo gesto={GESTO_DEL_COLOR[color]} size={width < 360 ? 104 : 133} testID="aureo-del-semaforo" />
      </View>

      {mensaje ? <MensajeDelSemaforo key={mensaje.id} mensaje={mensaje} /> : null}

      {elegido ? (
        <View style={{ gap: 12 }}>
          <Text accessibilityRole="header" style={[estilos.seccion, { color: c.textStrong }]}>
            Últimos siete días
          </Text>
          <SieteBarras dias={dias} elegido={elegido.fecha} onElegir={setFechaElegida} />
          <DiaElegido dia={elegido} />
        </View>
      ) : null}

      <ComoSeCalcula />

      <SemanasCerradas semanas={detalle.semanas} />

      {/* La pausa: solo el staff con programa propio. El aprendiz no puede apagarlo. */}
      {detalle.obligatorio ? null : (
        <View style={{ gap: 10 }}>
          <Text accessibilityRole="header" style={[estilos.seccion, { color: c.textStrong }]}>
            Pausar tu semáforo
          </Text>
          <ControlDePausa
            pausa={detalle.pausa}
            hoy={hoy}
            guardando={semaforo.guardando}
            error={semaforo.errorDeAccion}
            onPausar={hasta => void alCambiarPausa(semaforo.pausar(hasta))}
            onReanudar={() => void alCambiarPausa(semaforo.reanudar())}
          />
        </View>
      )}
    </>
  );
}

/** El día tocado: «Martes 22», su desglose y su porcentaje. La palabra del color la oye el lector de pantalla. */
function DiaElegido({ dia }: { dia: DiaDelSemaforo }) {
  const { c } = useTheme();
  const medido = dia.estado === 'MEDIDO' && dia.porcentaje !== null;
  const titulo = primeraEnMayuscula(fechaLarga(dia.fecha).split(' de ')[0]);
  /* El porcentaje va grande a la derecha: se quita del final del desglose. */
  const desglose = medido ? desgloseDelDia(dia).split(' · ').slice(0, -1).join(' · ') : desgloseDelDia(dia);
  const { tinta } = coloresDelSemaforo(dia.color, c);
  return (
    <View testID="dia-elegido" accessible accessibilityLiveRegion="polite" style={[estilos.detalleDelDia, { backgroundColor: c.cardBgAlt, borderColor: c.divider }]}>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text style={[estilos.diaTitulo, { color: c.textStrong }]}>{titulo}</Text>
        {desglose ? <Text style={[estilos.desglose, { color: c.textSoft }]}>{desglose}</Text> : null}
      </View>
      {medido ? (
        <Text accessibilityLabel={`${formatearPorcentaje(dia.porcentaje as number)}, ${palabraDelSemaforo(dia.color)}`} style={[estilos.diaCifra, { color: tinta }]}>
          {formatearPorcentaje(dia.porcentaje as number)}
        </Text>
      ) : null}
    </View>
  );
}

/** Cuántas semanas se ven sin pedirlo. */
const SEMANAS_A_LA_VISTA = 4;

/**
 * Las semanas ya cerradas, una línea cada una (pedido del dueño, 2026-12-23: «mucho texto no le gusta a la gente, directo»): fechas, punto de
 * color y porcentaje. Las que no tienen datos no se listan; las más viejas, detrás de «Ver todas».
 */
function SemanasCerradas({ semanas }: { semanas: readonly SemanaCerrada[] }) {
  const { c } = useTheme();
  const [todas, setTodas] = useState(false);
  const conDatos = [...semanas].reverse().filter(s => s.porcentaje !== null);
  if (conDatos.length === 0) return null;
  const visibles = todas ? conDatos : conDatos.slice(0, SEMANAS_A_LA_VISTA);
  return (
    <View>
      <Text accessibilityRole="header" style={[estilos.seccion, { color: c.textStrong }]}>
        Semanas cerradas
      </Text>
      {visibles.map(semana => (
        <FilaDeSemana key={semana.desde} semana={semana} />
      ))}
      {visibles.length < conDatos.length ? (
        <Pressable onPress={() => setTodas(true)} accessibilityRole="button" style={({ pressed }) => [estilos.verTodas, { opacity: pressed ? 0.6 : 1 }]}>
          <Text style={[estilos.semanaCifra, { color: c.goldInk }]}>Ver todas</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function FilaDeSemana({ semana }: { semana: SemanaCerrada }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={dichoDeLaSemana(semana)} style={[estilos.semana, { borderBottomColor: c.divider }]}>
      <Text style={[estilos.semanaRango, { color: c.textStrong }]}>{rangoCorto(semana.desde, semana.hasta)}</Text>
      <View style={[estilos.puntoGrande, { backgroundColor: coloresDelSemaforo(semana.color, c).relleno }]} />
      <Text style={[estilos.semanaCifra, estilos.columnaDeLaCifra, { color: c.textStrong }]}>{formatearPorcentaje(semana.porcentaje as number)}</Text>
    </View>
  );
}

/**
 * Cómo se calcula, plegado: una línea y los tres colores. El dueño pidió dos veces acortarlo (2026-10-05 y 2026-12-23): antes eran cuatro
 * párrafos, los días con datos y la hora del cálculo.
 *
 * Es texto fijo de la app: si el dueño cambiara un umbral en el servidor, esto habría que publicarlo de nuevo.
 */
export const LINEA_DE_COMO_SE_CALCULA = 'Lo que cumpliste de tus hábitos y objetivos en los últimos 7 días.';

const UMBRALES: ReadonlyArray<{ color: ColorSemaforo; texto: string }> = [
  { color: 'VERDE', texto: '80 % o más' },
  { color: 'AMARILLO', texto: '60 a 79.9 %' },
  { color: 'ROJO', texto: 'Menos de 60 %' },
];

function ComoSeCalcula() {
  const { c } = useTheme();
  const [abierto, setAbierto] = useState(false);
  return (
    <View style={[estilos.como, { borderBottomColor: c.divider }]}>
      <Pressable
        onPress={() => setAbierto(a => !a)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        accessibilityLabel={abierto ? 'Ocultar cómo se calcula tu semáforo' : 'Ver cómo se calcula tu semáforo'}
        style={({ pressed }) => [estilos.plegable, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Text style={[estilos.pregunta, { color: c.textStrong }]}>¿Cómo se calcula?</Text>
        {/* El chevron del proyecto apunta a la derecha: se gira el contenedor. */}
        <View style={{ transform: [{ rotate: abierto ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.textStrong} />
        </View>
      </Pressable>
      {abierto ? (
        <Aparicion desplazamiento={6} style={{ gap: 12, paddingBottom: 14 }}>
          <Text style={[estilos.semanaCifra, { color: c.textSoft }]}>{LINEA_DE_COMO_SE_CALCULA}</Text>
          <View style={estilos.umbrales}>
            {UMBRALES.map(u => (
              <View key={u.color} accessible accessibilityLabel={`${palabraDelSemaforo(u.color)}: ${u.texto}`} style={estilos.umbral}>
                <View style={[estilos.puntoGrande, { backgroundColor: coloresDelSemaforo(u.color, c).relleno }]} />
                <Text style={[estilos.desglose, { color: c.textStrong }]}>{u.texto}</Text>
              </View>
            ))}
          </View>
        </Aparicion>
      ) : null}
    </View>
  );
}

/**
 * Por qué no hay semáforo. Un 404 es "todavía no está disponible" —sin botón, reintentar no lo
 * arregla—; el resto ofrece reintentar.
 */
function Fallo({ semaforo }: { semaforo: EstadoMiSemaforo }) {
  const { c, t } = useTheme();
  const noDisponible = semaforo.fallo === 'no_disponible';

  return (
    <View style={estilos.caja}>
      <Icon name="info" size={26} color={c.chevron} />
      <Text style={[t.cardTitle, { color: c.textStrong, marginTop: 10, textAlign: 'center' }]}>
        {noDisponible
          ? 'Tu semáforo todavía no está disponible'
          : semaforo.fallo === 'sin_red'
            ? 'No pudimos conectar'
            : 'No pudimos cargar tu semáforo'}
      </Text>
      <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 6 }]}>
        {noDisponible
          ? 'Cuando esté listo lo vas a ver aquí, sin hacer nada.'
          : semaforo.fallo === 'sin_red'
            ? 'Revisa tu conexión y vuelve a intentarlo.'
            : 'Vuelve a intentarlo. Si sigue pasando, avísanos por soporte.'}
      </Text>
      {/* El detalle técnico solo cuando aporta: dice qué cambió en el servidor. */}
      {semaforo.fallo === 'error' && semaforo.detalleDelFallo ? (
        <Text style={[t.micro, { color: c.chevron, textAlign: 'center', marginTop: 8 }]}>{semaforo.detalleDelFallo}</Text>
      ) : null}
      {noDisponible ? null : (
        <Pressable
          onPress={semaforo.recargar}
          accessibilityRole="button"
          style={({ pressed }) => [estilos.reintentar, { borderColor: c.borderStrong, opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={[t.body, { fontSize: 16, color: c.textStrong, fontFamily: fuentes.negrita }]}>Reintentar</Text>
        </Pressable>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { flexGrow: 1, paddingTop: 8, paddingBottom: 36 + ESPACIO_PARA_LANZADOR, gap: 18 },
  franja: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, minHeight: 157, paddingLeft: 18, paddingRight: 6, paddingVertical: 10 },
  textosDeLaFranja: { flex: 1, minWidth: 0, gap: 2 },
  rango: { fontFamily: fuentes.redonda, fontSize: 13.5, lineHeight: 18 },
  porcentaje: { fontFamily: fuentes.redondaFuerte, fontSize: 45, lineHeight: 53, letterSpacing: -2.9, fontVariant: ['tabular-nums'] },
  palabraFila: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  puntoGrande: { width: 11, height: 11, borderRadius: 6 },
  palabra: { fontFamily: fuentes.redondaFuerte, fontSize: 16, lineHeight: 20, flexShrink: 1 },
  seccion: { fontFamily: fuentes.redondaFuerte, fontSize: 19, lineHeight: 24, letterSpacing: -0.8 },
  detalleDelDia: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12 },
  diaTitulo: { fontFamily: fuentes.redondaFuerte, fontSize: 16, lineHeight: 20, letterSpacing: -0.5 },
  desglose: { fontFamily: fuentes.redonda, fontSize: 13, lineHeight: 19 },
  diaCifra: { fontFamily: fuentes.redondaFuerte, fontSize: 23.5, lineHeight: 28, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  como: { borderBottomWidth: 1, paddingBottom: 2 },
  plegable: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  pregunta: { fontFamily: fuentes.redondaFuerte, fontSize: 15.5, lineHeight: 20, letterSpacing: -0.5, flexShrink: 1 },
  semana: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingVertical: 8, borderBottomWidth: 1 },
  columnaDeLaCifra: { minWidth: 52, textAlign: 'right' },
  verTodas: { minHeight: 48, justifyContent: 'center' },
  umbrales: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, rowGap: 8 },
  semanaRango: { flex: 1, minWidth: 0, fontFamily: fuentes.redonda, fontSize: 15.5, lineHeight: 20, letterSpacing: -0.5 },
  semanaCifra: { fontFamily: fuentes.redonda, fontSize: 15, lineHeight: 19, fontVariant: ['tabular-nums'] },
  umbral: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  caja: { alignItems: 'center', justifyContent: 'center', paddingVertical: 34, paddingHorizontal: 18 },
  reintentar: {
    marginTop: 16,
    minHeight: 48,
    alignSelf: 'stretch',
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
