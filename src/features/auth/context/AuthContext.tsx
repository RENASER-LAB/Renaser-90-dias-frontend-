import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';

import { adelantarMisTerminos, confirmarElAdelanto, olvidarElAdelanto } from '../../onboarding/terminos/utils/adelantoDeTerminos';
import { registrarTokenPushNativo, escucharRotacionDeToken, olvidarTokenPushRegistrado } from '../../mentor/notificaciones/pushNativo';
import { escucharAperturaDeAviso, olvidarRutaPendiente } from '../../mentor/notificaciones/rutaDeAviso';
import { FichaInicialData } from '../../onboarding/types/onboarding.types';
import * as authApi from '../api/authApi';
import { conexionChat } from '../../chat/tiempoReal/conexionStomp';
import * as onboardingApi from '../../onboarding/api/onboardingApi';
import { aUsuario } from '../api/usuarioMapper';
import { guardarPerfil, leerPerfilGuardado, olvidarPerfilGuardado } from '../../sinRed/perfilGuardado';
import { borrarLecturasGuardadas } from '../../sinRed/lecturasGuardadas';
import { borrarAvisos } from '../../sinRed/avisosDeLoNoAplicado';
import { borrarCola, cuentaDeLaSesion, ponerCuentaActual } from '../../sinRed/colaSinRed';
import { prepararAlarmasPara, soltarAlarmasDeLaCuenta } from '../../alarmas/alarmasDeLaCuenta';
import { apagarLaCarreraAlSalir } from '../../carrera/servicios/tareaDeUbicacion';
import { borrarTodosLosBorradores as borrarBorradoresDelRadar } from '../../radar/storage/borradorRadar';
import { loginConGoogle } from '../api/googleAuth';
/* `mentorApi` es el único dueño del cliente de `/mentor/context`, así que la pregunta se hace
   ahí y no se duplica acá. No hay ciclo: ese archivo solo depende de `apiClient` y de sus
   propios schemas — el que mira hacia auth es `useEsMentor`, que es otro módulo. */
import { capacidadesDePrograma } from '../../mentor/api/mentorApi';
import {
  ApiError,
  cargarTokenPersistido,
  getTokenSesion,
  ponerModoSoloLectura,
  setTokenSesion,
  suscribirSesionVencida,
} from '../../../services/http/apiClient';
import { abrirSesionDePrueba, cerrarSesionDePrueba, type EleccionVerComo } from '../../soporte-ti/verComo/verComoApi';
import { guardarVerComo, olvidarVerComo, recuperarVerComo, verComoActual } from '../../soporte-ti/verComo/sesionVerComo';
import {
  USUARIO_DEMO_APPLE,
  USUARIO_DEMO_EXISTENTE,
  USUARIO_DEMO_NUEVO,
  esperaSimulada,
} from '../data/usuariosDemo';
import type { ResultadoLoginSocial, User } from '../types/auth.types';
import { fijarCuentaDeLaGuarda } from '../../programa/utils/guardaDelProgramaPropio';

type EstadoDeIngreso = Awaited<ReturnType<typeof onboardingApi.obtenerEstado>>;

/**
 * Resuelve si el onboarding ya está completo consultando `GET /onboarding/state` — la fuente de
 * verdad real, no un booleano fijo. Las dos formas de fallo se tratan distinto a propósito:
 *
 * - **403**: el backend lo devuelve específicamente cuando la cuenta está SUSPENDED
 *   (`EstadoOnboardingService.requireActorActivo`, backend — no es un permiso de rol distinto).
 *   No es un fallo ambiguo, es una respuesta definitiva: esta cuenta no puede usar la app, y
 *   todas las demás pantallas van a fallar con el mismo 403 igual. Se relanza para que quien
 *   llama cierre la sesión en vez de adivinar un valor de onboarding sin sentido.
 * - **Cualquier otro error** (sin red, 500, timeout): es ambiguo, no sabemos si el onboarding
 *   terminó o no. Se elige `false` (mostrar el flujo de onboarding) porque el daño de repetirlo
 *   es una molestia menor; asumir `true` de forma optimista dejaría entrar sin la Ficha Inicial
 *   (datos obligatorios) a una cuenta que en realidad nunca la completó — un daño mayor y
 *   silencioso, justo el tipo de bug que esto viene a corregir.
 */
