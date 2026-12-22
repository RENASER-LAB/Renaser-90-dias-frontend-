import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { GoldButton } from '../../../components/GoldButton';
import { RuedaHoraPicker } from '../../habits/components/RuedaHoraPicker';
import { useTheme } from '../../../theme/ThemeContext';
import type { useRocasSemanales } from '../hooks/useRocasSemanales';
import type { EjeObjetivo, ItemPlanDiario, RocaDiariaApi } from '../types/objetivos.types';
import { TEXTO_SE_GUARDARA } from '../utils/accionEnEspera';
import { conAccionPropia, opcionesDelEje, recortadasAlTope, sugeridasDelEje, type AccionOfrecida, type SugerenciaDeAccion } from '../utils/accionesPropias';
import { EJES, ETIQUETA_EJE } from '../types/objetivos.types';
import { DiasDeLaAgenda } from './hojas/DiasDeLaAgenda';
import { letra } from './hojas/estiloDeHoja';
import { RangoDeFechas } from './hojas/PiezasDeHoja';
import { rangoDeFechas } from '../utils/mesDelPrograma';
import { iconoDelEje } from '../utils/iconoDelEje';
import { tituloDelDia } from '../../training/utils/semanaDeTraining';
import { DIAS_DEL_PLAN, fechasIsoDeLaSemana, type DiaDelPlan } from '../../habits/utils/semanaDelPlan';
import { diaAgendable, diaInicialDelPlanificador, textoCortoDeLaFilaDeDias } from '../utils/ventanasDePlanificacion';
import { diaYNumero } from '../../eventos/utils/textosDeFecha';
import { lineaDelEje } from '../utils/lineaDelEjeAlAgendar';
import { posicionarPorEje } from '../hooks/useRocasDiarias';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { tacto } from '../../../utils/tacto';

/**
 * Elegir qué acciones críticas van hoy, y a qué hora.
 *
 * **De dónde salen las acciones.** La persona las escribe acá (hasta tres por eje) y, si completó su diagnóstico, en el eje de su
 * prioridad principal se le ofrece su «primera acción» como **sugerida**: no se agenda sola, se elige tocándola (spec 026; antes
 * se ofrecían las acciones del Mapa, que se retiró). Esta pantalla decide **cuáles caen en el día elegido y cuándo**.
 *
 * **Por qué máximo tres por eje.** Es el tope del backend, y también la idea: el orden en que se
 * eligen define el color (1ª VERDE, 2ª AMARILLA, 3ª ROJA), y hasta completar la VERDE de un eje las
 * otras dos de ese eje llegan bloqueadas. No es un cupo arbitrario: es Pareto puesto en la agenda.
 *
 * La hora es **opcional**. El programa dio libertad total de horario —hay gente que trabaja de
 * noche y de madrugada—, y una acción sin hora es igual de válida que una agendada.
 *
 * **La rueda va adentro de este modal, no en uno propio.** Un `<Modal>` dentro de otro es la única
 * forma de modal que este repo no usa en ningún lado, y en iOS dos modales encimados se pelean por
 * la pantalla. Elegir la hora reemplaza el contenido: un paso por vez, que además es justo lo que
 * conviene con la audiencia de 50-60 años.
 */

const MAXIMO_POR_EJE = 3;

/** Hasta tres pasos por objetivo del día. Mismo tope que el backend (`AccionDiaria.MAXIMO`). */
const MAXIMO_PASOS = 3;

interface AccionElegida {
  eje: EjeObjetivo;
  titulo: string;
  /** `HH:mm`, o vacío si la persona no le puso hora. */
  hora: string;
  /**
   * Los pasos con los que se logra ese objetivo del día. **Arranca vacío y es opcional.**
   *
   * Un objetivo puede ser una sola cosa que no necesita desglose ("pesarme en ayunas"), y obligar a
   * escribir tres es lo que llevaba a rellenar por rellenar — el motivo por el que dejaron de ser
   * obligatorias al bajar del nivel semanal al diario (V61).
   */
  pasos: string[];
}

