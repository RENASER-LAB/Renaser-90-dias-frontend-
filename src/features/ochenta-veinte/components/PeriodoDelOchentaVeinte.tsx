import { fuentes } from '../../../theme/fuentes';
import React, { createContext, useContext } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeContext';
import { Icon } from '../../../components/Icon';
import { AvisoDeMantenimiento } from '../../plataforma/components/AvisoDeMantenimiento';
import { useFuncionalidad } from '../../plataforma/estado/useFuncionalidad';
import { CLAVES } from '../../plataforma/utils/clavesDeLaApp';
import { Flecha } from '../../semaforo/components/NavegacionDeSemanas';
import { useOchentaVeinte, type FalloDelOchentaVeinte } from '../hooks/useOchentaVeinte';
import type { CargarOchentaVeinte, TipoDePeriodo, VistaDelPeriodo } from '../types/ochentaVeinte.types';
import {
  PARTES_DEL_ANALISIS,
  TEXTO_PARA_AGENDAR,
  avisoDelEstado,
  fechaCorta,
  hayCifras,
  lineaDeAvance,
  lineaDeLasPorVenir,
  lineaDeLasVerdes,
  lineaDeUnEje,
  lineaDeUnaAccion,
  lineaDeUnaSemana,
  lineaDelCodigoRenaser,
  lineaDelVeintePorCiento,
  paraLeer,
  rangoDelPeriodo,
  textosDeLaVoz,
  tituloDeLosPasos,
  tituloDelPeriodo,
  type VozDelOchentaVeinte,
} from '../utils/textosDelOchentaVeinte';

/** Lo que dice el lector de pantalla de cada flecha. Distintas a las de las otras secciones de la ficha. */
export const ETIQUETA_PERIODO_ANTERIOR = 'Tu 80/20: periodo anterior';
export const ETIQUETA_PERIODO_SIGUIENTE = 'Tu 80/20: periodo siguiente';

/** `true` dentro de la hoja de Plan: la misma lectura con la letra y las flechas del mockup. Las fichas de quien acompaña no cambian (FR-027). */
const EnPlan = createContext(false);

function useLetraDePlan() {
  return useContext(EnPlan) ? { fontFamily: fuentes.redonda } : null;
}
function useTituloDePlan() {
  return useContext(EnPlan) ? { fontFamily: fuentes.redondaFuerte } : null;
}

/**
 * Un periodo del 80/20 (semana o mes): las cifras al día, y cuando cerró, el análisis de SER con sus cuatro partes o por qué todavía no
 * está (spec 031). Lo usan la hoja «Tu 80/20» de Plan y la sección de las fichas de quien acompaña: no saben de rutas ni de roles,
 * `cargar` es de cada pantalla y **tiene que ser estable**.
 *
 * Un 403 o un 404 (backend sin la spec 031, otro rol, ya no la acompaña, «Código Renaser en las fichas» apagado) no dibujan nada; los
 * demás fallos se dicen con «Reintentar». Con `ia.analisis` apagada por Soporte TI las cifras se ven igual y el texto del análisis
 * se cambia por el aviso de mantenimiento (FR-019). Un periodo cerrado muchas veces abierto es una lectura, y ninguna llama a la IA.
 */
export function PeriodoDelOchentaVeinte({
  cargar,
  tipo,
  activo = true,
  alAgendar,
  voz = 'propia',
  cifras,
  enPlan = false,
}: {
  cargar: CargarOchentaVeinte | null;
  tipo: TipoDePeriodo;
  activo?: boolean;
  /** Solo la hoja de la propia persona: «Agendar mis acciones» cuando no hay acciones que contar. */
  alAgendar?: () => void;
  /** Quién lo lee: la propia persona en Plan (por defecto, «tu 80/20») o quien la acompaña en su ficha («su 80/20»). */
  voz?: VozDelOchentaVeinte;
  /** Spec 058: dibuja las cifras de otra forma (las vistas con el fénix de Plan). Sin esto, las líneas de siempre (la ficha de quien acompaña). */
  cifras?: (vista: VistaDelPeriodo) => React.ReactNode;
  /** Spec 058 FR-024: el diseño de la hoja de Plan. */
  enPlan?: boolean;
}) {
  const lectura = useOchentaVeinte(cargar, tipo, activo);
  const { datos, cargando, fallo } = lectura;

  if (!cargar || lectura.oculta) return null;
  return (
    <EnPlan.Provider value={enPlan}>
      <View style={estilos.columna}>
        {datos ? <Encabezado vista={datos} lectura={lectura} voz={voz} /> : null}
        {cargando ? (
          <Cargando voz={voz} />
        ) : fallo ? (
          <Fallo fallo={fallo} alReintentar={lectura.reintentar} voz={voz} />
        ) : datos ? (
          <Cuerpo vista={datos} alAgendar={alAgendar} voz={voz} cifrasPropias={cifras} />
        ) : null}
      </View>
    </EnPlan.Provider>
  );
}

