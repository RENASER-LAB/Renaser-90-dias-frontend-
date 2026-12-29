import { ScrollBajoLaBarra } from '../../../navigation/barraAlDesplazar/ScrollBajoLaBarra';
import { FormacionesDelPersonal } from '../../formaciones/components/FormacionesDelPersonal';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TituloDeSeccion } from '../../../components/Legible';
import { useSystemBackHandler } from '../../../hooks/useSystemBackHandler';
import { useResponsive } from '../../../theme/responsive';
import { useTheme } from '../../../theme/ThemeContext';
import { ESPACIO_PARA_LANZADOR } from '../../renasia/components/RenasiaLauncher';
import { cambiarRolDeUsuario, listarAprendices, listarStaff, mentoresDisponibles } from '../api/adminApi';
import type { OpcionDeRol, RolAsignable } from '../api/adminApi';
import { useOpcionesDeRol } from '../hooks/useOpcionesDeRol';
import type { UsuarioStaffApi } from '../api/adminSchemas';
import { CabeceraAdmin } from '../components/CabeceraAdmin';
import { esLaOpcionDeLaPersona, etiquetaDeLaOpcion, etiquetaDeLaPersona, etiquetaDeRol } from '../utils/rolesAsignables';
import { confirmar, avisar } from '../utils/dialogo';
import {
  botonDeMasAprendices,
  mensajeDeFallo,
  mensajeDeLaSeccionMentores,
} from '../utils/mensajes';
import {
  mentoresQueFaltan,
  personaDeStaff,
  ROLES_EN_MENTORES,
  ROLES_SOLO_EN_STAFF,
  type PersonaDelPadron,
} from '../utils/staff';
import { useOcultarBarraAlDesplazar } from '../../../navigation/barraAlDesplazar/BarraInferior';

const POR_PAGINA = 20;

/**
 * Cuántos líderes, administradores y alquimistas se piden de una.
 *
 * No son muchos —son los tres roles de conducción de la plataforma— así que entran en una página
 * y la pantalla no necesita un «ver más» para ellos. Si alguna vez no entraran, la cabecera de la
 * sección dice cuántos hay en total, que es el aviso de que falta paginar.
 */
const STAFF_POR_PAGINA = 50;

/**
 * Cuántos mentores se le piden al listado de staff.
 *
 * Más que los roles de conducción, y por una razón concreta: de esta consulta solo interesan los
 * que `/admin/cells/mentores` no trajo —las cuentas que no están activas—, y vienen mezclados y
 * ordenados por nombre entre todos los mentores. Una página corta podría dejar afuera justo al
 * que se está buscando. 200 es el techo que valida el backend (`ListStaffCommand`: «size debe
 * estar entre 1 y 200»); pasado eso, la sección avisa en vez de mostrarse completa.
 */
const MENTORES_POR_PAGINA = 200;

/*
 * Los roles que se ofrecen salen de `useOpcionesDeRol` (spec 002, fase 2): los seis base de `utils/rolesAsignables` (los
 * mismos de la aprobación de solicitudes, backend D-265) y, debajo, los personalizados activos de
 * `GET /admin/roles-asignables`. Sin ese endpoint, los seis.
 */

/**
 * Dónde queda la persona después de cambiarle el rol. La confirmación lo dice con esta frase.
 *
 * > **Corregido 2026-09-15.** Acá había un `Set` llamado `LISTABLES` con solo `TRAINEE` y
 * > `MENTOR`, y la confirmación avisaba que los otros tres roles hacían *desaparecer* a la
 * > persona del panel. Era cierto: no existía ningún listado que los trajera de vuelta. Desde
 * > que la pantalla consume `GET /api/v1/admin/staff` los cinco roles se vuelven a encontrar,
 * > así que la advertencia dejó de ser verdad y se fue con el `Set`.
 */