interface AgendarAccionesModalProps {
  visible: boolean;
  semanal: ReturnType<typeof useRocasSemanales>;
  /**
   * `YYYY-MM-DD` que se va a mandar. Sale del reloj del dispositivo, que es lo único que hay, y
   * **puede no coincidir con el día del participante**: el servidor decide en qué día cae.
   */
  /**
   * La fecha que se propone al abrir. Deja de ser el destino fijo: la persona elige el día en la
   * fila de arriba y puede agendar cualquier día que quede de la semana.
   */
  fecha: string;
  /** La primera acción de su diagnóstico, ofrecida en el eje de su prioridad principal. `null` = no hay sugerencia. */
  sugerida?: SugerenciaDeAccion | null;
  guardando: boolean;
  onGuardar: (items: ItemPlanDiario[], fecha: string) => void;
  onCerrar: () => void;
  /**
   * Spec 048 (#183): las acciones agendadas sin señal que todavía no llegaron al servidor (`pendienteDeEnvio`). Las del día elegido
   * cuentan para el tope de tres por eje, se ven en la hoja con «Se guardará al volver la señal» y no se vuelven a ofrecer; al guardar
   * viajan con las nuevas, porque agendar un día lo reemplaza (E-208) y sin ellas el plan nuevo las borraría.
   */
  enEspera?: readonly RocaDiariaApi[];
  /** Al abrir, el día (`yyyy-MM-dd`) en que se abre la hoja: el de la acción que se tocó en Plan. Sin él, el último que estaba. */
  abrirEnFecha?: string | null;
  /**
   * Spec 048 (#185): las acciones que el SERVIDOR ya tiene en los días que todavía no empezaron (`agendadasDeDiasQueVienen`). Agendar un
   * día reemplaza el plan entero del servidor (E-208), así que las del día elegido se ven en la hoja, cuentan para el tope de tres por
   * eje, se pueden quitar (explícitamente) y, al guardar, viajan con lo nuevo: sin eso agendar de nuevo las borraba en silencio.
   * El día en curso no entra: el servidor no deja rehacerlo (409) y se queda como estaba.
   */
  delServidor?: readonly RocaDiariaApi[];
  /** Spec 048 (#185): lo que ya hay agendado no se pudo leer. Agendar así podría borrarlo, así que no se deja hasta volver a leerlo. */
  sinLeerLaSemana?: boolean;
  onVolverALeer?: () => void;
  /** El eje que se mira en Plan: su sección abre desplegada. Sin él, el de la sugerencia o el primero con semana. */
  ejeInicial?: EjeObjetivo | null;
  /** Todas las acciones que Plan ya leyó: de ellas salen los puntos de la semana. Sin ellas, las agendadas y las que esperan señal. */
  accionesDeLaSemana?: readonly RocaDiariaApi[];
  /** El acceso a los recordatorios, bajo el botón. Lo pone quien tiene la sesión. */
  recordatorios?: React.ReactNode;
}