function Cargando({ voz }: { voz: VozDelOchentaVeinte }) {
  const { c, t } = useTheme();
  const letra = useLetraDePlan();
  /* Alto reservado: al llegar el periodo la hoja no da un salto desde una línea. */
  return (
    <View style={estilos.cargando}>
      <Text style={[t.body, { color: c.textSoft, fontSize: 16 }, letra]}>{textosDeLaVoz(voz).cargando}</Text>
    </View>
  );
}

function Encabezado({ vista, lectura, voz }: { vista: VistaDelPeriodo; lectura: ReturnType<typeof useOchentaVeinte>; voz: VozDelOchentaVeinte }) {
  const { c, t } = useTheme();
  const textos = textosDeLaVoz(voz);
  const titulo = tituloDelPeriodo(vista.tipo, vista.numero);
  const rango = rangoDelPeriodo(vista.inicio, vista.fin);
  const letra = useLetraDePlan();
  const fuerte = useTituloDePlan();
  const FlechaDelPeriodo = useContext(EnPlan) ? FlechaDePlan : Flecha;
  return (
    <View style={estilos.encabezado}>
      <FlechaDelPeriodo icono="arrowLeft" etiqueta={textos.periodoAnterior} habilitada={lectura.puedeAnterior} onPress={lectura.anterior} />
      <View style={estilos.centro} accessible accessibilityLiveRegion="polite" accessibilityLabel={rango ? `${titulo}. ${rango}` : titulo}>
        <Text style={[t.cardTitle, { color: c.textStrong, textAlign: 'center', fontSize: 17 }, fuerte]}>{titulo}</Text>
        {rango ? <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 22, textAlign: 'center' }, letra]}>{rango}</Text> : null}
      </View>
      <FlechaDelPeriodo icono="arrow" etiqueta={textos.periodoSiguiente} habilitada={lectura.puedeSiguiente} onPress={lectura.siguiente} />
    </View>
  );
}

/** La flecha del mockup: cuadrada de 44 con esquinas redondas. */
function FlechaDePlan({ icono, etiqueta, habilitada, onPress }: React.ComponentProps<typeof Flecha>) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!habilitada}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: !habilitada }}
      hitSlop={2}
      style={({ pressed }) => [
        estilos.flechaDePlan,
        { borderColor: c.border, backgroundColor: pressed ? c.goldWash : c.cardBg, opacity: habilitada ? 1 : 0.35 },
      ]}
    >
      <Icon name={icono} size={20} color={c.goldInk} />
    </Pressable>
  );
}

function Fallo({ fallo, alReintentar, voz }: { fallo: FalloDelOchentaVeinte; alReintentar: () => void; voz: VozDelOchentaVeinte }) {
  const { c, t } = useTheme();
  const textos = textosDeLaVoz(voz);
  const letra = useLetraDePlan();
  const fuerte = useTituloDePlan();
  return (
    <View style={estilos.fallo}>
      <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }, letra]}>
        {fallo === 'sin_red' ? textos.noCargoSinRed : textos.noCargo}
      </Text>
      <Pressable
        onPress={alReintentar}
        accessibilityRole="button"
        accessibilityLabel="Reintentar"
        style={({ pressed }) => [estilos.reintentar, { borderColor: c.border, backgroundColor: pressed ? c.goldWash : 'transparent' }]}
      >
        <Text style={[t.body, { color: c.goldInk, fontSize: 16, fontFamily: fuentes.media }, fuerte]}>Reintentar</Text>
      </Pressable>
    </View>
  );
}