async function resolverOnboardingCompletado(conLoGuardado: boolean, adelantado?: Promise<EstadoDeIngreso>): Promise<boolean> {
  try {
    const estado = await (adelantado ?? onboardingApi.obtenerEstado());
    return estado.completed;
  } catch (e) {
    if (e instanceof ApiError && e.esProhibido) {
      throw e;
    }
    // Issue #297: al abrir la app hay un perfil guardado que sí lo sabe; sin él, quien llama decide como sin señal.
    if (conLoGuardado && noDiceNadaDeLaSesion(e)) {
      throw e;
    }
    return false;
  }
}

/**
 * Si esta persona puede entrar a la app sin haber completado el onboarding.
 *
 * El programa de 90 días es obligatorio para el aprendiz y opcional para quien acompaña (D-07).
 * Hasta ahora el gate no hacía esa distinción: un mentor que nunca activó su programa quedaba
 * atrapado en la Ficha Inicial, sin forma de llegar a su grupo.
 *
 * Quien lo decide es el servidor, no el rol que viaja en el perfil. Deducirlo en el móvil es lo
 * que ya falló una vez: los roles existen en dos idiomas y comprobar solo uno manda a un mentor
 * por la rama del aprendiz sin que nada avise.
 *
 * Ante la duda, el gate se CIERRA. Si no se pudo averiguar —endpoint sin desplegar, sin red— se
 * exige el onboarding, que es el comportamiento de siempre: un gate que se abre cuando no sabe
 * deja pasar justo a quien tenía que completarlo.
 */
async function resolverPuedeEntrarSinOnboarding(): Promise<boolean> {
  const capacidades = await capacidadesDePrograma();
  return capacidades?.programRequired === false;
}

/**
 * Spec 048 (FR-001), issues #297 y #303: solo un 401 o un 403 dicen que esta sesión ya no vale. Todo lo demás (sin señal, servidor caído u
 * ocupado, una respuesta con una forma que esta versión no reconoce, una red que intercepta, una falla del teléfono) no dice nada de ella:
 * al abrir nunca la borra.
 */
function noDiceNadaDeLaSesion(e: unknown): boolean {
  if (!(e instanceof ApiError)) return true;
  const { status } = e as ApiError;
  return status !== 401 && status !== 403;
}

/** Onboarding completo, o exento de completarlo. `conLoGuardado`: se abre la app con una sesión guardada (issue #297). */
async function resolverGateDeIngreso(conLoGuardado = false, adelantado?: Promise<EstadoDeIngreso>): Promise<boolean> {
  if (await resolverOnboardingCompletado(conLoGuardado, adelantado)) {
    return true;
  }
  return resolverPuedeEntrarSinOnboarding();
}

export type { User } from '../types/auth.types';
export type { EleccionVerComo } from '../../soporte-ti/verComo/verComoApi';

/** Soporte TI viendo la app como otro rol, en solo lectura (spec 002, fase 2, §5): lo que dice la franja de arriba. */
export type VerComoEnCurso = { etiqueta: string; venceEn: string | null };

type AuthContextType = {
  user: User | null;
  isAuthenticated: boolean;
  /** true mientras se rehidrata la sesión guardada. Permite evitar el parpadeo del login. */
  sesionCargando: boolean;
  isOnboardingCompleted: boolean;
  /**
   * false mientras `isOnboardingCompleted` todavía no refleja una respuesta confirmada para el
   * usuario logueado actual (login/rehidratación en curso). `RootNavigator` debe esperar a que
   * sea `true` antes de decidir entre `OnboardingFlow` y `MainTabs` — ver el comentario junto a
   * `useState` más abajo.
   */
  onboardingResuelto: boolean;
  fichaData: FichaInicialData | null;
  login: (email: string, pass: string) => Promise<boolean>;
  register: (name: string, email: string, pass: string) => Promise<boolean>;
  loginWithGoogle: () => Promise<ResultadoLoginSocial | null>;
  loginWithApple: () => Promise<boolean>;
  sendOtp: (email: string) => Promise<boolean>;
  verifyOtp: (name: string, email: string, otp: string) => Promise<boolean>;
  actualizarPerfil: (datos: authApi.DatosActualizarPerfil) => Promise<void>;
  refrescarPerfil: () => Promise<void>;
  completeOnboarding: (ficha?: FichaInicialData) => void;
  restartOnboarding: () => void;
  demoLogin: () => void;
  demoNewUser: () => void;
  logout: () => void;
  /** «Ver como» en curso (`null` si no). */
  verComo: VerComoEnCurso | null;
  /**
   * Entra a «ver como» (desde la consola Soporte TI): guarda aparte la sesión de Soporte TI, se cambia a la de la cuenta
   * de prueba y la app se vuelve a armar como la ve ese rol. Si algo falla antes de cambiarse, sigue todo como estaba.
   */
  entrarAVerComo: (eleccion: EleccionVerComo, etiqueta: string) => Promise<void>;
  /** Vuelve a la sesión de Soporte TI. Funciona sin red: restaura lo guardado y cierra la de prueba si puede. */
  salirDeVerComo: () => Promise<void>;
};