export function AgendarAccionesModal({
  visible,
  semanal,
  fecha,
  sugerida = null,
  guardando,
  onGuardar,
  onCerrar,
  enEspera,
  abrirEnFecha = null,
  delServidor,
  sinLeerLaSemana = false,
  onVolverALeer,
  ejeInicial = null,
  accionesDeLaSemana,
  recordatorios = null,
}: AgendarAccionesModalProps) {
  const { c } = useTheme();
  /* Los ejes que la persona desplegó (`true`) o plegó (`false`) en esta apertura; los demás siguen lo de por defecto. */
  const [plegados, setPlegados] = useState<Partial<Record<EjeObjetivo, boolean>>>({});
  const [elegidas, setElegidas] = useState<AccionElegida[]>([]);
  const [eligiendoHoraDe, setEligiendoHoraDe] = useState<string | null>(null);
  /** Las acciones cuyos pasos están abiertos (por defecto, ninguna: la hora y los pasos se abren solo si se piden). */
  const [pasosAbiertos, setPasosAbiertos] = useState<string[]>([]);
  /**
   * El día que se está agendando. Arranca en el que propone el servidor de reglas (`fecha`), o sea
   * hoy antes de las 18:00 y mañana después; el domingo, en el lunes (`diaInicialDelPlanificador`).
   */
  const [diaElegido, setDiaElegido] = useState<DiaDelPlan>(() => diaInicialDelPlanificador(fecha));
  const fechasIso = fechasIsoDeLaSemana();
  const fechaAGuardar = fechasIso[diaElegido] ?? fecha;
  /* Spec 048 (#183): tocar una acción de otro día abre la hoja en ese día, donde se ve lo que espera. */
  useEffect(() => {
    if (!visible || !abrirEnFecha) return;
    const dia = DIAS_DEL_PLAN.find(d => fechasIsoDeLaSemana()[d] === abrirEnFecha);
    if (dia) setDiaElegido(dia);
  }, [visible, abrirEnFecha]);
  /** Lo que ya espera señal en el día que se está viendo, y por eje: cuenta para el tope y se ve (#183). */
  const enEsperaDelDia = useMemo(
    () => (enEspera ?? []).filter(a => a.pendienteDeEnvio === true && a.fecha === fechaAGuardar),
    [enEspera, fechaAGuardar]
  );
  const enEsperaDe = (eje: EjeObjetivo) => enEsperaDelDia.filter(a => a.eje === eje);
  /**
   * Spec 048 (#185): lo que el servidor ya tiene en el día que se está viendo, en su orden (la posición decide el color). La persona
   * puede quitar una (`quitadas`: sus `id`); no se borra nada del servidor hasta guardar, y «Deshacer» la devuelve.
   */
  const delServidorDelDia = useMemo(
    () =>
      (delServidor ?? [])
        .filter(a => a.pendienteDeEnvio !== true && a.fecha === fechaAGuardar)
        .sort((a, b) => a.posicion - b.posicion),
    [delServidor, fechaAGuardar]
  );
  const [quitadas, setQuitadas] = useState<string[]>([]);
  const estaQuitada = (a: RocaDiariaApi) => quitadas.includes(a.id);
  const delServidorDe = (eje: EjeObjetivo) => delServidorDelDia.filter(a => a.eje === eje);
  /** Las que siguen: lo que el servidor tiene y la persona no quitó. Cuentan para el tope y viajan al guardar. */
  const dejadasDe = (eje: EjeObjetivo) => delServidorDe(eje).filter(a => !estaQuitada(a));
  const dejadasDelDia = delServidorDelDia.filter(a => !estaQuitada(a));
  const quitadasDelDia = delServidorDelDia.length - dejadasDelDia.length;
  // Lo que marca la rueda antes de confirmar. Vive acá y no en la rueda porque `RuedaHoraPicker`
  // avisa por `onCambiar` y no guarda nada: es un selector, no un formulario.
  const [horaEnCurso, setHoraEnCurso] = useState({ hora: 6, minuto: 0 });

  /**
   * Al abrir no viene nada marcado: la sugerida del diagnóstico se ofrece pero no se agenda sola, se elige tocándola.
   * Cada vez que la hoja se abre arranca limpia: también sin la rueda de hora de la vez anterior (#261). Cerrar con la ✕ estando en
   * «Elegir hora» no pasa por «Listo» ni «Cancelar», así que `eligiendoHoraDe` seguía apuntando a una acción que ya no está elegida y la
   * hoja reabría en «Elegir hora» con su nombre.
   */
  useEffect(() => {
    if (!visible) return;
    setElegidas([]);
    setPlegados({});
    setQuitadas([]);
    setPasosAbiertos([]);
    setEligiendoHoraDe(null);
    setHoraEnCurso({ hora: 6, minuto: 0 });
  }, [visible]);

  /**
   * Lo que se puede agendar, por eje: el objetivo de la semana y las acciones entre las que elegir.
   *
   * > **Corregido el 2026-09-22.** Las acciones salían de `roca.accionesCriticas`, las tres que se
   * > escribían el domingo. Pasaron al objetivo diario (V61), así que una semana nueva llega **sin
   * > ninguna**.
   * > **Corregido 2026-10-31 (spec 026).** Ya no hay acciones del Mapa que ofrecer: en el eje de la prioridad principal sale la
   * > «primera acción» del diagnóstico, como sugerida; en los demás, lo que la persona escriba a mano.
   */
  const disponibles = useMemo(
    () =>
      EJES.map(eje => ({ eje, roca: semanal.deEje(eje), acciones: aElegirDe(eje) }))
        .filter(
          /*
           * > **Corregido el 2026-09-23.** Pedía además `acciones.length > 0`, así que un eje sin
           * > acciones escritas en el Mapa no aparecía y no había forma de agendarle nada. Desde
           * > que se pueden escribir acciones propias eso deja de tener sentido: alcanza con tener
           * > objetivo de la semana en ese eje.
           */
          (x): x is { eje: EjeObjetivo; roca: NonNullable<typeof x.roca>; acciones: AccionOfrecida[] } =>
            x.roca !== null
        ),
    [semanal, sugerida]
  );

  /** Lo que se sugiere de ese eje: la primera acción del diagnóstico, solo en el eje de la prioridad principal. */
  function aElegirDe(eje: EjeObjetivo): AccionOfrecida[] {
    return sugeridasDelEje(eje, sugerida);
  }

  /** Lo que se está escribiendo a mano en cada eje, antes de agregarlo. */
  const [escribiendo, setEscribiendo] = useState<Partial<Record<EjeObjetivo, string>>>({});

  /** Lo sugerido más lo escrito a mano. Las reglas y sus pruebas viven en `utils/accionesPropias`. */
  const opcionesDe = (eje: EjeObjetivo, sugeridas: AccionOfrecida[]): AccionOfrecida[] => {
    // Lo que el día ya tiene (esperando señal o en el servidor, también lo que se quitó y puede deshacerse) no se vuelve a ofrecer.
    const yaEstan = new Set([...enEsperaDe(eje), ...delServidorDe(eje)].map(a => a.titulo.trim()));
    return opcionesDelEje(eje, sugeridas, elegidas).filter(o => !yaEstan.has(o.texto.trim()));
  };

  /**
   * Agrega una acción escrita a mano. Si no corresponde —vacía, repetida, o el eje ya llegó a
   * tres— no pasa nada: no hay error que mostrar porque no hubo un intento fallido, hubo un campo
   * sin completar.
   */
  const agregarPropia = (eje: EjeObjetivo) => {
    const conLaNueva = conAccionPropia(
      elegidas,
      eje,
      escribiendo[eje] ?? '',
      MAXIMO_POR_EJE,
      [...enEsperaDe(eje), ...dejadasDe(eje)].map(a => a.titulo)
    );
    if (conLaNueva === null) return;
    setElegidas(conLaNueva);
    setEscribiendo(previo => ({ ...previo, [eje]: '' }));
  };

  const indiceDe = (eje: EjeObjetivo, titulo: string) =>
    elegidas.findIndex(e => e.eje === eje && e.titulo === titulo);

  /**
   * Las del eje: las que ya esperan señal ese día (#183), las que el servidor ya tiene y siguen (#185) y las que se están eligiendo.
   * El tope de tres es de todas juntas.
   */
  const cuantasDe = (eje: EjeObjetivo) => enEsperaDe(eje).length + dejadasDe(eje).length + elegidas.filter(e => e.eje === eje).length;

  const alternar = (eje: EjeObjetivo, titulo: string) => {
    const indice = indiceDe(eje, titulo);
    if (indice >= 0) {
      setElegidas(previas => previas.filter((_, i) => i !== indice));
      return;
    }
    if (cuantasDe(eje) >= MAXIMO_POR_EJE) return;
    setElegidas(previas => [...previas, { eje, titulo, hora: '', pasos: [] }]);
  };

  /** Agrega un campo de paso vacío a ese objetivo, hasta el tope. */
  const agregarPaso = (clave: string) => {
    setElegidas(previas =>
      previas.map(e =>
        `${e.eje}|${e.titulo}` === clave && e.pasos.length < MAXIMO_PASOS
          ? { ...e, pasos: [...e.pasos, ''] }
          : e
      )
    );
  };

  /** «Pasos»: abre o cierra los campos; al abrir una acción sin pasos, ya trae el primero listo para escribir. */
  const alternarPasos = (clave: string, cuantos: number) => {
    if (pasosAbiertos.includes(clave)) {
      setPasosAbiertos(previas => previas.filter(k => k !== clave));
      return;
    }
    setPasosAbiertos(previas => [...previas, clave]);
    if (cuantos === 0) agregarPaso(clave);
  };

  const cambiarPaso = (clave: string, indice: number, texto: string) => {
    setElegidas(previas =>
      previas.map(e => {
        if (`${e.eje}|${e.titulo}` !== clave) return e;
        const pasos = [...e.pasos];
        pasos[indice] = texto;
        return { ...e, pasos };
      })
    );
  };

  const abrirRueda = (clave: string, horaActual: string) => {
    // `''.split(':')` da `['']` y `Number('')` es 0, no NaN: sin este corte la rueda abría en 00:00
    // para una acción sin hora en vez de en un horario razonable. Se vio probando en el desplegado.
    const [h, m] = horaActual ? horaActual.split(':').map(Number) : [NaN, NaN];
    setHoraEnCurso({
      hora: Number.isFinite(h) ? h : 6,
      // Los pasos de la rueda son de 5 minutos: se redondea al más cercano para no arrancar en un
      // valor que la rueda no puede representar.
      minuto: Number.isFinite(m) ? (Math.round(m / 5) * 5) % 60 : 0,
    });
    setEligiendoHoraDe(clave);
  };

  const confirmarHora = () => {
    const texto = `${String(horaEnCurso.hora).padStart(2, '0')}:${String(horaEnCurso.minuto).padStart(2, '0')}`;
    setElegidas(previas =>
      previas.map(e => (`${e.eje}|${e.titulo}` === eligiendoHoraDe ? { ...e, hora: texto } : e))
    );
    setEligiendoHoraDe(null);
  };

  const quitarHora = () => {
    setElegidas(previas => previas.map(e => (`${e.eje}|${e.titulo}` === eligiendoHoraDe ? { ...e, hora: '' } : e)));
    setEligiendoHoraDe(null);
  };

  /** Con cuántas acciones queda el día al guardar: las que ya tenía y siguen, las que esperan señal y las nuevas. */
  const accionesDelDiaAlGuardar = dejadasDelDia.length + enEsperaDelDia.length + elegidas.length;
  const hayCambios = elegidas.length > 0 || quitadasDelDia > 0;
  /** El servidor no acepta un día sin acciones (`rocas` no puede ir vacía): quitar todas solo sirve si se agrega otra. */
  const sinNingunaAccion = hayCambios && accionesDelDiaAlGuardar === 0;
  const puedeGuardar = hayCambios && !sinNingunaAccion && !guardando && !sinLeerLaSemana;

  const guardar = () => {
    onGuardar(
      posicionarPorEje([
        // Primero lo que el día ya tenía (conserva sus posiciones) y después lo nuevo: el plan del día viaja entero (#183, #185).
        // Agendar un día lo reemplaza en el servidor (E-208): lo que no viaja se borra, y solo se quita lo que la persona quitó.
        ...[...dejadasDelDia, ...enEsperaDelDia].map(comoItemDelPlan),
        ...elegidas.map(e => ({
          eje: e.eje,
          titulo: e.titulo,
          // El backend guarda `LocalTime`; sin segundos lo parsea igual. Sin hora va ausente, no "".
          horaInicio: e.hora || undefined,
          /* Los pasos en blanco se saltean acá y no en el servidor: un campo vacío es "no escribí
             nada", no "un paso sin texto" — que el dominio rechazaría con un 400. */
          acciones: e.pasos.map(p => p.trim()).filter(p => p !== ''),
        })),
      ]),
      fechaAGuardar
    );
  };

  /** Cambiar de día en la fila: un «tic» cuando de verdad cambia. */
  const elegirDia = (dia: DiaDelPlan) => {
    if (dia !== diaElegido) {
      tacto.seleccion();
      // Lo que se quitó era de otro día y no se guardó: cada día vuelve a verse como lo tiene el servidor (#185).
      setQuitadas([]);
      // Lo elegido sigue yendo al día nuevo, pero sin pasarse de tres por eje con lo que ese día ya tiene.
      const fechaNueva = fechasIso[dia] ?? fecha;
      setElegidas(previas => recortadasAlTope(previas, eje => yaTieneEseDia(fechaNueva, eje), MAXIMO_POR_EJE));
    }
    setDiaElegido(dia);
  };

  /** Cuántas del eje tiene ese día ya (esperando señal o en el servidor), sin contar lo que se quitó ni lo que se está eligiendo. */
  const yaTieneEseDia = (fechaIso: string, eje: EjeObjetivo) =>
    (enEspera ?? []).filter(a => a.pendienteDeEnvio === true && a.fecha === fechaIso && a.eje === eje).length +
    (delServidor ?? []).filter(a => a.pendienteDeEnvio !== true && a.fecha === fechaIso && a.eje === eje).length;

  /* La sección que abre desplegada: la del eje que se mira en Plan, la de la sugerencia o la primera con semana. */
  const abiertoAlEntrar =
    disponibles.find(d => d.eje === ejeInicial)?.eje ?? disponibles.find(d => d.eje === sugerida?.eje)?.eje ?? disponibles[0]?.eje;

  /*
   * Hoja desde abajo (2026-10-05) en vez de la ventana centrada, con el mismo contenido. La ✕ (y
   * arrastrar, tocar el fondo o atrás) cierra la hoja entera; para salir de la rueda sin elegir hora
   * está «Cancelar», abajo. `grande` porque es la lista más larga de Plan.
   */
  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={onCerrar}
      titulo={eligiendoHoraDe ? 'Elegir hora' : 'Mi agenda'}
      subtitulo={eligiendoHoraDe ? eligiendoHoraDe.split('|')[1] : 'Elige el día y las acciones.'}
      tamano="completa"
      redondeada
      pie={
        eligiendoHoraDe ? (
          <View style={{ gap: 4 }}>
            <GoldButton label="Listo" onPress={confirmarHora} textStyle={letra.boton} />
            <Presionable onPress={() => setEligiendoHoraDe(null)} accessibilityRole="button" style={estilos.enlacePie}>
              <Text style={[letra.detalle, { color: c.textSoft }]}>Cancelar</Text>
            </Presionable>
          </View>
        ) : (
          <View style={{ gap: 6 }}>
            <GoldButton
              label={guardando ? 'Agendando…' : elegidas.length === 0 && quitadasDelDia > 0 ? 'Guardar cambios' : `Guardar el día ${elegidas.length > 0 ? `(${elegidas.length})` : ''}`.trim()}
              onPress={guardar}
              disabled={!puedeGuardar}
              icon="check"
              textStyle={letra.boton}
            />
            {/* Se muestra la fecha exacta que se va a mandar, en vez de decir "hoy": el
                dispositivo puede estar en otro día que el participante. */}
            <Text style={[letra.detalle, { color: c.textSoft, textAlign: 'center' }]}>
              Se agenda para el {diaYNumero(fechaAGuardar)}
            </Text>
            {sinNingunaAccion && (
              <Text style={[letra.detalle, { color: c.textSoft, textAlign: 'center' }]}>
                Un día tiene que quedar con al menos una acción: agrega otra o deshaz el cambio.
              </Text>
            )}
            {recordatorios}
          </View>
        )
      }
    >
      {eligiendoHoraDe ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 14 }}>
          <Text style={[letra.cifra, { color: c.textStrong, textAlign: 'center' }]}>
            {String(horaEnCurso.hora).padStart(2, '0')}:{String(horaEnCurso.minuto).padStart(2, '0')}
          </Text>
          <RuedaHoraPicker
            horaInicial={horaEnCurso.hora}
            minutoInicial={horaEnCurso.minuto}
            onCambiar={(hora, minuto) => setHoraEnCurso({ hora, minuto })}
          />
          <Pressable onPress={quitarHora} style={[estilos.botonHora, { borderColor: c.border, marginLeft: 0 }]}>
            <Text style={[letra.texto, { color: c.textSoft }]}>Dejarla sin hora</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={estilos.cuerpo} keyboardShouldPersistTaps="handled">
          {/* QUÉ DÍA. Hoy SÍ se agenda mientras la ventana nocturna no haya abierto (`diaAgendable`); lo demás lleva candado. */}
          <View style={{ gap: 8 }}>
            <RangoDeFechas texto={rangoDeFechas({ desde: aFecha(fechasIso.LUN), hasta: aFecha(fechasIso.DOM) })} />
            <DiasDeLaAgenda
              elegido={diaElegido}
              planificable={dia => diaAgendable(dia)}
              onAlternarDia={elegirDia}
              acciones={accionesDeLaSemana ?? [...(delServidor ?? []), ...(enEspera ?? [])]}
            />
            <Text style={[letra.detalle, { color: c.textSoft }]}>{textoCortoDeLaFilaDeDias()}</Text>
          </View>
          <Text style={[letra.grande, { color: c.textStrong }]}>{tituloDelDia(fechaAGuardar)}</Text>

          {/* Spec 048 (#185): sin saber lo que cada día ya tiene, agendar lo podría borrar (E-208): no se deja hasta volver a leerlo. */}
          {sinLeerLaSemana && (
            <View style={{ gap: 6 }}>
              <Text style={[letra.detalle, { color: c.textSoft }]}>
                No pudimos leer lo que ya tienes agendado esta semana. Si agendas ahora, podrías borrarlo.
              </Text>
              {onVolverALeer && (
                <Pressable onPress={onVolverALeer} accessibilityRole="button" style={estilos.accionDeFila}>
                  <Text style={[letra.fila, { color: c.goldInk }]}>Volver a leer</Text>
                </Pressable>
              )}
            </View>
          )}

          {disponibles.map(({ eje, roca, acciones }) => {
            /* Lo que el día ya tiene (#183, #185) se ve sin tener que abrir nada. */
            const porDefecto = eje === abiertoAlEntrar || enEsperaDe(eje).length + delServidorDe(eje).length > 0;
            const abierto = plegados[eje] ?? porDefecto;
            const cuantas = cuantasDe(eje);
            return (
            <View key={eje} style={[estilos.seccion, { borderBottomColor: c.divider }]}>
              <Presionable
                onPress={() => setPlegados(previos => ({ ...previos, [eje]: !abierto }))}
                accessibilityRole="button"
                accessibilityState={{ expanded: abierto }}
                accessibilityLabel={`${ETIQUETA_EJE[eje]}, ${cuantas} de ${MAXIMO_POR_EJE} acciones`}
                style={estilos.cabeceraDelEje}
              >
                <Icon name={iconoDelEje(eje)} size={TAMANO_ICONO.normal} color={abierto ? c.goldInk : c.textSoft} />
                <Text style={[letra.fila, { flex: 1, color: abierto ? c.goldInk : c.textStrong }]}>
                  {ETIQUETA_EJE[eje]}  ·  {cuantas}/{MAXIMO_POR_EJE}
                </Text>
                <View style={{ transform: [{ rotate: abierto ? '-90deg' : '90deg' }] }}>
                  <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.textSoft} />
                </View>
              </Presionable>
              {abierto ? (
              <>
              <Text style={[letra.detalle, { color: c.textSoft }]}>
                {lineaDelEje({ titulo: roca.titulo, acciones: cuantasDe(eje), topeAlcanzado: cuantasDe(eje) >= MAXIMO_POR_EJE })}
              </Text>
              {/* Spec 048 (#185): lo que el servidor ya tiene en este día. Cuenta para las tres, la persona lo puede quitar (y deshacer) y,
                  si lo deja, viaja al guardar. */}
              {delServidorDe(eje).map(agendada => {
                const quitada = estaQuitada(agendada);
                const hora = agendada.horaInicio ? agendada.horaInicio.slice(0, 5) : null;
                const estado = quitada ? 'Se quitará al guardar' : hora ? `A las ${hora} · Ya agendada` : 'Ya agendada';
                return (
                  <View
                    key={agendada.id}
                    style={[
                      estilos.opcion,
                      { borderColor: c.border, backgroundColor: c.cardBgAlt, opacity: quitada ? 0.6 : 1, paddingVertical: 6 },
                    ]}
                  >
                    <View style={[estilos.casilla, { borderColor: quitada ? c.border : c.gold, backgroundColor: quitada ? 'transparent' : c.gold }]}>
                      {!quitada && <Icon name="check" size={TAMANO_ICONO.chico} color={c.onGold} />}
                    </View>
                    <View style={{ flex: 1, paddingVertical: 8 }}>
                      <Text
                        style={[
                          letra.texto,
                          { color: c.textStrong },
                          quitada && { textDecorationLine: 'line-through' },
                        ]}
                      >
                        {agendada.titulo}
                      </Text>
                      <Text style={[letra.detalle, { color: c.textSoft, marginTop: 2 }]}>{estado}</Text>
                    </View>
                    <Pressable
                      onPress={() =>
                        setQuitadas(previas => (quitada ? previas.filter(id => id !== agendada.id) : [...previas, agendada.id]))
                      }
                      // Devolverla no puede pasar de tres por eje: si ya se llenó el lugar que dejó, primero hay que quitar otra.
                      disabled={quitada && cuantasDe(eje) >= MAXIMO_POR_EJE}
                      accessibilityRole="button"
                      accessibilityLabel={quitada ? `Deshacer: mantener ${agendada.titulo}` : `Quitar ${agendada.titulo} de ese día`}
                      style={[estilos.accionDeFila, { opacity: quitada && cuantasDe(eje) >= MAXIMO_POR_EJE ? 0.45 : 1 }]}
                    >
                      <Text style={[letra.fila, { color: c.goldInk }]}>
                        {quitada ? 'Deshacer' : 'Quitar'}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
              {/* Spec 048 (#183): lo que ya se agendó sin señal para este día. Cuenta para las tres y no se puede quitar hasta que llegue. */}
              {enEsperaDe(eje).map(esperando => {
                const hora = esperando.horaInicio ? esperando.horaInicio.slice(0, 5) : null;
                return (
                  <View
                    key={esperando.id}
                    accessible
                    accessibilityLabel={`${esperando.titulo}${hora ? `, a las ${hora}` : ''}, ${TEXTO_SE_GUARDARA}`}
                    style={[estilos.opcion, { borderColor: c.border, backgroundColor: c.cardBgAlt }]}
                  >
                    <Icon name="hourglass" size={TAMANO_ICONO.normal} color={c.goldInk} />
                    <View style={{ flex: 1 }}>
                      <Text style={[letra.texto, { color: c.textStrong }]}>{esperando.titulo}</Text>
                      <Text style={[letra.detalle, { color: c.textSoft, marginTop: 2 }]}>
                        {hora ? `A las ${hora} · ${TEXTO_SE_GUARDARA}` : TEXTO_SE_GUARDARA}
                      </Text>
                    </View>
                  </View>
                );
              })}
              {opcionesDe(eje, acciones).map(accion => {
                const indice = indiceDe(eje, accion.texto);
                const elegida = indice >= 0;
                const clave = `${eje}|${accion.texto}`;
                const hora = elegida ? elegidas[indice].hora : '';
                const pasos = elegida ? elegidas[indice].pasos : [];
                const tope = !elegida && cuantasDe(eje) >= MAXIMO_POR_EJE;
                return (
                  <View key={accion.texto} style={{ gap: 6 }}>
                    <Pressable
                      onPress={() => alternar(eje, accion.texto)}
                      disabled={tope}
                      style={[
                        estilos.opcion,
                        {
                          borderColor: elegida ? c.gold : c.border,
                          backgroundColor: elegida ? c.cardBgAlt : c.cardBg,
                          opacity: tope ? 0.45 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          estilos.casilla,
                          { borderColor: elegida ? c.gold : c.border, backgroundColor: elegida ? c.gold : 'transparent' },
                        ]}
                      >
                        {elegida && <Icon name="check" size={TAMANO_ICONO.chico} color={c.onGold} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[letra.texto, { color: c.textStrong }]}>
                          {accion.texto}
                        </Text>
                        {/* La que sugiere su diagnóstico: se dice de dónde viene, con texto (no solo color). */}
                        {accion.sugerida && (
                          <Text style={[letra.detalle, { color: c.goldInk, marginTop: 2 }]}>
                            Sugerida por tu diagnóstico
                          </Text>
                        )}
                      </View>
                    </Pressable>
                    {/* Hora y pasos son opcionales: a la vista quedan dos opciones compactas, y los campos se abren solo si se piden. */}
                    {elegida && (
                      <View style={estilos.opcionesDeLaAccion}>
                        <Presionable
                          onPress={() => abrirRueda(clave, hora)}
                          accessibilityRole="button"
                          accessibilityLabel={hora ? `Hora: ${hora}` : 'Hora'}
                          style={[estilos.chipDeOpcion, { borderColor: hora ? c.gold : c.border, backgroundColor: c.cardBgAlt }]}
                        >
                          <Icon name="clock" size={TAMANO_ICONO.chico} color={hora ? c.goldInk : c.textSoft} />
                          <Text style={[letra.fila, { color: hora ? c.goldInk : c.textSoft }]}>{hora ? `Hora · ${hora}` : 'Hora'}</Text>
                        </Presionable>
                        <Presionable
                          onPress={() => alternarPasos(clave, pasos.length)}
                          accessibilityRole="button"
                          accessibilityState={{ expanded: pasosAbiertos.includes(clave) }}
                          accessibilityLabel={pasos.length > 0 ? `Pasos: ${pasos.length}` : 'Pasos'}
                          style={[estilos.chipDeOpcion, { borderColor: pasos.length > 0 ? c.gold : c.border, backgroundColor: c.cardBgAlt }]}
                        >
                          <Icon name="listChecks" size={TAMANO_ICONO.chico} color={pasos.length > 0 ? c.goldInk : c.textSoft} />
                          <Text style={[letra.fila, { color: pasos.length > 0 ? c.goldInk : c.textSoft }]}>
                            {pasos.length > 0 ? `Pasos · ${pasos.length}` : 'Pasos'}
                          </Text>
                        </Presionable>
                      </View>
                    )}

                    {/* LOS PASOS (V61): aparecen solo si la persona toca «Pasos»; cada toque agrega uno, hasta tres. Un objetivo del
                        día puede ser una sola cosa que no necesita desglose: tres campos vacíos se leen como una obligación. */}
                    {elegida && pasosAbiertos.includes(clave) && (
                      <View style={{ gap: 6, marginLeft: 38 }}>
                        {pasos.map((paso, indice) => (
                          <TextInput
                            key={indice}
                            value={paso}
                            onChangeText={texto => cambiarPaso(clave, indice, texto)}
                            placeholder={`Paso ${indice + 1}`}
                            placeholderTextColor={c.chevron}
                            style={[
                              estilos.paso,
                              { borderColor: c.border, backgroundColor: c.cardBg, color: c.textStrong },
                            ]}
                          />
                        ))}
                        {pasos.length < MAXIMO_PASOS && (
                          <Pressable onPress={() => agregarPaso(clave)} style={estilos.accionDeFila}>
                            <Text style={[letra.fila, { color: c.goldInk }]}>
                              {pasos.length === 0 ? '+ Agregar un paso' : '+ Otro paso'}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    )}
                  </View>
                );
              })}
              {/*
                > **Agregado el 2026-09-23.** Antes solo se podía elegir de lo que la persona
                > había escrito el día 7 en el Mapa. El dueño lo vio en pantalla: *"no puedo
                > agregar otro, puedo agendar lo que yo quiera"*. El tope de tres por eje se
                > mantiene porque lo impone la base (`posicion BETWEEN 1 AND 3`), no la pantalla.
              */}
              {cuantasDe(eje) < MAXIMO_POR_EJE && (
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <TextInput
                    value={escribiendo[eje] ?? ''}
                    onChangeText={texto => setEscribiendo(previo => ({ ...previo, [eje]: texto }))}
                    onSubmitEditing={() => agregarPropia(eje)}
                    returnKeyType="done"
                    placeholder="Escribe otra acción tuya"
                    placeholderTextColor={c.chevron}
                    style={[
                      estilos.paso,
                      { flex: 1, borderColor: c.border, backgroundColor: c.cardBg, color: c.textStrong },
                    ]}
                  />
                  <Pressable onPress={() => agregarPropia(eje)} hitSlop={10}>
                    <Text style={[letra.fila, { color: c.goldInk }]}>
                      Agregar
                    </Text>
                  </Pressable>
                </View>
              )}
              </>
              ) : null}
            </View>
            );
          })}
        </ScrollView>
      )}

    </HojaDesdeAbajo>
  );
}

function aFecha(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
}

/** Una acción que el día ya tenía (la leyó el servidor o espera señal), tal como se manda al agendar ese día de nuevo (#185). */
function comoItemDelPlan(a: RocaDiariaApi) {
  return {
    eje: a.eje,
    titulo: a.titulo,
    descripcion: a.descripcion ?? undefined,
    puntajeImpacto: a.puntajeImpacto,
    esDelegable: a.esDelegable,
    horaInicio: a.horaInicio ? a.horaInicio.slice(0, 5) : undefined,
    horaFin: a.horaFin ? a.horaFin.slice(0, 5) : undefined,
    // Sus pasos viajan con ella: sin ellos, agendar de nuevo se los borraría.
    acciones: a.acciones,
  };
}

const estilos = StyleSheet.create({
  cuerpo: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 16, gap: 14 },
  seccion: { borderBottomWidth: 1, paddingBottom: 8, gap: 10 },
  cabeceraDelEje: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  enlacePie: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 14, minHeight: 56 },
  casilla: { width: 26, height: 26, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  /** «Quitar» / «Deshacer» al borde de una acción que el día ya tiene: toque de 48 de alto. */
  accionDeFila: { minHeight: 48, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
  botonHora: { minHeight: 48, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginLeft: 38 },
  opcionesDeLaAccion: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginLeft: 38 },
  chipDeOpcion: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 24, paddingHorizontal: 16 },
  paso: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 15, fontFamily: letra.texto.fontFamily },
});