function Cuerpo({
  vista,
  alAgendar,
  voz,
  cifrasPropias,
}: {
  vista: VistaDelPeriodo;
  alAgendar?: () => void;
  voz: VozDelOchentaVeinte;
  cifrasPropias?: (vista: VistaDelPeriodo) => React.ReactNode;
}) {
  const { c, t } = useTheme();
  const iaAnalisis = useFuncionalidad(CLAVES.iaAnalisis);
  /* El análisis de la IA lo apaga Soporte TI aparte de SER; las cifras no dependen de eso. */
  const analisisDisponible = iaAnalisis.disponible;
  const enMantenimiento = analisisDisponible && !iaAnalisis.prendida && vista.estado !== 'EN_CURSO';
  const conTexto = vista.estado === 'LISTO' && vista.analisis !== null && !enMantenimiento && analisisDisponible;
  const aviso = enMantenimiento || !analisisDisponible ? null : avisoDelEstado(vista, voz);
  const letra = useLetraDePlan();

  return (
    <View style={estilos.cuerpo}>
      {hayCifras(vista.cifras) ? cifrasPropias ? cifrasPropias(vista) : <Cifras vista={vista} conListas={!conTexto} voz={voz} /> : <SinAcciones alAgendar={alAgendar} voz={voz} />}
      {enMantenimiento ? <AvisoDeMantenimiento aviso={iaAnalisis.aviso} /> : null}
      {aviso && hayCifras(vista.cifras) ? (
        <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }, letra]} accessibilityLiveRegion="polite">
          {aviso}
        </Text>
      ) : null}
      {conTexto && vista.analisis ? <Analisis vista={vista} voz={voz} /> : null}
    </View>
  );
}

function SinAcciones({ alAgendar, voz }: { alAgendar?: () => void; voz: VozDelOchentaVeinte }) {
  const { c, t } = useTheme();
  const letra = useLetraDePlan();
  const fuerte = useTituloDePlan();
  return (
    <View style={estilos.bloque}>
      <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }, letra]}>{textosDeLaVoz(voz).sinAcciones}</Text>
      {alAgendar ? (
        <Pressable
          onPress={alAgendar}
          accessibilityRole="button"
          accessibilityLabel={TEXTO_PARA_AGENDAR}
          style={({ pressed }) => [estilos.agendar, { borderColor: c.border, backgroundColor: pressed ? c.goldWash : 'transparent' }]}
        >
          <Text style={[t.body, { color: c.goldInk, fontSize: 16, fontFamily: fuentes.media }, fuerte]}>{TEXTO_PARA_AGENDAR}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Las cifras del periodo: lo cumplido, las dos reglas del 20 %, los ejes y —sin texto de la IA— los nombres de lo que movió y de lo que se fue. */
function Cifras({ vista, conListas, voz }: { vista: VistaDelPeriodo; conListas: boolean; voz: VozDelOchentaVeinte }) {
  const { c, t } = useTheme();
  const propia = voz === 'propia';
  const cifras = vista.cifras;
  const avance = lineaDeAvance(cifras, !vista.cerrado);
  const porVenir = lineaDeLasPorVenir(cifras, vista.tipo);
  const verdes = lineaDeLasVerdes(cifras);
  const veinte = lineaDelVeintePorCiento(cifras);
  const porcentaje = cifras.porcentajeCumplidas ?? 0;
  const codigo = vista.codigoRenaser ? lineaDelCodigoRenaser(vista.codigoRenaser) : null;

  return (
    <View style={estilos.bloque}>
      {avance ? (
        <>
          <Text style={[t.cardTitle, { color: c.textStrong, fontSize: 17 }]} accessibilityLabel={paraLeer(avance)}>
            {avance}
          </Text>
          <View style={[estilos.barra, { backgroundColor: c.divider }]} accessible={false}>
            <View style={[estilos.relleno, { backgroundColor: c.gold, width: `${Math.max(0, Math.min(100, porcentaje))}%` }]} />
          </View>
        </>
      ) : null}
      {verdes ? <Text style={[t.body, { color: c.text, fontSize: 16, lineHeight: 23 }]}>{verdes}</Text> : null}
      {veinte ? <Text style={[t.body, { color: c.text, fontSize: 16, lineHeight: 23 }]}>{veinte}</Text> : null}
      {porVenir ? <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }]}>{porVenir}</Text> : null}
      {cifras.porEje.length > 0 ? (
        <View style={estilos.lista}>
          {cifras.porEje.map(eje => (
            <Text key={eje.eje} style={[t.body, { color: c.text, fontSize: 16, lineHeight: 23 }]}>
              {lineaDeUnEje(eje)}
            </Text>
          ))}
        </View>
      ) : null}
      {vista.semanas.length > 0 ? (
        <View style={estilos.lista}>
          <Text style={[t.micro, estilos.rotulo, { color: c.micro, fontSize: 14 }]}>Semana a semana</Text>
          {vista.semanas.map(semana => (
            <Text key={semana.numero} style={[t.body, { color: c.text, fontSize: 16, lineHeight: 23 }]}>
              {lineaDeUnaSemana(semana)}
            </Text>
          ))}
        </View>
      ) : null}
      {conListas && cifras.lasQueMasMovieron.length > 0 ? (
        <Lista titulo={PARTES_DEL_ANALISIS.loQueMasMovio} lineas={cifras.lasQueMasMovieron.map(lineaDeUnaAccion)} />
      ) : null}
      {conListas && cifras.lasQueSeFueron.length > 0 ? (
        <Lista
          titulo={textosDeLaVoz(voz).loQueSeFue}
          lineas={cifras.lasQueSeFueron.map(lineaDeUnaAccion)}
          nota={
            cifras.cumplioLoQueMenosMovia
              ? propia
                ? 'Mientras tanto cumpliste cosas de menos impacto: pasa, y se puede retomar.'
                : 'Mientras tanto cumplió cosas de menos impacto: pasa, y se puede retomar.'
              : undefined
          }
        />
      ) : null}
      {codigo ? <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }]}>{codigo}</Text> : null}
    </View>
  );
}