const AuthCtx = createContext<AuthContextType | null>(null);

/**
 * E-413: el cierre de sesión cancela las alarmas locales sin esperar (cerrar sesión no debe demorarse);
 * quien entra después espera a que termine, y si las alarmas del teléfono son de otra cuenta, las suelta
 * antes de que se arme nada suyo.
 */
let soltando: Promise<void> = Promise.resolve();
async function alarmasListas(userId: string): Promise<void> {
  await soltando;
  await prepararAlarmasPara(userId);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  /* Issue #203: la guarda de `apiFetch` necesita saber el rol ANTES de que los hijos hagan su primera lectura. Los efectos de los hijos
     corren antes que los de este proveedor, así que se fija al dibujar (es idempotente: no hace nada si no cambió la cuenta). */
  fijarCuentaDeLaGuarda(user?.id ?? null, user?.role ?? null);
  const [isOnboardingCompleted, setIsOnboardingCompleted] = useState<boolean>(false);
  const [fichaData, setFichaData] = useState<FichaInicialData | null>(null);
  const [sesionCargando, setSesionCargando] = useState<boolean>(true);
  /**
   * true solo cuando `isOnboardingCompleted` refleja una respuesta real de
   * `resolverOnboardingCompletado` para el usuario logueado actual. Existe para que
   * `RootNavigator` pueda distinguir "todavía no sé" de "ya sé que no está completo": entre
   * `setUser(...)` y que resuelva la llamada a `/onboarding/state` hay un instante en que `user`
   * ya está seteado pero `isOnboardingCompleted` todavía arrastra su valor por defecto (`false`).
   * Sin esta bandera, ese instante se renderiza como "onboarding no completo" (se ve la Ficha
   * Inicial) y al resolver la promesa, si el valor real es `true`, la pantalla salta a Home — el
   * parpadeo "aparece la Ficha Inicial y se va sola" reportado en vivo. Se resetea a `false` al
   * arrancar cada intento de login/rehidratación y a `true` recién cuando el valor está confirmado
   * (en cualquiera de los dos sentidos).
   */
  const [onboardingResuelto, setOnboardingResuelto] = useState<boolean>(false);
  /* «Ver como» (spec 002, fase 2): la franja lo lee de acá; la referencia, los efectos que no deben actuar en solo
     lectura (el registro del push, que el servidor rechazaría con 403). */
  const [verComo, setVerComo] = useState<VerComoEnCurso | null>(null);
  /** Spec 048: se entró sin señal con el perfil guardado y falta confirmarlo con el servidor. */
  const [revalidarSinRed, setRevalidarSinRed] = useState(false);
  const verComoRef = useRef<VerComoEnCurso | null>(null);
  verComoRef.current = verComo;
  /* La carrera con GPS es de UNA cuenta (issue #241): por cualquier camino por el que esa cuenta deja de ser la activa (cerrar sesión, la
     sesión que vence con la app abierta, «ver como», entrar con otra cuenta sin cerrar), la carrera sale de la memoria y se apaga el GPS.
     Un solo lugar, mirando quién tiene la sesión, para que ningún camino nuevo se quede sin soltarla. Mientras sea la misma cuenta
     (abrir la app, perder la señal, revalidar) no hace nada. */
  const cuentaConLaSesion = useRef<string | null>(null);
  const idDeLaCuenta = user?.id ?? null;
  useEffect(() => {
    const anterior = cuentaConLaSesion.current;
    cuentaConLaSesion.current = idDeLaCuenta;
    if (anterior && anterior !== idDeLaCuenta) void apagarLaCarreraAlSalir().catch(() => undefined);
  }, [idDeLaCuenta]);

  /**
   * Rehidrata la sesión al abrir la app: lee el token guardado en el Keychain/Keystore y pregunta
   * al backend quién es. Si el token venció en Redis, /me responde 401 y se descarta.
   *
   * Se pregunta al servidor en vez de guardar el perfil junto al token porque el rol o el estado
   * pueden haber cambiado mientras la app estaba cerrada: un usuario SUSPENDED con perfil cacheado
   * seguiría entrando como si nada.
   */
  useEffect(() => {
    let vigente = true;
    (async () => {
      /* Spec 002, fase 2: si la app se cerró en «ver como», se vuelve a la sesión de Soporte TI (no sobrevive a un
         reinicio) y la de prueba se cierra en el servidor si se puede. */
      const pendiente = await recuperarVerComo();
      let token: string | null;
      if (pendiente) {
        void cerrarSesionDePrueba(pendiente.tokenDePrueba);
        ponerModoSoloLectura(false);
        setTokenSesion(pendiente.tokenSoporte);
        await olvidarVerComo();
        token = pendiente.tokenSoporte;
      } else {
        token = await cargarTokenPersistido();
      }
      if (!token) {
        if (vigente) setSesionCargando(false);
        return;
      }
      /* 2026-12-23: el estado de ingreso se pide junto con el perfil, no después: es una ida y vuelta menos antes de ver la app. Quién decide
         sigue siendo la respuesta del perfil; si esa falla, esta no se mira (el `catch` vacío evita un aviso de promesa sin atender). */
      const estadoAdelantado = (async () => onboardingApi.obtenerEstado())();
      estadoAdelantado.catch(() => undefined);
      adelantarMisTerminos();
      try {
        const api = await authApi.perfilActual();
        if (!vigente) return;
        ponerCuentaActual(api.id);
        confirmarElAdelanto(api.id);
        // Issue #303: una falla de las alarmas del teléfono no es motivo para no entrar.
        await alarmasListas(api.id).catch(() => undefined);
        setUser(aUsuario(api));
        setOnboardingResuelto(false);
        try {
          const completado = await resolverGateDeIngreso(true, estadoAdelantado);
          if (!vigente) return;
          setIsOnboardingCompleted(completado);
          setOnboardingResuelto(true);
          void guardarPerfil(token, api, completado);
        } catch (e) {
          // Spec 048 (FR-001): sin señal a mitad del arranque no se pierde la sesión; se usa lo último que se supo.
          const guardado = noDiceNadaDeLaSesion(e) ? await leerPerfilGuardado(token) : null;
          if (guardado || noDiceNadaDeLaSesion(e)) {
            // Spec 048: sin señal a mitad del arranque, la sesión sigue; se usa lo último que se supo (o se deja pasar).
            if (!vigente) return;
            setIsOnboardingCompleted(guardado ? guardado.ingresoResuelto : true);
            setOnboardingResuelto(true);
            // Issue #297: se pregunta de nuevo apenas el servidor conteste; lo guardado no queda como definitivo.
            setRevalidarSinRed(true);
          } else {
            // 403 = cuenta suspendida (ver resolverOnboardingCompletado). Mismo tratamiento que un
            // token vencido: se descarta la sesión y la app arranca en el login, no se deja a la
            // persona entrar a Home con una cuenta que no puede usar ninguna pantalla.
            setUser(null);
            setTokenSesion(null);
          }
        }
      } catch (e) {
        olvidarElAdelanto();
        /* Spec 048 (FR-001, FR-002): SIN SEÑAL no es lo mismo que token vencido. Antes los dos caían acá y borraban la
           sesión: abrir la app en el metro mandaba al login. Ahora, sin respuesta del servidor, se entra con el último
           perfil de esta misma sesión y se revalida apenas haya señal (`revalidarSinRed`). */
        const guardado = noDiceNadaDeLaSesion(e) ? await leerPerfilGuardado(token) : null;
        if (guardado && vigente) {
          ponerCuentaActual(guardado.perfil.id);
          await alarmasListas(guardado.perfil.id).catch(() => undefined);
          setUser(aUsuario(guardado.perfil));
          setIsOnboardingCompleted(guardado.ingresoResuelto);
          setOnboardingResuelto(true);
          setRevalidarSinRed(true);
        } else if (noDiceNadaDeLaSesion(e)) {
          // Spec 048 (FR-001): sin señal y sin perfil guardado no hay con qué entrar, pero la sesión NO se borra: se muestra el
          // login y, apenas el servidor responda, se entra solo (`revalidarSinRed`). Antes se borraba el token (E2E 09/11).
          if (vigente) setRevalidarSinRed(true);
        } else {
          // Token vencido o revocado: se limpia y la app arranca en el login, como corresponde. Lo que el GPS levantó en un proceso sin
          // pantalla es de una sesión que ya no existe (issue #241): aquí no cambia `user`, así que no lo suelta el efecto de arriba.
          setTokenSesion(null);
          void apagarLaCarreraAlSalir().catch(() => undefined);
        }
      } finally {
        if (vigente) setSesionCargando(false);
      }
    })();
    return () => {
      vigente = false;
    };
  }, []);

  /**
   * Spec 048 (FR-002): se entró sin señal con el perfil guardado. Cada 20 s se le vuelve a preguntar al servidor quién es;
   * con la primera respuesta gana lo del servidor (rol o estado pudieron cambiar). Un 401 lo maneja `apiClient` como siempre
   * (sesión vencida → login); seguir sin red no hace nada.
   */
  useEffect(() => {
    if (!revalidarSinRed) return;
    let vigente = true;
    const intentar = async () => {
      try {
        const api = await authApi.perfilActual();
        if (!vigente) return;
        await alarmasListas(api.id);
        const completado = await resolverGateDeIngreso(true);
        if (!vigente) return;
        setUser(aUsuario(api));
        setIsOnboardingCompleted(completado);
        setOnboardingResuelto(true);
        setRevalidarSinRed(false);
        const token = getTokenSesion();
        if (token) void guardarPerfil(token, api, completado);
      } catch (e) {
        if (!noDiceNadaDeLaSesion(e)) setRevalidarSinRed(false);
      }
    };
    const reloj = setInterval(() => void intentar(), 20_000);
    return () => {
      vigente = false;
      clearInterval(reloj);
    };
  }, [revalidarSinRed]);

  /**
   * La sesión también puede morir con la app ABIERTA: el token vence en Redis, o se cierra desde
   * otro lado. `apiClient` lo detecta en un solo lugar —un 401 en una request que sí mandó
   * sesión— y avisa acá.
   *
   * Sin esto, cada pantalla fallaba por su cuenta y nadie llevaba a la persona al login: se
   * quedaba adentro de una app que no respondía. En el chat se veía peor que en ningún lado,
   * porque lo único que aparecía era un `Error 403` sin explicación.
   *
   * No se reusa `logout()` a propósito: ese le pide al backend cerrar una sesión que ya no
   * existe. Acá alcanza con limpiar lo local — el token ya lo descartó `apiClient` antes de
   * avisar.
   */
  useEffect(() => suscribirSesionVencida(() => {
    // En «ver como», lo que vence es la sesión de prueba (30 min): se vuelve a la de Soporte TI, no al login.
    if (verComoActual()) {
      void volverDeVerComoRef.current();
      return;
    }
    setUser(null);
    setIsOnboardingCompleted(false);
    setOnboardingResuelto(false);
    setFichaData(null);
    olvidarRutaPendiente();
    // Spec 048: la sesión venció de verdad (lo dijo el servidor): lo guardado para entrar sin señal ya no sirve.
    void olvidarPerfilGuardado();
    void borrarLecturasGuardadas();
  }), []);

  /**
   * El push nativo vive y muere con la sesion (RF-25).
   *
   * Se registra **cuando ya hay usuario**, no al arrancar la app: `POST /api/v1/push-tokens`
   * identifica al dueño del telefono por la sesion, asi que pedirlo antes lo ataria a nadie. Y se
   * suelta al salir, junto con cualquier ruta que un aviso hubiera dejado esperando — el aviso
   * era para la persona que se fue, y aplicarlo a la que entra despues en el mismo telefono
   * intentaria abrir la ficha de un alumno ajeno.
   *
   * El registro no bloquea nada ni muestra errores: si falla —sin permiso, sin credenciales del
   * proyecto, sin red— el aviso igual queda en la bandeja de la aplicacion. El push es el atajo,
   * no el canal.
   */
  useEffect(() => {
    if (!user) {
      olvidarRutaPendiente();
      olvidarTokenPushRegistrado();
      return;
    }
    // En «ver como» no se registra el teléfono para la cuenta de prueba (solo lectura: el servidor lo rechazaría).
    if (!verComoRef.current) void registrarTokenPushNativo();
    // Tampoco se escucha la rotación del token en «ver como» (el registro sería otra escritura de fondo).
    const dejarDeEscucharToken = verComoRef.current ? () => undefined : escucharRotacionDeToken();
    const dejarDeEscucharAvisos = escucharAperturaDeAviso();
    return () => {
      dejarDeEscucharToken();
      dejarDeEscucharAvisos();
    };
  }, [user]);

  /**
   * Login real contra POST /api/v1/auth/login. El backend responde el perfil y devuelve el
   * identificador de sesión en el header X-Auth-Token, que apiClient guarda solo.
   *
   * Los errores se dejan salir tal cual (ApiError con su status): LoginScreen decide el mensaje.
   * Tragarlos acá y devolver `false` fue lo que hacía el mock, y borra la diferencia entre
   * "contraseña incorrecta" y "el servidor no responde", que para quien usa la app no es lo mismo.
   */
  const login = useCallback(async (email: string, pass: string) => {
    const api = await authApi.iniciarSesion(email, pass);
    await alarmasListas(api.id);
    setUser(aUsuario(api));
    // Se resetea en el mismo tick que `setUser` (sin ningún `await` entre medio), así que React
    // los aplica en el mismo render: nunca hay un frame con `user` seteado y `onboardingResuelto`
    // todavía en `true` de una sesión anterior.
    setOnboardingResuelto(false);
    try {
      const completado = await resolverGateDeIngreso();
      setIsOnboardingCompleted(completado);
      setOnboardingResuelto(true);
      // Spec 048 (FR-002): desde el primer ingreso, la próxima vez se puede entrar sin señal.
      const token = getTokenSesion();
      if (token) void guardarPerfil(token, api, completado);
    } catch (e) {
      // 403 = cuenta suspendida (ver resolverOnboardingCompletado): se deshace el login para que
      // LoginScreen lo trate igual que credenciales rechazadas (mensajeDeError ya sabe mostrar
      // "Tu cuenta no está habilitada para ingresar." para un ApiError con esProhibido), en vez
      // de dejar a la persona "adentro" a medias con una cuenta que no puede usar la app.
      setUser(null);
      setTokenSesion(null);
      throw e;
    }
    return true;
  }, []);

  /**
   * Login real con Google (Authorization Code + PKCE contra POST /api/v1/auth/social).
   *
   * Devuelve el resultado en crudo y no un booleano porque las respuestas del backend no se
   * reducen a "entró / no entró": dos dejan una solicitud esperando aprobación de un ADMIN y
   * otra manda a la persona a su contraseña. Achatarlas a `false` obliga a la pantalla a
   * adivinar qué pasó. `null` es que cerró el navegador — una decisión, no un error.
   */
  const loginWithGoogle = useCallback(async () => {
    const resultado = await loginConGoogle();
    if (resultado?.tipo === 'SESION') {
      await alarmasListas(resultado.usuario.id);
      setUser(aUsuario(resultado.usuario));
      setOnboardingResuelto(false);
      // El backend solo devuelve sesión si la cuenta ya existe y está aprobada — pero "ya existe"
      // no es lo mismo que "ya completó el onboarding" (pudo haberse creado por invitación de un
      // admin sin pasar por la Ficha Inicial todavía). Mismo bug que tenía `login`, mismo arreglo:
      // se pregunta al backend en vez de asumir. Ver `resolverOnboardingCompletado`.
      try {
        const completado = await resolverGateDeIngreso();
        setIsOnboardingCompleted(completado);
        setOnboardingResuelto(true);
      } catch (e) {
        setUser(null);
        setTokenSesion(null);
        throw e;
      }
    }
    return resultado;
  }, []);

  const loginWithApple = useCallback(async () => {
    await esperaSimulada(600);
    setUser(USUARIO_DEMO_APPLE);
    setIsOnboardingCompleted(false);
    setOnboardingResuelto(true);
    return true;
  }, []);

  /** Manda el código de 6 dígitos al correo (POST /api/v1/auth/email-verification/send). */
  const sendOtp = useCallback(async (email: string) => {
    await authApi.enviarCodigoVerificacion(email);
    return true;
  }, []);

  const verifyOtp = useCallback(async (name: string, email: string, otp: string) => {
    await esperaSimulada(600);
    if (otp.length === 6) {
      setUser({
        id: 'demo-otp',
        name: name.trim() || email.split('@')[0] || 'Miembro Renaser',
        email: email.trim(),
        role: 'TRAINEE',
        status: 'ACTIVE',
        avatarUrl: null,
      });
      setIsOnboardingCompleted(false);
      setOnboardingResuelto(true);
      return true;
    }
    throw new Error('Código OTP inválido');
  }, []);

  const register = useCallback(async (name: string, email: string, _pass: string) => {
    await esperaSimulada(500);
    setUser({
      id: 'demo-register',
      name: name.trim() || 'Miembro Renaser',
      email: email.trim(),
      role: 'TRAINEE',
      status: 'ACTIVE',
      avatarUrl: null,
    });
    setIsOnboardingCompleted(false);
    setOnboardingResuelto(true);
    return true;
  }, []);

  const refrescarPerfil = useCallback(async () => {
    const api = await authApi.miPerfil();
    setUser(aUsuario(api));
  }, []);

  const actualizarPerfil = useCallback(async (datos: authApi.DatosActualizarPerfil) => {
    await authApi.actualizarMiPerfil(datos);
    await refrescarPerfil();
  }, [refrescarPerfil]);

  const completeOnboarding = useCallback((data?: FichaInicialData) => {
    if (data) {
      setFichaData(data);
    }
    // Se refleja en el estado local ANTES de la llamada de red: es lo que hace que
    // `RootNavigator` reaccione al instante y muestre Home sin esperar al servidor.
    setIsOnboardingCompleted(true);
    // POST /onboarding/complete en el backend, sin esperarlo (fire-and-forget): si falla, la
    // persona ya está en Home igual — es preferible eso a dejarla atascada en un flujo que ya
    // terminó de llenar. Si el usuario vuelve a abrir la app después y esta llamada no llegó a
    // guardarse, `resolverOnboardingCompletado` volverá a preguntar y mostrará el flujo otra vez;
    // no hay pérdida de datos, solo tendría que repetirlo.
    void onboardingApi.completarOnboarding().catch(e => {
      console.warn('No se pudo confirmar el onboarding completo en el backend:', e);
    });
  }, []);

  const restartOnboarding = useCallback(() => {
    setIsOnboardingCompleted(false);
  }, []);

  // Demo Login: usuario existente con onboarding culminado (va directo a Home). Sin backend.
  const demoLogin = useCallback(() => {
    setUser(USUARIO_DEMO_EXISTENTE);
    setIsOnboardingCompleted(true);
    setOnboardingResuelto(true);
  }, []);

  // Demo New User: para recorrer el Onboarding entero desde cero. Sin backend.
  const demoNewUser = useCallback(() => {
    setUser(USUARIO_DEMO_NUEVO);
    setIsOnboardingCompleted(false);
    setOnboardingResuelto(true);
  }, []);

  /**
   * «Ver como» (spec 002, fase 2, §5). Entrar: la sesión de Soporte TI y su perfil se guardan aparte ANTES de cambiarse,
   * así salir siempre puede volver, aun sin red. Las alarmas locales se tratan como un cambio de cuenta (E-413): las de
   * la cuenta de prueba no quedan sonando al volver.
   */
  const entrarAVerComo = useCallback(async (eleccion: EleccionVerComo, etiqueta: string) => {
    const tokenSoporte = getTokenSesion();
    const usuarioSoporte = user;
    if (!tokenSoporte || !usuarioSoporte) throw new Error('No hay una sesión de Soporte TI para guardar.');
    const prueba = await abrirSesionDePrueba(eleccion);
    const nombre = prueba.nombreDelRol ?? etiqueta;
    await guardarVerComo({ tokenSoporte, usuarioSoporte, tokenDePrueba: prueba.token, etiqueta: nombre, venceEn: prueba.venceEn });
    conexionChat.cerrarTodo();
    // Solo lectura desde ya: ninguna escritura de fondo sale con la sesión de prueba (D-273).
    ponerModoSoloLectura(true);
    setTokenSesion(prueba.token);
    let api: Awaited<ReturnType<typeof authApi.perfilActual>>;
    try {
      api = await authApi.perfilActual();
    } catch (e) {
      // No se pudo ni leer la cuenta de prueba: se vuelve a la de Soporte TI como si nada.
      ponerModoSoloLectura(false);
      setTokenSesion(tokenSoporte);
      await olvidarVerComo();
      void cerrarSesionDePrueba(prueba.token);
      throw e;
    }
    await alarmasListas(api.id).catch(() => undefined);
    setVerComo({ etiqueta: nombre, venceEn: prueba.venceEn });
    setUser(aUsuario(api));
    setOnboardingResuelto(false);
    try {
      setIsOnboardingCompleted(await resolverGateDeIngreso());
    } catch {
      setIsOnboardingCompleted(true);
    }
    setOnboardingResuelto(true);
  }, [user]);

  const salirDeVerComo = useCallback(async () => {
    const guardado = verComoActual();
    if (!guardado) {
      setVerComo(null);
      return;
    }
    void cerrarSesionDePrueba(guardado.tokenDePrueba);
    conexionChat.cerrarTodo();
    ponerModoSoloLectura(false);
    setTokenSesion(guardado.tokenSoporte);
    await olvidarVerComo();
    await alarmasListas(guardado.usuarioSoporte.id).catch(() => undefined);
    setVerComo(null);
    setUser(guardado.usuarioSoporte);
    setIsOnboardingCompleted(true);
    setOnboardingResuelto(true);
    // El perfil se pone al día por detrás; sin red, queda el guardado.
    void authApi.perfilActual().then(api => setUser(aUsuario(api)), () => undefined);
  }, []);
  /* El oyente de la sesión vencida se registra una sola vez: llama a la versión vigente por esta referencia. */
  const volverDeVerComoRef = useRef(salirDeVerComo);
  volverDeVerComoRef.current = salirDeVerComo;

  const logout = useCallback(() => {
    /* Cerrar sesión en «ver como» cierra las dos: la de prueba (en el servidor, si se puede) y la de Soporte TI, que
       se restaura un instante para que `cerrarSesion` la cierre a ella. */
    const enVerComo = verComoActual();
    if (enVerComo) {
      void cerrarSesionDePrueba(enVerComo.tokenDePrueba);
      ponerModoSoloLectura(false);
      setTokenSesion(enVerComo.tokenSoporte);
      void olvidarVerComo();
      setVerComo(null);
    }
    // Se limpia el estado local sin esperar al servidor: cerrar sesión nunca debe poder fallar
    // desde el punto de vista de quien usa la app. authApi ya descarta el token igual.
    //
    // El socket del chat se corta ACÁ y no en la pantalla: lleva el token de quien se está
    // yendo, y el servidor cuenta esa conexión como "en línea". Sin esto, alguien que cierra
    // sesión seguiría figurando conectado para sus compañeros hasta que el sistema operativo
    // se dignara a cerrar el socket.
    conexionChat.cerrarTodo();
    // E-413: las alarmas locales son de esta cuenta; al salir se cancelan todas. Quien entre después
    // espera a que termine (`alarmasListas`).
    soltando = soltarAlarmasDeLaCuenta().catch(() => undefined);
    // Spec 042: el GPS de una carrera en curso no sigue sin sesión (la carrera queda guardada por cuenta en el teléfono), y se borra
    // el último centro del mapa guardado (privacidad, 2026-11-06).
    void apagarLaCarreraAlSalir().catch(() => undefined);
    // Lo que se escribía en el Código Renaser a medias es de quien se va: no queda en un teléfono sin sesión (2026-11-03).
    void borrarBorradoresDelRadar();
    void authApi.cerrarSesion().catch(() => undefined);
    // Spec 048 (FR-009): lo guardado para entrar sin señal es de quien se va.
    void olvidarPerfilGuardado();
    // Spec 048 (D11): lo que esperaba enviarse es de quien se va (ya se le avisó, `salirAvisandoPendientes`).
    const cuentaQueSale = cuentaDeLaSesion();
    if (cuentaQueSale) {
      void borrarCola(cuentaQueSale);
      // Fase 3 (P9): los avisos de lo que no se aplicó también son de quien se va.
      void borrarAvisos(cuentaQueSale);
    }
    ponerCuentaActual(null);
    void borrarLecturasGuardadas();
    setRevalidarSinRed(false);
    setUser(null);
    setIsOnboardingCompleted(false);
    setOnboardingResuelto(false);
    setFichaData(null);
    olvidarRutaPendiente();
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      sesionCargando,
      isOnboardingCompleted,
      onboardingResuelto,
      fichaData,
      login,
      register,
      loginWithGoogle,
      loginWithApple,
      sendOtp,
      verifyOtp,
      actualizarPerfil,
      refrescarPerfil,
      completeOnboarding,
      restartOnboarding,
      demoLogin,
      demoNewUser,
      logout,
      verComo,
      entrarAVerComo,
      salirDeVerComo,
    }),
    [
      user,
      sesionCargando,
      isOnboardingCompleted,
      onboardingResuelto,
      fichaData,
      login,
      register,
      loginWithGoogle,
      loginWithApple,
      sendOtp,
      verifyOtp,
      actualizarPerfil,
      refrescarPerfil,
      completeOnboarding,
      restartOnboarding,
      demoLogin,
      demoNewUser,
      logout,
      verComo,
      entrarAVerComo,
      salirDeVerComo,
    ]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const context = useContext(AuthCtx);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
}

export { ApiError };