const DONDE_QUEDA: Record<RolAsignable, string> = {
  TRAINEE: 'Va a aparecer en la lista de aprendices.',
  TRAINEE_GUIDE: 'Va a aparecer en la lista de mentores y guías, y acompaña grupos igual que un mentor.',
  MENTOR: 'Va a aparecer en la lista de mentores y guías.',
  MENTOR_LEAD: 'Va a aparecer en la sección Equipo.',
  ADMIN: 'Va a aparecer en la sección Equipo, y va a poder entrar a Administración.',
  ALCHEMIST: 'Va a aparecer en la sección Equipo, y va a poder entrar a Administración.',
};


type Persona = PersonaDelPadron;

/** Los roles a quienes Administración les asigna las formaciones en las que trabajan (spec 022). */
const ROLES_CON_FORMACIONES: ReadonlySet<string> = new Set(['MENTOR', 'TRAINEE_GUIDE', 'MENTOR_LEAD']);

/**
 * Una persona con su rol desplegable.
 *
 * Vive FUERA de `StaffRolesScreen` a propósito. Declarada adentro, React la trata como un tipo de
 * componente nuevo en cada render y REMONTA el subárbol: la fila abierta se cerraría sola y el
 * buscador perdería el foco a cada tecla, que es el peor sitio donde puede pasar.
 */