function Lista({ titulo, lineas, nota }: { titulo: string; lineas: string[]; nota?: string }) {
  const { c, t } = useTheme();
  return (
    <View style={estilos.lista}>
      <Text style={[t.micro, estilos.rotulo, { color: c.micro, fontSize: 14 }]}>{titulo}</Text>
      {lineas.map(linea => (
        <Text key={linea} style={[t.body, { color: c.text, fontSize: 16, lineHeight: 23 }]}>
          {linea}
        </Text>
      ))}
      {nota ? <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }]}>{nota}</Text> : null}
    </View>
  );
}

/** Las cuatro partes del análisis, siempre en este orden, y de dónde viene. */
function Analisis({ vista, voz }: { vista: VistaDelPeriodo; voz: VozDelOchentaVeinte }) {
  const { c, t } = useTheme();
  const analisis = vista.analisis;
  if (!analisis) return null;
  const generado = fechaCorta(vista.generadoEn);
  const textos = textosDeLaVoz(voz);
  const letra = useLetraDePlan();
  const fuerte = useTituloDePlan();
  return (
    <View style={[estilos.analisis, { borderTopColor: c.divider }]}>
      <Parte titulo={PARTES_DEL_ANALISIS.loQueMasMovio} texto={analisis.loQueMasMovio} />
      <Parte titulo={textos.loQueSeFue} texto={analisis.loQueSeTeFue} />
      <Parte titulo={textos.comoEstuvo} texto={analisis.comoEstuviste} />
      <View style={estilos.parte}>
        <Text accessibilityRole="header" style={[t.cardTitle, { color: c.textStrong, fontSize: 17 }, fuerte]}>
          {tituloDeLosPasos(vista.tipo)}
        </Text>
        {analisis.proximosPasos.map(paso => (
          <Text key={paso} style={[t.body, { color: c.text, fontSize: 16, lineHeight: 24 }, letra]}>
            {`• ${paso}`}
          </Text>
        ))}
      </View>
      <Text style={[t.small, { color: c.textSoft, fontSize: 14 }, letra]}>
        {textos.pie(generado)}
      </Text>
    </View>
  );
}

function Parte({ titulo, texto }: { titulo: string; texto: string }) {
  const { c, t } = useTheme();
  const letra = useLetraDePlan();
  const fuerte = useTituloDePlan();
  return (
    <View style={estilos.parte}>
      <Text accessibilityRole="header" style={[t.cardTitle, { color: c.textStrong, fontSize: 17 }, fuerte]}>
        {titulo}
      </Text>
      <Text style={[t.body, { color: c.text, fontSize: 16, lineHeight: 24 }, letra]}>{texto}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  columna: { gap: 14 },
  flechaDePlan: { width: 44, height: 44, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '100%' },
  centro: { flex: 1, minWidth: 0, alignItems: 'center', gap: 2 },
  cuerpo: { gap: 14 },
  bloque: { gap: 8 },
  lista: { gap: 4, marginTop: 4 },
  rotulo: { letterSpacing: 0, fontFamily: fuentes.negrita, marginTop: 6 },
  barra: { height: 8, borderRadius: 4, overflow: 'hidden' },
  relleno: { height: '100%', borderRadius: 4 },
  analisis: { gap: 14, borderTopWidth: 1, paddingTop: 14 },
  parte: { gap: 4 },
  cargando: { minHeight: 120, justifyContent: 'center', alignItems: 'center' },
  fallo: { gap: 12, alignItems: 'flex-start' },
  reintentar: { justifyContent: 'center', minHeight: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1 },
  agendar: { justifyContent: 'center', minHeight: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, alignSelf: 'flex-start' },
});