function FilaDePersona({
  persona,
  opciones,
  desplegada,
  guardando,
  onAlternar,
  onElegir,
}: {
  persona: Persona;
  opciones: readonly OpcionDeRol[];
  desplegada: boolean;
  guardando: string | null;
  onAlternar: () => void;
  onElegir: (opcion: OpcionDeRol) => void;
}) {
  const { c, t } = useTheme();
  // Spec 002, fase 2: el nombre de su rol personalizado si tiene; si no, el del rol base.
  const rotuloActual = etiquetaDeLaPersona(persona.rol, persona.rolPersonalizado);

  return (
    <View style={[estilos.tarjeta, { backgroundColor: c.cardBg, borderColor: desplegada ? c.goldInk : c.border }]}>
      <Pressable
        onPress={onAlternar}
        accessibilityRole="button"
        accessibilityState={{ expanded: desplegada }}
        accessibilityLabel={`Cambiar el rol de ${persona.nombre}, hoy ${rotuloActual}`}
        style={estilos.cabeceraFila}
      >
        <View style={{ flex: 1, flexShrink: 1 }}>
          <Text style={[t.body, { color: c.textStrong, fontSize: 16, fontWeight: '500' }]} numberOfLines={1}>
            {persona.nombre}
          </Text>
          <Text style={[t.body, { color: c.textSoft, fontSize: 16, marginTop: 2 }]} numberOfLines={1}>
            {rotuloActual} · {persona.detalle}
          </Text>
        </View>
        {guardando === persona.id ? <ActivityIndicator color={c.goldInk} /> : null}
      </Pressable>

      {desplegada ? (
        <View style={{ gap: 8, paddingHorizontal: 12, paddingBottom: 12 }}>
          <Text style={[t.body, { color: c.textSoft, fontSize: 16 }]}>Elige el rol nuevo:</Text>
          {opciones.map(rol => {
            const actual = esLaOpcionDeLaPersona(rol, persona);
            const etiqueta = etiquetaDeLaOpcion(rol);
            return (
              <Pressable
                key={rol.clave}
                disabled={actual || guardando !== null}
                onPress={() => onElegir(rol)}
                accessibilityRole="button"
                accessibilityLabel={actual ? `${rol.nombre}, es el rol actual` : `Hacer ${rol.nombre}`}
                style={[
                  estilos.opcionRol,
                  {
                    borderColor: actual ? c.goldInk : c.border,
                    backgroundColor: actual ? c.goldWash : 'transparent',
                    opacity: guardando !== null && !actual ? 0.5 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    t.body,
                    { color: actual ? c.goldInk : c.textStrong, fontSize: 16, fontWeight: actual ? '700' : '400' },
                  ]}
                >
                  {actual ? `✓ ${etiqueta} (rol actual)` : etiqueta}
                </Text>
              </Pressable>
            );
          })}
          {/* Spec 022: el personal con formaciones asignadas (mentor, guía, líder) se marca en cuáles trabaja. */}
          {ROLES_CON_FORMACIONES.has(persona.rol) ? <FormacionesDelPersonal personaId={persona.id} nombre={persona.nombre} /> : null}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Cambiar el rol de una cuenta.
 *
 * **El cambio tiene que poder deshacerse desde acá mismo**, y esa es la restricción que da forma a
 * la pantalla. Se lee de tres fuentes, y cada una responde una pregunta distinta:
 *
 * | Sección | De dónde sale | Qué rol muestra |
 * |---|---|---|
 * | Staff | `GET /admin/staff?role=` (líder, admin, alquimista) | El que manda el servidor |
 * | Mentores y guías | `GET /admin/cells/mentores` + `GET /admin/staff?role=MENTOR` y `role=TRAINEE_GUIDE` | El que manda el servidor (`role`; sin él, MENTOR) |
 * | Aprendices | `GET /admin/trainees?role=TRAINEE` | TRAINEE |
 *
 * > **Corregido 2026-10-13 (E-605).** «Aprendices» pedía `/admin/trainees` sin filtro y rotulaba TRAINEE a toda
 * > fila; desde D-138 ese listado trae a las cinco cuentas, así que el personal con programa propio salía también
 * > acá, como «Aprendiz». Ahora pide `role=TRAINEE` y el total cuadra con lo que se ve.
 *
 * > **Corregido 2026-09-15.** Acá decía que *«el panel solo sabe listar dos roles»* y que ascender
 * > a alguien a líder de mentores, administrador o alquimista lo hacía **desaparecer** de la
 * > pantalla — una puerta de un solo sentido que solo se deshacía entrando a la base de datos. Era
 * > cierto, y era evitable: `GET /api/v1/admin/staff` existe desde el gap #6, devuelve el campo
 * > `role` de verdad y lista los cuatro roles de staff. La sección «Staff» lo consume y cierra la
 * > puerta. Las otras dos listas quedaron **intactas**.
 *
 * > **Corregido 2026-09-15 (segunda vuelta).** La fila «Mentores» de la tabla decía solo
 * > `GET /admin/cells/mentores`, y con eso la puerta seguía abierta por otro lado: ese listado
 * > devuelve **únicamente mentores ACTIVOS**, así que suspender a un mentor lo borraba del panel
 * > entero —Personas lista solo aprendices— y no había fila desde donde devolverle el rol. Ahora
 * > la sección suma los que ese listado no trae, pedidos con `role=MENTOR` y sin filtro de estado.
 *
 * Las secciones siguen siendo **disjuntas**, pero ya no por rol: Staff pide los tres roles que
 * ninguna otra trae, y en Mentores el cruce es por id (`mentoresQueFaltan`). Nadie aparece dos
 * veces con dos rótulos distintos — la forma más rápida de que alguien deje de creerle a esta
 * pantalla.
 *
 * Quedan además dos defensas, y ninguna es decorativa:
 *
 * 1. La confirmación dice **dónde va a quedar la persona después**, no solo qué rol se le pone.
 *    Un administrador de 40 o 60 años no tiene por qué deducir en qué lista va a buscarla mañana
 *    (regla §5 de .arnes/AGENTS.md).
 * 2. Lo cambiado en esta visita queda fijado arriba, en «Cambios de esta sesión», con su rol nuevo
 *    y pudiendo cambiarse otra vez. Así el arrepentimiento se resuelve con un toque, sin esperar a
 *    que el listado se recargue.
 *
 * No se ofrece `ASSISTANT`: está en el enum de la base pero la API lo rechaza con 400 —comprobado
 * el 2026-09-11—, y una opción que siempre falla es peor que no tenerla.
 */
export function StaffRolesScreen({ onVolver, onAbrirGuias }: { onVolver: () => void; onAbrirGuias: () => void }) {
  const barraAlDesplazar = useOcultarBarraAlDesplazar();
  const { c, t } = useTheme();
  const { horizontalPadding, contentMaxWidth } = useResponsive();

  const [busqueda, setBusqueda] = useState('');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [pagina, setPagina] = useState(0);
  const [aprendices, setAprendices] = useState<Persona[]>([]);
  const [mentores, setMentores] = useState<Persona[]>([]);
  /* Crudo, sin mapear: recién al cruzarlo con `mentores` se sabe a quién falta mostrar, y ese
     cruce necesita la respuesta entera, no una fila ya armada. */
  const [mentoresDeStaff, setMentoresDeStaff] = useState<UsuarioStaffApi[]>([]);
  /** Cuántos mentores dice el servidor que hay, para saber si la única página alcanzó. */
  const [totalMentoresDeStaff, setTotalMentoresDeStaff] = useState<number | null>(null);
  const [staff, setStaff] = useState<Persona[]>([]);
  /** Cuántos hay en el servidor, para saber si la única página alcanzó. `null` = no se sabe. */
  const [totalStaff, setTotalStaff] = useState<number | null>(null);
  /* Propio, y no el `cargando` de las otras dos listas: son consultas distintas y terminan en
     momentos distintos. Compartirlo hacía parpadear «Todavía no hay nadie con estos roles» en
     cuanto los aprendices llegaban primero. */
  const [cargandoStaff, setCargandoStaff] = useState(true);
  /** El listado de staff falló pero el resto cargó. Se dice ahí y no arriba de todo. */
  const [errorStaff, setErrorStaff] = useState<string | null>(null);
  const [totalAprendices, setTotalAprendices] = useState<number | null>(null);
  const [cambiados, setCambiados] = useState<Persona[]>([]);
  const opciones = useOpcionesDeRol();
  const [abierta, setAbierta] = useState<string | null>(null);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useSystemBackHandler(() => {
    if (abierta) {
      setAbierta(null);
      return true;
    }
    onVolver();
    return true;
  });

  useEffect(() => {
    const id = setTimeout(() => {
      setBusquedaAplicada(busqueda);
      setPagina(0);
    }, 350);
    return () => clearTimeout(id);
  }, [busqueda]);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      /* `rol: 'TRAINEE'` (E-605): desde D-138 `/admin/trainees` trae a todas las cuentas, y esta sección rotulaba
         «Aprendiz» al personal con programa propio, que además ya sale en su propia sección. */
      const [pagAprendices, listaMentores] = await Promise.all([
        listarAprendices({ pagina, tamano: POR_PAGINA, busqueda: busquedaAplicada, rol: 'TRAINEE' }),
        mentoresDisponibles(),
      ]);
      const nuevos: Persona[] = pagAprendices.content.map(a => ({
        id: a.id,
        nombre: a.fullName ?? 'Sin nombre',
        detalle: a.email ?? `Día ${a.programDay}`,
        rol: 'TRAINEE',
        rolPersonalizado: a.rolPersonalizado ?? null,
      }));
      setAprendices(previos => (pagina === 0 ? nuevos : [...previos, ...nuevos]));
      setTotalAprendices(pagAprendices.total);
      setMentores(
        listaMentores.map(m => ({
          id: m.userId,
          nombre: m.fullName ?? 'Sin nombre',
          detalle: m.cellId ? 'Acompaña un grupo' : 'Sin grupo asignado',
          // Un backend anterior a D-265 no manda `role`: ahí todos los de esta lista son mentores.
          rol: m.role ?? 'MENTOR',
          rolPersonalizado: m.rolPersonalizado ?? null,
        })),
      );
    } catch (e) {
      /* Página 0 = consulta NUEVA: la primera carga, o un texto distinto en el buscador. Lo que
         hay en pantalla es de la búsqueda anterior, y dejarlo debajo del texto nuevo lo haría
         pasar por resultado de esta — la misma mentira que la sección Mentores dejó de decir.
         Las páginas siguientes sí conservan lo traído: eso es de esta misma búsqueda, y borrarlo
         castigaría al que ya venía leyendo por un fallo al pedir más. */
      if (pagina === 0) {
        setAprendices([]);
        setTotalAprendices(null);
      }
      setError(mensajeDeFallo(e, 'No se pudo cargar el padrón.'));
    } finally {
      setCargando(false);
    }
  }, [pagina, busquedaAplicada]);

  /**
   * Todo lo que sale de `/admin/staff`: los tres roles de conducción **y** los mentores.
   *
   * Una consulta por rol y no una sola sin filtro: sin `role=` la respuesta mezcla los cuatro
   * roles en una misma página, y con `size` fijo un rol podría quedar cortado por otro. Cada
   * consulta acota lo suyo, y la de MENTOR alimenta otra sección, no esta.
   *
   * Ninguna de las cuatro manda `status`, y de eso depende el arreglo: el backend aplica el
   * filtro de estado **solo si el parámetro viene**, así que sin él trae también a las cuentas
   * suspendidas — las que ningún otro listado del panel muestra.
   *
   * Va aparte de `cargar` a propósito. Si este listado falla, las otras secciones se ven igual y
   * el error se dice **dentro de la sección que quedó incompleta** — un fallo de un panel no
   * puede arrastrar a los demás, que es el criterio que el resto de Administración ya sigue.
   */
  const cargarStaff = useCallback(async () => {
    setCargandoStaff(true);
    setErrorStaff(null);
    try {
      const [paginas, paginasMentores] = await Promise.all([
        Promise.all(ROLES_SOLO_EN_STAFF.map(rol => listarStaff({ rol, tamano: STAFF_POR_PAGINA }))),
        Promise.all(ROLES_EN_MENTORES.map(rol => listarStaff({ rol, tamano: MENTORES_POR_PAGINA }))),
      ]);
      setStaff(paginas.flatMap(p => p.content).map(personaDeStaff));
      /* Solo los tres de conducción: el total que se muestra abajo es el de la sección Staff, y
         sumarle los mentores diría que faltan filas que están en otra sección. */
      setTotalStaff(paginas.reduce((suma, p) => suma + p.total, 0));
      setMentoresDeStaff(paginasMentores.flatMap(p => p.content));
      setTotalMentoresDeStaff(paginasMentores.reduce((suma, p) => suma + p.total, 0));
    } catch (e) {
      setStaff([]);
      setTotalStaff(null);
      setMentoresDeStaff([]);
      setTotalMentoresDeStaff(null);
      setErrorStaff(mensajeDeFallo(e, 'No se pudo cargar el equipo.'));
    } finally {
      setCargandoStaff(false);
    }
  }, []);

  /* Sin `pagina` ni `busquedaAplicada`: el buscador y el "ver más" son de los aprendices. Pedir
     los tres roles de staff otra vez en cada tecla serían tres llamadas por pulsación. */
  useEffect(() => {
    void cargarStaff();
  }, [cargarStaff]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  /**
   * Los mentores de los grupos primero, y detrás los que ese listado no trae.
   *
   * El orden no es casual: lo habitual —mentores activos, con su grupo— se lee primero, y las
   * cuentas suspendidas quedan al final, que es donde no estorban y donde igual se encuentran.
   * Las dos fuentes llegan en momentos distintos, así que esto se recalcula cuando cambia
   * cualquiera de las dos.
   */
  const todosLosMentores = useMemo(
    () => [...mentores, ...mentoresQueFaltan(mentores.map(m => m.id), mentoresDeStaff)],
    [mentores, mentoresDeStaff],
  );

  /* Quien ya se cambió en esta visita se muestra ARRIBA y no repetido abajo: la lista de origen
     todavía puede traerlo mientras no se recargue, y verlo dos veces con roles distintos es la
     forma más rápida de perder la confianza en la pantalla. */
  const idsCambiados = useMemo(() => new Set(cambiados.map(p => p.id)), [cambiados]);
  const aprendicesVisibles = aprendices.filter(p => !idsCambiados.has(p.id));
  const mentoresVisibles = todosLosMentores.filter(p => !idsCambiados.has(p.id));
  const staffVisible = staff.filter(p => !idsCambiados.has(p.id));

  /* Lo que la sección «Mentores» dice cuando no tiene filas, o cuando las tiene incompletas.

     `error` vale como "no se sabe quiénes son los mentores activos" aunque sea el error de
     TODO `cargar()`: las dos consultas van en un mismo `Promise.all`, así que si falla
     cualquiera de las dos —incluida la de aprendices— `setMentores` no se ejecuta y la lista
     de mentores queda sin traer. */
  const mensajeDeMentores = mensajeDeLaSeccionMentores({
    falloElListadoDeGrupos: error !== null,
    falloElListadoDeStaff: errorStaff !== null,
    cargando: cargando || cargandoStaff,
    hayFilas: mentoresVisibles.length > 0,
  });

  const aplicar = async (persona: Persona, nuevo: OpcionDeRol) => {
    if (esLaOpcionDeLaPersona(nuevo, persona)) {
      setAbierta(null);
      return;
    }
    const etiqueta = nuevo.nombre;
    const donde = DONDE_QUEDA[nuevo.rolBase as RolAsignable] ?? '';
    /* Spec 002, fase 2: un rol personalizado dice de cuál hereda; el servidor lo asigna con `rolPersonalizadoId`. */
    const herencia = nuevo.rolPersonalizadoId
      ? `Hereda de ${etiquetaDeRol(nuevo.rolBase)}, con solo las funcionalidades de «${nuevo.nombre}».\n\n`
      : '';

    const acepto = await confirmar(
      `¿Hacer ${etiqueta} a ${persona.nombre}?`,
      `${persona.nombre} pasa de ${etiquetaDeLaPersona(persona.rol, persona.rolPersonalizado)} a ${etiqueta}.\n\n${herencia}${donde}`,
      { ok: `Sí, hacer ${etiqueta}` },
    );
    if (!acepto) return;

    setGuardando(persona.id);
    try {
      await cambiarRolDeUsuario(persona.id, nuevo.rolBase, nuevo.rolPersonalizadoId);
      setCambiados(previos => [
        {
          ...persona,
          rol: nuevo.rolBase,
          rolPersonalizado: nuevo.rolPersonalizadoId ? { id: nuevo.rolPersonalizadoId, nombre: nuevo.nombre } : null,
        },
        ...previos.filter(p => p.id !== persona.id),
      ]);
      setAbierta(null);
    } catch (e) {
      avisar('No se pudo cambiar el rol', mensajeDeFallo(e, 'Inténtalo de nuevo.'));
    } finally {
      setGuardando(null);
    }
  };

  /* Qué va al pie de la lista de aprendices. `error !== null` significa que la página pedida
     NO entró —vale para cualquiera de las dos consultas de `cargar()`, por el mismo
     `Promise.all` de arriba—, y mientras eso no se resuelva el botón reintenta en vez de
     avanzar: la lista se acumula, así que una página salteada deja un hueco permanente. */
  const botonDelPie = botonDeMasAprendices({
    cargando,
    falloLaCarga: error !== null,
    cargados: aprendices.length,
    total: totalAprendices,
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <CabeceraAdmin titulo="Equipo y roles" subtitulo="Quién es qué" onVolver={onVolver} />
      <ScrollBajoLaBarra
        {...barraAlDesplazar}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: horizontalPadding,
          paddingBottom: 36 + ESPACIO_PARA_LANZADOR,
          maxWidth: contentMaxWidth,
          width: '100%',
          alignSelf: 'center',
          gap: 14,
        }}
      >
        {/* > **Corregido 2026-10-13 (D-265).** Decía «Al aprobar una solicitud la persona entra siempre como
            > aprendiz»: desde D-265 el rol se elige al aprobar. */}
        <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }]}>
          El rol se elige al aprobar la solicitud. Acá se le cambia después.
        </Text>

        {/* El dueño buscaba al «Guía» entre los roles y no estaba (01/10, D-242): el del grupo inicial es una
            designación por cohorte. Desde D-265 existe además el ROL «Guía de aprendiz», así que el aviso dice que
            son dos cosas distintas y lleva directo a donde se asigna la otra. */}
        <Pressable
          onPress={onAbrirGuias}
          accessibilityRole="button"
          accessibilityLabel="El guía del grupo inicial no es el rol Guía de aprendiz. Abrir Guías del grupo inicial"
          style={[estilos.aviso, { borderColor: c.border }]}
        >
          <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }]}>
            El guía del grupo inicial no es el rol Guía de aprendiz: se asigna en Administración → Guías del grupo
            inicial.{' '}
            <Text style={{ color: c.goldInk, fontWeight: '500' }}>Abrir</Text>
          </Text>
        </Pressable>

        {error ? <Text style={[t.body, { color: c.danger, fontSize: 16 }]}>{error}</Text> : null}

        {cambiados.length > 0 ? (
          <View style={{ gap: 10 }}>
            <TituloDeSeccion>Cambios de esta sesión</TituloDeSeccion>
            {cambiados.map(persona => (
              <FilaDePersona
                key={`cambiado-${persona.id}`}
                persona={persona}
                opciones={opciones}
                desplegada={abierta === persona.id}
                guardando={guardando}
                onAlternar={() => setAbierta(abierta === persona.id ? null : persona.id)}
                onElegir={rol => aplicar(persona, rol)}
              />
            ))}
          </View>
        ) : null}

        {/* Líderes, administradores y alquimistas. Es la única sección cuyo rol NO se deduce de
            la lista de origen: viene en la respuesta. Y es la que cierra la puerta de un solo
            sentido — antes, ascender a alguno de estos tres roles lo borraba de la pantalla. */}
        <View style={{ gap: 10 }}>
          {/* El número es el de las filas que se ven, no el del servidor: una cabecera que dice 5
              sobre una lista de 4 es la clase de detalle que hace dudar de toda la pantalla. Lo
              que el servidor dice que hay va abajo, y solo si no entró todo. */}
          <TituloDeSeccion>Equipo ({staffVisible.length})</TituloDeSeccion>
          {/* > **Corregido 2026-09-15.** Esto decía «Los mentores están más abajo, con su grupo».
              La sección de abajo ahora también trae mentores suspendidos, que no salen del listado
              de grupos y por lo tanto no tienen grupo que mostrar: la promesa dejó de valer para
              todas sus filas, y prometer de más es lo que hace dudar del resto de la pantalla. */}
          <Text style={[t.body, { color: c.textSoft, fontSize: 16, lineHeight: 23 }]}>
            Líderes de mentores, administradores y alquimistas, con el rol que dice el servidor.
            Los mentores y guías de aprendiz están más abajo.
          </Text>
          {errorStaff ? (
            <Text style={[t.body, { color: c.danger, fontSize: 16 }]}>{errorStaff}</Text>
          ) : null}
          {cargandoStaff ? <ActivityIndicator color={c.goldInk} style={{ marginTop: 6 }} /> : null}
          {!errorStaff && !cargandoStaff && staffVisible.length === 0 ? (
            <Text style={[t.body, { color: c.textSoft, fontSize: 16 }]}>
              Todavía no hay nadie con estos roles.
            </Text>
          ) : null}
          {staffVisible.map(persona => (
            <FilaDePersona
              key={`staff-${persona.id}`}
              persona={persona}
              opciones={opciones}
              desplegada={abierta === persona.id}
              guardando={guardando}
              onAlternar={() => setAbierta(abierta === persona.id ? null : persona.id)}
              onElegir={rol => aplicar(persona, rol)}
            />
          ))}
          {/* Si el servidor dice que hay más de los que se pidieron, se avisa en vez de mostrar
              una lista incompleta como si fuera completa. */}
          {totalStaff !== null && totalStaff > staff.length ? (
            <Text style={[t.body, { color: c.micro, fontSize: 16 }]}>
              Se muestran {staff.length} de {totalStaff}.
            </Text>
          ) : null}
        </View>

        {/* Los mentores de los grupos, más los que ese listado no devuelve por no estar activos.
            Una cuenta suspendida se reconoce en su propia línea —«Mentor · Cuenta suspendida ·
            correo»—, así que no hace falta una sección aparte para explicar por qué está ahí. */}
        <View style={{ gap: 10 }}>
          <TituloDeSeccion>Mentores y guías ({mentoresVisibles.length})</TituloDeSeccion>
          {/* Qué falta averiguar, o que todavía no hay mentores — nunca las dos cosas, y el «no
              hay» solo cuando se pudo comprobar. Callar un fallo dejaría esta sección con cara de
              estar completa; afirmar el vacío sin haberlo mirado es peor todavía.

              > **Corregido 2026-09-15.** El vacío se dibujaba con
              > `mentoresVisibles.length === 0 && !cargando && !cargandoStaff`, sin mirar `error`
              > ni `errorStaff`: con la carga caída, la pantalla afirmaba «Todavía no hay
              > mentores» sin haber podido averiguarlo, y encima mandaba a nombrar uno. La sección
              > «Staff», acá arriba, ya condicionaba su vacío a `!errorStaff`; ahora las dos
              > siguen el mismo criterio. */}
          {mensajeDeMentores ? (
            <Text
              style={[
                t.body,
                mensajeDeMentores.tono === 'vacio'
                  ? { color: c.textSoft, fontSize: 16 }
                  : { color: c.micro, fontSize: 16, lineHeight: 23 },
              ]}
            >
              {mensajeDeMentores.texto}
            </Text>
          ) : null}
          {/* La página de mentores no alcanzó. Se dice, en vez de dejar la sección con cara de
              completa: el que falte va a ser justo el que alguien vino a buscar. */}
          {totalMentoresDeStaff !== null && totalMentoresDeStaff > mentoresDeStaff.length ? (
            <Text style={[t.body, { color: c.micro, fontSize: 16, lineHeight: 23 }]}>
              El servidor dice que hay {totalMentoresDeStaff} mentores y guías y acá entraron{' '}
              {mentoresDeStaff.length}: puede faltar alguno con la cuenta suspendida.
            </Text>
          ) : null}
          {mentoresVisibles.map(persona => (
            <FilaDePersona
                key={`mentor-${persona.id}`}
                persona={persona}
                opciones={opciones}
                desplegada={abierta === persona.id}
                guardando={guardando}
                onAlternar={() => setAbierta(abierta === persona.id ? null : persona.id)}
                onElegir={rol => aplicar(persona, rol)}
              />
          ))}
        </View>

        <View style={{ gap: 10 }}>
          <TituloDeSeccion>
            APRENDICES {totalAprendices === null ? '' : `(${totalAprendices} en total)`}
          </TituloDeSeccion>
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar por nombre o correo"
            placeholderTextColor={c.micro}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Buscar aprendices"
            style={[t.body, estilos.buscador, { backgroundColor: c.cardBg, borderColor: c.border, color: c.text, fontSize: 16 }]}
          />
          {aprendicesVisibles.map(persona => (
            <FilaDePersona
                key={`aprendiz-${persona.id}`}
                persona={persona}
                opciones={opciones}
                desplegada={abierta === persona.id}
                guardando={guardando}
                onAlternar={() => setAbierta(abierta === persona.id ? null : persona.id)}
                onElegir={rol => aplicar(persona, rol)}
              />
          ))}
        </View>

        {cargando ? <ActivityIndicator color={c.goldInk} style={{ marginTop: 12 }} /> : null}

        {botonDelPie ? (
          <Pressable
            onPress={() => {
              /* Reintentar es volver a llamar a `cargar()` TAL CUAL: la página y la búsqueda son
                 las mismas, y `cargar` ya limpia el error al empezar. Tocar `pagina` acá sería
                 justo el error que esto arregla. */
              if (botonDelPie.accion === 'reintentar') {
                void cargar();
                return;
              }
              setPagina(p => p + 1);
            }}
            accessibilityRole="button"
            accessibilityLabel={botonDelPie.etiquetaAccesible}
            style={[estilos.boton, { borderColor: c.border }]}
          >
            <Text style={[t.body, { color: c.textStrong, fontSize: 16, fontWeight: '500' }]}>
              {botonDelPie.etiqueta}
            </Text>
          </Pressable>
        ) : null}
      </ScrollBajoLaBarra>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  buscador: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
    width: '100%',
  },
  tarjeta: {
    borderRadius: 12,
    borderWidth: 1,
    width: '100%',
  },
  cabeceraFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  opcionRol: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    width: '100%',
  },
  boton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
  },
});
