import { fuentes } from '../theme/fuentes';
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  ActivityIndicator,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type TargetedEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { useSystemBackHandler } from '../hooks/useSystemBackHandler';
import { useAuth } from '../context/AuthContext';
import { ApiError, mensajeDeError } from '../services/http/apiClient';
import { Icon } from '../components/Icon';
import { MicroLabel } from '../components/ui';
import { Presionable } from '../components/Presionable';
import { tacto } from '../utils/tacto';
import {
  useRegistroConOtp,
  validarContrasenaNueva,
  MIN_CONTRASENA,
} from '../features/auth/hooks/useRegistroConOtp';
import { useRecuperacionContrasena } from '../features/auth/hooks/useRecuperacionContrasena';
import { useDisponibilidadCorreo } from '../features/auth/hooks/useDisponibilidadCorreo';
import { CodigoOtpInput, LARGO_CODIGO } from '../features/auth/components/CodigoOtpInput';
import { desplazamientoParaVerElCampo } from '../features/auth/utils/campoBajoElTeclado';
import { CampoDelIngreso, MensajeBajoElCampo } from '../features/auth/components/CampoDelIngreso';
import { BotonDelIngreso } from '../features/auth/components/BotonDelIngreso';
import { EntradaEscalonada } from '../features/auth/components/EntradaEscalonada';
import { RegistroPorPasos } from '../features/auth/components/RegistroPorPasos';
import { MarcoDelIngreso } from '../features/auth/components/MarcoDelIngreso';
import { TituloDelIngreso } from '../features/auth/components/TituloDelIngreso';
import { tieneFormaDeCorreo } from '../features/auth/utils/formaDeCorreo';
import { ANCHO_DEL_INGRESO, ES_VENTANA_BAJA, tamanoDeAureo, useMargenDelIngreso } from '../features/auth/hooks/useMargenDelIngreso';
import { Aureo } from '../features/fenix/components/Aureo';
import { ListoDelRegistro } from '../features/auth/components/ListoDelRegistro';
import {
  pasosDelRegistro,
  primerPasoIncompleto,
  primerNombre,
  indiceAnterior,
  indiceSiguiente,
  validarPasoDelRegistro,
  type ErrorDePaso,
} from '../features/auth/utils/registroPorPasos';
import { useSacudida } from '../features/auth/hooks/useSacudida';
import { abrirPoliticaDePrivacidad } from '../features/legal/enlacesLegales';
import { validarWhatsapp } from '../features/onboarding/data/pasosFicha';
import { codigoPorWhatsAppDisponible, comprobarNumeroDelRegistro } from '../features/auth/api/codigoPorWhatsAppApi';
import { useOfertaDeWhatsApp } from '../features/auth/hooks/useOfertaDeWhatsApp';
import { EnlaceDeWhatsApp, LineaDeWhatsApp } from '../features/auth/components/EnlaceDeWhatsApp';
import { WHATSAPP_INICIAL } from '../features/auth/utils/codigoPorWhatsApp';

/**
 * `forgot` → `forgot_otp` → `forgot_new_password` es la recuperación de contraseña dentro de la
 * app (D-102): correo, código de 6 dígitos, contraseña nueva, y de vuelta al login. Reemplaza al
 * `forgot_sent` de antes, que solo decía "revisa tu bandeja" y esperaba un link hacia un
 * frontend web que no existe.
 */
type AuthStep =
  | 'form'
  | 'forgot'
  | 'forgot_otp'
  | 'forgot_new_password'
  | 'social_confirmar'
  | 'solicitud_enviada';
/** `register` es la vista «Solicitar acceso» (antes la pestaña «Crear cuenta»). */
type Tab = 'login' | 'register';
/** Bajo qué campo va el mensaje de error del formulario; `null`, al final de los campos. */
type CampoDelError = 'email' | 'password' | 'confirm' | null;

/** Menos que esto no es un teclado en pantalla (ver `tecladoAbierto`). */
const ALTO_MINIMO_DE_UN_TECLADO = 120;

/** Aire bajo el campo enfocado en el formulario: lo que mide «¿Olvidaste tu contraseña?» y su separación. */
const MARGEN_EN_EL_FORMULARIO = 56;

/**
 * El nodo nativo que viaja en el `onFocus` de un `TextInput`. Se saca del tipo del evento en vez
 * de importarlo de las entrañas de React Native para no atarse a una ruta interna: es el mismo
 * objeto, y lo único que se le pide es `measureInWindow`.
 */
type CampoMedible = Exclude<NativeSyntheticEvent<TargetedEvent>['target'], number | undefined>;

export default function LoginScreen() {
  /* Sin botón de luna desde el 2026-10-05: el modo oscuro se elige en Yo. */
  const { c, t } = useTheme();
  const { horizontalPadding } = useMargenDelIngreso();
  const { height: altoDeLaVentana } = useWindowDimensions();
  const {
    login,
    register,
    loginWithGoogle,
    // Sigue en el destructure aunque el boton de Apple este retirado: `handleSocialLogin`
    // conserva su rama 'apple' para cuando vuelva (ver el comentario del bloque quitado).
    loginWithApple,
  } = useAuth();

  // El alta real (OTP + solicitud pendiente de aprobación) vive en su propio hook: la pantalla
  // solo decide qué mostrar, no en qué orden se llaman los tres endpoints del backend.
  const {
    accountRequestId,
    estadoSolicitud,
    enviarCodigo,
    reenviarCodigo,
    confirmarCodigo,
    crearSolicitud,
    confirmarRegistroSocial,
    consultarEstado,
  } = useRegistroConOtp();

  // La recuperación de contraseña (código + contraseña nueva, D-102) sigue el mismo criterio:
  // el hook conoce el orden de los tres endpoints, la pantalla solo decide qué mostrar.
  const recuperacion = useRecuperacionContrasena();

  // Navigation / Step state
  const [step, setStep] = useState<AuthStep>('form');
  const [activeTab, setActiveTab] = useState<Tab>('login');
  const enRecuperacion = step === 'forgot' || step === 'forgot_otp' || step === 'forgot_new_password';

  // Form fields
  // Nombres y apellidos se piden por separado porque así los lee y corrige la persona; el
  // backend sigue recibiendo un solo `fullName` y la concatenación la hace el hook del alta.
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [email, setEmail] = useState('');
  /* Spec 043: el WhatsApp de «Solicitar acceso», solo si el servidor ofrece mandar el código por ahí (`canalWhatsapp`). Sin el canal, o contra un
     backend anterior, el formulario es el de siempre (FR-013). */
  const [whatsapp, setWhatsapp] = useState(WHATSAPP_INICIAL);
  const [canalWhatsapp, setCanalWhatsapp] = useState(false);
  useEffect(() => {
    let vigente = true;
    // Solo se toca el estado si hay canal: sin canal (lo de siempre) no hay ni un render de más.
    void codigoPorWhatsAppDisponible().then(disponible => {
      if (vigente && disponible) setCanalWhatsapp(true);
    });
    return () => {
      vigente = false;
    };
  }, []);
  /* «¿No te llegó? Envíamelo por WhatsApp» a los 60 s de abrir la pantalla del código (FR-012). En el alta va al número que se escribió; en la
     recuperación, al guardado de la cuenta, sin mostrarlo (FR-008, FR-009). */
  /* «Solicitar acceso» por pasos (spec 052): en qué paso va, lo que falta en él y si aceptó los términos. Viven acá, en la raíz del flujo,
     para que ir y volver (o abrir el teclado) no pierda nada. */
  const [pasoDelRegistro, setPasoDelRegistro] = useState(0);
  const [errorDelPaso, setErrorDelPaso] = useState<ErrorDePaso | null>(null);
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const pasosDeRegistro = pasosDelRegistro(canalWhatsapp);
  const indiceDelPaso = Math.min(pasoDelRegistro, pasosDeRegistro.length - 1);
  /* El token que devuelve el servidor al validar el código (spec 052): el contacto queda verificado ANTES de pedir la contraseña, y la
     solicitud se crea al final con este token. Cambiar el correo lo invalida. */
  const [tokenDeVerificacion, setTokenDeVerificacion] = useState<string | null>(null);
  const indiceDelVerificar = pasosDeRegistro.indexOf('verificar');
  const enVerificacion = step === 'form' && activeTab === 'register' && pasosDeRegistro[indiceDelPaso] === 'verificar';
  const whatsappDelAlta = useOfertaDeWhatsApp({
    flujo: 'registro',
    disponible: canalWhatsapp,
    enLaPantallaDelCodigo: enVerificacion,
    email,
    whatsapp,
  });
  const whatsappDeLaRecuperacion = useOfertaDeWhatsApp({
    flujo: 'recuperacion',
    disponible: canalWhatsapp,
    enLaPantallaDelCodigo: step === 'forgot_otp',
    email,
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  /* ==========================================================================================
     QUE EL TECLADO NO TAPE EL CAMPO QUE SE ESTÁ LLENANDO (2026-09-21)

     BUG: en "Crear cuenta", al tocar Contraseña el teclado subía y se comía el campo — no se veía
     lo que se escribía — y Confirmar contraseña quedaba directamente abajo del teclado. En
     "Iniciar sesión" pasaba lo mismo en pantallas cortas, porque el formulario es el mismo.

     Eran DOS cosas, no una:

     1. El `KeyboardAvoidingView` de abajo tenía `behavior` sólo en iOS (`Platform.OS === 'ios' ?
        'padding' : undefined`). Con `behavior` en `undefined` ese componente no hace absolutamente
        nada: devuelve un `View` pelado. Andaba igual mientras Android encogía la ventana al abrir
        el teclado, y desde que el modo edge-to-edge es obligatorio (Android, SDK 54+) eso ya no
        pasa: la app sigue dibujando debajo del teclado. Es el mismo arreglo que ya se hizo en el
        chat de Comunidad y en RENASIA — acá quedó sin hacer porque nadie había reportado el login.

     2. Aun con el área achicada, el formulario NO se mueve solo. El campo deja de estar tapado
        pero sigue estando abajo del pliegue, así que habría que arrastrar con el dedo mientras se
        escribe. El scroll nativo al hijo enfocado tampoco lo resuelve: Android lo decide en el
        momento del foco, cuando el teclado todavía no subió y el campo se ve perfecto.

     Por eso además de arreglar el `KeyboardAvoidingView` se lleva la lista hasta el campo. El
     disparador es el cambio de alto de la propia lista, no un evento de teclado: cuando el área
     se achica —la encoja el `KeyboardAvoidingView` o la encoja el sistema— hay que reacomodar, y
     así la misma cuenta sirve en las dos situaciones. Y se mide el área visible de verdad en vez
     de calcularla desde la posición del teclado, así el resultado no depende de que el
     `keyboardVerticalOffset` de más abajo esté fino al píxel.
     ========================================================================================== */
  const insets = useSafeAreaInsets();
  const listaRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const campoEnfocado = useRef<CampoMedible | null>(null);
  const desplazamientoDeLaLista = useRef(0);
  const altoDeLaLista = useRef(0);

  /**
   * Corre la lista, si hace falta, hasta que el campo enfocado entre entero en lo que queda
   * visible. `altoVisible` llega desde `onLayout` porque ése es el alto definitivo que calculó el
   * motor de layout; medirlo con `measureInWindow` en ese mismo instante daría un valor a mitad de
   * la animación con la que sube el teclado.
   */
  const asegurarCampoVisible = (altoVisible?: number) => {
    const lista = listaRef.current;
    const campo = campoEnfocado.current;
    /* El `ScrollView` de React Native no se mide a sí mismo: hay que pedirle el nodo nativo, que
       además es el que corresponde: su recuadro es el área visible, no el alto del contenido. */
    const nodoDeLaLista = lista?.getNativeScrollRef();
    if (!lista || !campo || !nodoDeLaLista) return;
    nodoDeLaLista.measureInWindow((_x, listaY, _ancho, listaAlto) => {
      campo.measureInWindow((_campoX, campoY, _campoAncho, campoAlto) => {
        const destino = desplazamientoParaVerElCampo(
          { y: campoY, alto: campoAlto },
          { y: listaY, alto: altoVisible ?? listaAlto },
          desplazamientoDeLaLista.current,
          // En el login, bajo la contraseña está «¿Olvidaste tu contraseña?» (44 px de alto
          // táctil): con el teclado arriba también tiene que verse, no quedar justo bajo el pliegue.
          step === 'form' ? MARGEN_EN_EL_FORMULARIO : undefined,
        );
        if (destino !== null) lista.scrollTo({ y: destino, animated: true });
      });
    });
  };

  /**
   * Reemplaza al `onFocus` de una línea que tenían los campos: además de prender el borde
   * dorado, guarda el nodo para poder medirlo. Acomoda de una cuando el teclado YA estaba abierto
   * (pasar de un campo al siguiente): ahí no va a haber cambio de alto que dispare el reacomodo.
   */
  const enfocarCampo = (nombre: string, evento: NativeSyntheticEvent<TargetedEvent>) => {
    setFocusedField(nombre);
    /* El `target` del evento es el nodo nativo del campo. La comprobación no es ceremonia: en la
       arquitectura vieja de React Native ahí venía un número, y esta pantalla es la puerta de
       entrada a la app — si algún día llegara algo que no se puede medir, lo que corresponde es
       quedarse sin el reacomodo, no reventar el login. */
    const nodo = evento.target;
    campoEnfocado.current =
      typeof nodo === 'object' && nodo !== null && typeof nodo.measureInWindow === 'function'
        ? nodo
        : null;
    asegurarCampoVisible();
  };

  /* Con el teclado arriba el pie muestra sólo el botón: «¿No tienes cuenta? Solicitar acceso» no
     sirve mientras se escribe y le quita 48 px a lo que se está llenando. Se escucha el teclado
     (dos eventos por apertura, no por cuadro) y no se anima nada: aparece y desaparece con él. */
  const [tecladoAbierto, setTecladoAbierto] = useState(false);
  useEffect(() => {
    /* Sólo cuenta un teclado de verdad. Con un teclado físico (o en el emulador), Gboard muestra
       una barrita flotante que también dispara `keyboardDidShow`, con un alto chico: por ella no
       se esconde nada. */
    const alAbrir = Keyboard.addListener('keyboardDidShow', evento =>
      setTecladoAbierto(evento.endCoordinates.height > ALTO_MINIMO_DE_UN_TECLADO),
    );
    const alCerrar = Keyboard.addListener('keyboardDidHide', () => setTecladoAbierto(false));
    return () => {
      alAbrir.remove();
      alCerrar.remove();
    };
  }, []);

  const alDesplazarLaLista = (evento: NativeSyntheticEvent<NativeScrollEvent>) => {
    desplazamientoDeLaLista.current = evento.nativeEvent.contentOffset.y;
  };

  const desenfocarCampo = () => {
    setFocusedField(null);
    campoEnfocado.current = null;
  };

  /**
   * La lista cambió de alto. Sólo interesa cuando ENCOGIÓ: eso es el teclado apareciendo. Cuando
   * crece —el teclado se fue— no se toca nada, para no arrancarle el contenido de los ojos a
   * alguien que acaba de cerrar el teclado a propósito.
   */
  const alAcomodarLaLista = (evento: LayoutChangeEvent) => {
    const alto = evento.nativeEvent.layout.height;
    const encogio = altoDeLaLista.current > 0 && alto < altoDeLaLista.current;
    altoDeLaLista.current = alto;
    if (encogio) asegurarCampoVisible(alto);
  };

  // Aviso en vivo de disponibilidad del correo, solo en la pestaña de crear cuenta: en login
  // no ayuda a nadie saber si un correo existe. Se le pasa string vacío fuera de esa pestaña
  // para que el hook quede en 'idle' sin consultar nada.
  const disponibilidadCorreo = useDisponibilidadCorreo(activeTab === 'register' ? email : '');

  // Segundo paso del alta social (D-65): credencial de un solo uso, válida 10 minutos, que
  // llega en el 202 de `POST /auth/social` y hay que reenviar tal cual a `/social/complete`.
  // Nunca se loguea ni se persiste: si la persona cierra la app en el medio, se pierde el paso
  // y tiene que rehacer el login con el proveedor — comportamiento correcto, no un bug.
  const [registroPendienteToken, setRegistroPendienteToken] = useState<string | null>(null);

  // OTP state
  const [otpCode, setOtpCode] = useState('');
  const [resendTimer, setResendTimer] = useState(45);
  const [canResend, setCanResend] = useState(false);
  const otpInputRef = useRef<TextInput>(null);

  /* La tecla de acción del teclado lleva al campo siguiente («Siguiente») y, en el último, envía
     («Ir»), como en cualquier formulario de una app (2026-10-05). Antes todos los campos mostraban
     el tilde de «listo», que sólo cerraba el teclado: había que buscar el botón con el dedo. */
  const correoRef = useRef<TextInput>(null);
  const confirmarRef = useRef<TextInput>(null);
  const contrasenaRef = useRef<TextInput>(null);

  // UI state
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | 'apple' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [campoDelError, setCampoDelError] = useState<CampoDelError>(null);
  const sacudida = useSacudida();

  /**
   * El ingreso no se pudo: el mensaje va debajo del campo que hay que corregir, el borde de ese
   * campo pasa a rojo, el bloque de campos se sacude y el teléfono vibra con el patrón de error,
   * todo en el mismo instante (`apple-design` §13: causa y respuesta en el mismo cuadro). La
   * vibración nunca va sola: muchos teléfonos la tienen apagada.
   */
  const rechazarIngreso = (mensaje: string, campo: CampoDelError) => {
    setErrorMessage(mensaje);
    setCampoDelError(campo);
    tacto.error();
    sacudida.sacudir();
    /* Con el teclado arriba, el mensaje nuevo empuja «¿Olvidaste tu contraseña?» bajo el pliegue
       (visto en el emulador): se lleva la lista hasta el final, que es justo el mensaje y ese
       enlace. Sin teclado el formulario entra entero y esto no mueve nada. */
    setTimeout(() => listaRef.current?.scrollToEnd({ animated: true }), 60);
  };

  /** Lo mismo en la recuperación y en el código. Con el teclado arriba, el aviso del último campo quedaba medio tapado por el botón. */
  const fallar = (mensaje: string, campo: CampoDelError = null) => {
    setErrorMessage(mensaje);
    setCampoDelError(campo);
    tacto.error();
    sacudida.sacudir();
    if (campo === null || campo === 'confirm') setTimeout(() => listaRef.current?.scrollToEnd({ animated: true }), 60);
  };

  /**
   * Pasar entre «Iniciar sesión» y «Solicitar acceso» (el pie, la flecha de arriba y el atrás del
   * sistema). Hace lo mismo que hacían las pestañas: cambia la vista y limpia los avisos, sin
   * borrar lo que la persona ya escribió.
   */
  const irA = (pestana: Tab) => {
    setActiveTab(pestana);
    setErrorMessage(null);
    setSuccessMessage(null);
    setCampoDelError(null);
  };

  // Timer for OTP resend — el mismo para el código del alta y el de la recuperación.
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if ((enVerificacion || step === 'forgot_otp') && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, enVerificacion, resendTimer]);

  const handleReturnToLogin = () => {
    setStep('form');
    setActiveTab('login');
    setOtpCode('');
    setErrorMessage(null);
    setSuccessMessage(null);
    setCampoDelError(null);
    // Es una credencial de un solo uso: si la persona abandona el formulario de confirmación
    // social, no queda nada creado (el backend lo vence solo a los 10 minutos) y acá tampoco
    // debería seguir viviendo en memoria.
    setRegistroPendienteToken(null);
    // Mismo criterio para el token de reset (D-102), y los campos de contraseña se comparten
    // entre el alta y la contraseña nueva: no deben quedar cargados al volver al login.
    recuperacion.reiniciar();
    setPassword('');
    setConfirmPassword('');
    setPasoDelRegistro(0);
    setErrorDelPaso(null);
    setAceptaTerminos(false);
    setTokenDeVerificacion(null);
  };

  /**
   * El gesto lateral del sistema retrocede UN paso y nunca cierra la app (regla §6 de .arnes/AGENTS.md). En la
   * recuperación, "un paso atrás" desde el código o desde la contraseña nueva es volver a pedir
   * el código: el que se tipeó ya quedó consumido en el backend, así que mostrar de nuevo las
   * casillas sería mentir. Para el resto de subpantallas, atrás es el login.
   */
  const handleBack = () => {
    if (step === 'forgot_otp' || step === 'forgot_new_password') {
      setErrorMessage(null);
      setSuccessMessage(null);
      setCampoDelError(null);
      setOtpCode('');
      setPassword('');
      setConfirmPassword('');
      recuperacion.reiniciar();
      setStep('forgot');
      return;
    }
    handleReturnToLogin();
  };

  /** Atrás dentro de «Solicitar acceso»: el paso anterior (sin repetir el código ya verificado), o el login si era el primero. */
  const volverEnElRegistro = () => {
    setErrorDelPaso(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setOtpCode('');
    const anterior = indiceAnterior(pasosDeRegistro, indiceDelPaso, tokenDeVerificacion !== null);
    if (anterior !== null) setPasoDelRegistro(anterior);
    else irA('login');
  };

  // Interceptar gestos táctiles de retroceso en cualquier subpantalla (OTP, recuperación, etc.).
  // Desde que «Solicitar acceso» es una vista y no una pestaña (2026-10-05), atrás desde ahí vuelve
  // al login en vez de salir de la app.
  useSystemBackHandler(() => {
    if (step !== 'form') {
      handleBack();
      return true;
    }
    if (activeTab === 'register') {
      volverEnElRegistro();
      return true;
    }
    return false;
  }, step !== 'form' || activeTab === 'register');

  const datosDelRegistro = { nombres, apellidos, email, whatsapp, contrasena: password, aceptaTerminos };
  const reglaDelWhatsapp = validarWhatsapp;

  /** Pide el código al correo (con la comprobación de correo libre) y muestra la pantalla del código. Un 409 es del correo: vuelve a su paso. */
  const pedirElCodigo = async (indiceDeLaVerificacion: number) => {
    try {
      setLoading(true);
      await enviarCodigo(email);
      setPasoDelRegistro(indiceDeLaVerificacion);
      setResendTimer(45);
      setCanResend(false);
      setOtpCode('');
      setErrorMessage(null);
      setSuccessMessage(null);
      setTimeout(() => otpInputRef.current?.focus(), 300);
    } catch (error) {
      const mensaje = mensajeDeError(error, 'Error al enviar el código de confirmación');
      if (error instanceof ApiError && error.status === 409) {
        setPasoDelRegistro(pasosDeRegistro.indexOf('correo'));
        setErrorDelPaso({ campo: 'email', mensaje });
      } else {
        setErrorDelPaso({ campo: 'general', mensaje });
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * El paso del WhatsApp (spec 051, FR-019): pregunta al servidor si el número ya es de otra cuenta. Si lo es (o el servidor pone un tope), dice su
   * motivo bajo el campo y devuelve `false`: no se avanza. El botón queda apagado mientras viaja el pedido (`loading`).
   */
  const numeroDelRegistroLibre = async (): Promise<boolean> => {
    try {
      setLoading(true);
      await comprobarNumeroDelRegistro(whatsapp);
      return true;
    } catch (error) {
      setErrorDelPaso({ campo: 'whatsapp', mensaje: mensajeDeError(error, 'No pudimos comprobar tu número. Inténtalo de nuevo.') });
      return false;
    } finally {
      setLoading(false);
    }
  };

  /**
   * «Continuar» / «Crear mi cuenta» de «Solicitar acceso»: valida SOLO el paso actual (diciendo qué falta) y avanza. Antes del paso del
   * código pide el código al correo; en el último, con el contacto ya verificado, crea la solicitud con el token (spec 052).
   */
  const continuarElRegistro = async () => {
    if (loading) return;
    const paso = pasosDeRegistro[indiceDelPaso];
    const error = validarPasoDelRegistro(paso, datosDelRegistro, reglaDelWhatsapp);
    if (error) {
      setErrorDelPaso(error);
      return;
    }
    if (paso === 'correo' && disponibilidadCorreo === 'tomado') {
      setErrorDelPaso({ campo: 'email', mensaje: 'Ese correo ya tiene una cuenta. Puedes iniciar sesión.' });
      return;
    }
    setErrorDelPaso(null);
    const verificado = tokenDeVerificacion !== null;
    if (paso === 'whatsapp' && !(await numeroDelRegistroLibre())) return;
    if (indiceDelPaso < pasosDeRegistro.length - 1) {
      const siguiente = indiceSiguiente(pasosDeRegistro, indiceDelPaso, verificado);
      if (pasosDeRegistro[indiceDelPaso + 1] === 'verificar' && !verificado) {
        await pedirElCodigo(indiceDelPaso + 1);
      } else {
        setPasoDelRegistro(siguiente);
      }
      return;
    }
    // Último paso (contraseña y términos): repaso de todo y, solo con el contacto verificado, se crea la solicitud.
    const pendiente = primerPasoIncompleto(pasosDeRegistro, datosDelRegistro, reglaDelWhatsapp);
    if (pendiente) {
      setPasoDelRegistro(pendiente.indice);
      setErrorDelPaso(pendiente.error);
      return;
    }
    if (!tokenDeVerificacion) {
      await pedirElCodigo(indiceDelVerificar);
      return;
    }
    try {
      setLoading(true);
      await crearSolicitud(
        { nombres, apellidos, email, contrasena: password, whatsapp: canalWhatsapp ? whatsapp : undefined },
        tokenDeVerificacion,
      );
      setSuccessMessage(null);
      setStep('solicitud_enviada');
    } catch (error) {
      const mensaje = mensajeDeError(error, 'No pudimos registrar tu solicitud. Revisa tus datos e inténtalo de nuevo.');
      if (error instanceof ApiError && error.status === 409 && error.codigo === 'NUMERO_EN_USO') {
        // El número se lo quedó otra cuenta mientras tanto (spec 051, FR-017): vuelve al paso del WhatsApp con el motivo del servidor.
        setPasoDelRegistro(Math.max(pasosDeRegistro.indexOf('whatsapp'), 0));
        setErrorDelPaso({ campo: 'whatsapp', mensaje });
      } else if (error instanceof ApiError && error.status === 409) {
        setPasoDelRegistro(pasosDeRegistro.indexOf('correo'));
        setErrorDelPaso({ campo: 'email', mensaje });
      } else if (error instanceof ApiError && error.status === 400 && /verific|venci|token/i.test(mensaje)) {
        // El token de verificación venció (30 min) o ya se usó: hay que validar otro código.
        setTokenDeVerificacion(null);
        await pedirElCodigo(indiceDelVerificar);
        setErrorMessage(mensaje);
      } else {
        setErrorDelPaso({ campo: 'general', mensaje });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setCampoDelError(null);

    if (activeTab === 'register') {
      await continuarElRegistro();
    } else {
      // Iniciar sesión. Los mensajes son los de siempre; lo nuevo (2026-10-05) es DÓNDE se ven:
      // debajo del campo que hay que corregir, con la sacudida y la vibración de error. Lo que
      // responde el servidor (credenciales, cuenta suspendida, demasiados intentos…) va bajo la
      // contraseña, que es lo que la persona vuelve a escribir.
      if (!tieneFormaDeCorreo(email)) {
        rechazarIngreso('Por favor ingresa tu correo electrónico', 'email');
        return;
      }
      if (!password) {
        rechazarIngreso('Por favor ingresa tu contraseña', 'password');
        return;
      }

      try {
        setLoading(true);
        await login(email, password);
      } catch (error) {
        rechazarIngreso(mensajeDeError(error, 'No pudimos iniciar tu sesión.'), 'password');
      } finally {
        setLoading(false);
      }
    }
  };

  /**
   * Un código que el backend rechazó, o que un reenvío acaba de invalidar, no sirve para nada
   * más: se vacían las casillas y vuelve el foco al input para tipear el nuevo. Sin esto, los
   * seis dígitos viejos quedaban en pantalla y, como el `TextInput` real está oculto, la persona
   * no encontraba cómo borrarlos (reporte de prueba de campo, 2026-09-16). Lo usan el alta y la
   * recuperación de contraseña, que comparten `CodigoOtpInput`.
   */
  const descartarCodigo = () => {
    setOtpCode('');
    setTimeout(() => otpInputRef.current?.focus(), 300);
  };

  /**
   * El código del alta verifica el correo ANTES de crear nada (spec 052): el servidor lo canjea por un token y recién con él, en el
   * último paso, se crea la solicitud. Un código malo se dice con el motivo del servidor y vacía las casillas.
   */
  const handleVerifyOtp = async () => {
    setErrorMessage(null);
    if (otpCode.length !== LARGO_CODIGO) {
      fallar('Por favor ingresa los 6 dígitos del código');
      return;
    }

    try {
      setLoading(true);
      const token = await confirmarCodigo(email, otpCode);
      setTokenDeVerificacion(token);
      setSuccessMessage(null);
      setOtpCode('');
      setPasoDelRegistro(indiceDelPaso + 1);
    } catch (error) {
      fallar(mensajeDeError(error, 'Código inválido o expirado. Inténtalo de nuevo.'));
      descartarCodigo();
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResend || loading) return;
    try {
      setLoading(true);
      setErrorMessage(null);
      await reenviarCodigo(email);
      setResendTimer(45);
      setCanResend(false);
      setSuccessMessage('Te enviamos un código nuevo.');
      descartarCodigo();
    } catch (error) {
      setErrorMessage(mensajeDeError(error, 'No se pudo reenviar el código. Inténtalo más tarde.'));
    } finally {
      setLoading(false);
    }
  };

  /**
   * El `accountRequestId` es la única credencial para saber cómo viene la solicitud mientras no
   * haya sesión, así que la pantalla de acuse permite releer el estado sin salir de ahí.
   */
  const handleConsultarEstado = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      setLoading(true);
      const estado = await consultarEstado();
      if (estado) {
        setSuccessMessage(
          estado.status === 'APPROVED'
            ? 'Tu solicitud fue aprobada. Ya puedes iniciar sesión.'
            : estado.status === 'REJECTED'
            ? estado.rejectionReason || 'Tu solicitud fue rechazada.'
            : 'Tu solicitud sigue en revisión.',
        );
      }
    } catch (error) {
      setErrorMessage(mensajeDeError(error, 'No pudimos consultar el estado de tu solicitud.'));
    } finally {
      setLoading(false);
    }
  };

  /** Paso 1 de la recuperación (D-102): pedir el código de 6 dígitos al correo. */
  const handleForgotPasswordSubmit = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setCampoDelError(null);

    if (!tieneFormaDeCorreo(email)) {
      fallar('Por favor ingresa un correo electrónico válido', 'email');
      return;
    }

    try {
      setLoading(true);
      await recuperacion.enviarCodigo(email);
      setStep('forgot_otp');
      setResendTimer(45);
      setCanResend(false);
      setOtpCode('');
      // El backend responde 202 exista o no la cuenta; el mensaje tiene que decir lo mismo en
      // los dos casos, si no la pantalla revelaría qué correos están registrados.
      setSuccessMessage(null);
      setTimeout(() => otpInputRef.current?.focus(), 300);
    } catch (error) {
      fallar(mensajeDeError(error, 'No pudimos enviar el código. Intenta más tarde.'), 'email');
    } finally {
      setLoading(false);
    }
  };

  const handleResendForgotOtp = async () => {
    if (!canResend || loading) return;
    try {
      setLoading(true);
      setErrorMessage(null);
      await recuperacion.enviarCodigo(email);
      setResendTimer(45);
      setCanResend(false);
      setSuccessMessage('Te enviamos un código nuevo.');
      descartarCodigo();
    } catch (error) {
      setErrorMessage(mensajeDeError(error, 'No se pudo reenviar el código. Inténtalo más tarde.'));
    } finally {
      setLoading(false);
    }
  };

  /**
   * Paso 2: canjear el código por el token de reset. El código no cambia nada por sí solo —
   * recién con el token en mano se pide la contraseña nueva, así que la persona no tipea una
   * contraseña que después no se va a poder guardar.
   */
  const handleVerifyForgotOtp = async () => {
    setErrorMessage(null);
    if (otpCode.length !== LARGO_CODIGO) {
      fallar('Por favor ingresa los 6 dígitos del código');
      return;
    }

    try {
      setLoading(true);
      await recuperacion.verificarCodigo(email, otpCode);
      setSuccessMessage(null);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setStep('forgot_new_password');
    } catch (error) {
      fallar(mensajeDeError(error, 'Código inválido o expirado. Inténtalo de nuevo.'));
      descartarCodigo();
    } finally {
      setLoading(false);
    }
  };

  /** Paso 3: la misma regla de contraseña que el alta, validada antes de gastar la llamada. */
  const handleChangePassword = async () => {
    setErrorMessage(null);
    setCampoDelError(null);
    const errorDeValidacion = validarContrasenaNueva(password, confirmPassword);
    if (errorDeValidacion) {
      // Con la contraseña bien de largo, lo que falla es la repetición.
      fallar(errorDeValidacion, validarContrasenaNueva(password, password) ? 'password' : 'confirm');
      return;
    }

    try {
      setLoading(true);
      await recuperacion.cambiarContrasena(password);
      // De vuelta al login con el correo ya cargado: solo falta tipear la contraseña nueva.
      handleReturnToLogin();
      setSuccessMessage('Tu contraseña se actualizó. Inicia sesión con la nueva.');
    } catch (error) {
      // El token es de un solo uso: si venció o ya se usó, reintentar con la misma contraseña
      // nunca va a funcionar. El mensaje tiene que decir la única salida real.
      fallar(mensajeDeError(error, 'No pudimos cambiar tu contraseña. Vuelve a pedir un código.'));
    } finally {
      setLoading(false);
    }
  };

  /**
   * Google abre el navegador del sistema (Authorization Code + PKCE) y el backend decide qué
   * pasa: entrar, quedar en solicitud, o mandar a la persona a su contraseña. Solo una de esas
   * respuestas la saca de esta pantalla, así que las otras hay que contarlas acá o se queda
   * mirando un botón que dejó de girar sin explicación.
   */
  const handleSocialLogin = async (provider: 'google' | 'apple') => {
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      setSocialLoading(provider);
      if (provider === 'apple') {
        await loginWithApple();
        return;
      }

      const resultado = await loginWithGoogle();
      // `null` = cerró la ventana de Google. Cancelar es una decisión, no un fallo: no se dice nada.
      if (!resultado) {
        return;
      }
      // 'SESION' ya cambió el usuario en el contexto y la navegación se encarga del resto.
      if (resultado.tipo === 'REGISTRO_PENDIENTE') {
        // Identidad nueva (D-65): todavía no existe ninguna solicitud. Prellenamos el formulario
        // de confirmación con lo que devolvió Google y recién al confirmar se crea la
        // AccountRequest — el `code` de OAuth ya se gastó, así que no hay otra forma de pedir
        // estos datos que no sea un segundo paso.
        // Partimos el nombre completo en nombres/apellidos como en el alta por formulario: es
        // lo mejor que se puede hacer con un solo campo, y la persona puede corregirlo.
        const partes = resultado.fullName.trim().split(/\s+/).filter(Boolean);
        setNombres(partes[0] || '');
        setApellidos(partes.slice(1).join(' '));
        setEmail(resultado.email);
        setRegistroPendienteToken(resultado.registroPendienteToken);
        setStep('social_confirmar');
      } else if (resultado.tipo === 'SOLICITUD_EN_REVISION') {
        setSuccessMessage(
          'Ya tenías una solicitud en revisión. Te avisamos por correo apenas un administrador la apruebe.',
        );
      } else if (resultado.tipo === 'CONFLICTO_CORREO') {
        // Reintentar con Google nunca va a funcionar, así que el mensaje tiene que decir la
        // única salida real en vez de un "error al conectar" que la deje probando el mismo botón.
        setErrorMessage('Ese correo ya tiene una cuenta. Ingresa con tu contraseña.');
      }
    } catch (error) {
      setErrorMessage(
        mensajeDeError(error, `Error al conectar con ${provider === 'google' ? 'Google' : 'Apple'}`),
      );
    } finally {
      setSocialLoading(null);
    }
  };

  /**
   * Confirma el formulario que prellenó `handleSocialLogin` y recién ACÁ se crea la
   * `AccountRequest` (D-65): hasta este punto solo existe una identidad verificada por Google,
   * retenida 10 minutos en el backend. El correo no se manda —ni se puede editar, ver más
   * abajo— porque el backend lo toma del registro pendiente, nunca del cuerpo del request.
   */
  const handleConfirmarRegistroSocial = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!nombres.trim()) {
      setErrorMessage('Por favor ingresa tus nombres');
      return;
    }
    if (!apellidos.trim()) {
      setErrorMessage('Por favor ingresa tus apellidos');
      return;
    }
    if (!registroPendienteToken) {
      // No debería poder pasar (a este paso solo se llega con un token), pero sin él el POST
      // fallaría igual del lado del backend con un mensaje menos claro que este.
      setErrorMessage('Tu verificación con Google venció. Vuelve a intentar con Google.');
      return;
    }

    try {
      setLoading(true);
      await confirmarRegistroSocial({
        registroPendienteToken,
        fullName: `${nombres.trim()} ${apellidos.trim()}`,
      });
      setRegistroPendienteToken(null);
      setStep('solicitud_enviada');
    } catch (error) {
      // El token es de un solo uso: si venció o ya se usó, el `code` de OAuth original también
      // está gastado, así que la única salida real es rehacer el login con Google desde cero —
      // reintentar "Enviar solicitud" con el mismo token nunca va a funcionar. El backend ya
      // manda ese mensaje exacto en el 400 (`RegistroPendienteSocialInvalidoException`), así que
      // alcanza con mostrarlo tal cual viene.
      setErrorMessage(mensajeDeError(error, 'No pudimos completar tu registro. Intenta de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  /**
   * La pantalla del código, la misma para el alta y para recuperar la contraseña: el título, a dónde se envió, las seis casillas,
   * «¿No te llegó? Reenviar» (y a los 60 s «· Por WhatsApp», spec 043) y «Confirmar» fijo abajo (mockup del 2026-12-24).
   */
  function pantallaDelCodigo(o: {
    titulo: string;
    linea: string;
    onReenviar: () => void;
    onConfirmar: () => void;
    etiquetaConfirmar: string;
    whatsapp: ReturnType<typeof useOfertaDeWhatsApp>;
    flujo: 'registro' | 'recuperacion';
    alVolver: () => void;
    etiquetaVolver?: string;
    actual?: number;
    total?: number;
  }) {
    return (
      <MarcoDelIngreso
        alVolver={o.alVolver}
        etiquetaVolver={o.etiquetaVolver}
        actual={o.actual}
        total={o.total}
        pie={
          <BotonDelIngreso
            etiqueta="Confirmar"
            accesibilidad={o.etiquetaConfirmar}
            cargando={loading}
            apagado={otpCode.length !== LARGO_CODIGO}
            onPress={o.onConfirmar}
          />
        }
      >
        <TituloDelIngreso titulo={o.titulo} linea={o.linea} />

        <Animated.View style={sacudida.estilo}>
          <CodigoOtpInput
            variante="ingreso"
            conError={errorMessage !== null}
            codigo={otpCode}
            onChange={codigo => {
              setOtpCode(codigo);
              // Al corregir, el aviso se va.
              if (codigo.length > 0) setErrorMessage(null);
            }}
            inputRef={otpInputRef}
            segundosParaReenviar={resendTimer}
            puedeReenviar={canResend}
            onReenviar={o.onReenviar}
            deshabilitado={loading}
            otraOpcion={
              o.whatsapp.visible && o.whatsapp.estado !== 'enviado' ? (
                <EnlaceDeWhatsApp
                  flujo={o.flujo}
                  estado={o.whatsapp.estado}
                  enmascarado={o.whatsapp.enmascarado}
                  onEnviar={() => void o.whatsapp.enviar()}
                />
              ) : undefined
            }
          />
        </Animated.View>
        <LineaDeWhatsApp mensaje={o.whatsapp.mensaje} error={o.whatsapp.error} />

        {errorMessage ? (
          <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[t.small, styles.avisoDelCodigo, { color: c.danger }]}>
            {errorMessage}
          </Text>
        ) : successMessage ? (
          <Text accessibilityLiveRegion="polite" style={[t.small, styles.avisoDelCodigo, { color: c.goldInk }]}>
            {successMessage}
          </Text>
        ) : null}
      </MarcoDelIngreso>
    );
  }

  if (enVerificacion) {
    return pantallaDelCodigo({
      titulo: canalWhatsapp ? 'Verifica tu correo o WhatsApp' : 'Verifica tu correo',
      linea: `Te lo enviamos a ${email.trim()}`,
      onReenviar: handleResendOtp,
      onConfirmar: handleVerifyOtp,
      etiquetaConfirmar: 'Verificar el código',
      whatsapp: whatsappDelAlta,
      flujo: 'registro',
      alVolver: volverEnElRegistro,
      actual: indiceDelPaso + 1,
      total: pasosDeRegistro.length,
    });
  }
  if (step === 'form' && activeTab === 'register') {
    return (
      <RegistroPorPasos
        paso={pasosDeRegistro[indiceDelPaso]}
        indice={indiceDelPaso}
        total={pasosDeRegistro.length}
        datos={datosDelRegistro}
        alCambiar={parcial => {
          if (parcial.nombres !== undefined) setNombres(parcial.nombres);
          if (parcial.apellidos !== undefined) setApellidos(parcial.apellidos);
          if (parcial.email !== undefined) {
            setEmail(parcial.email);
            if (parcial.email !== email) setTokenDeVerificacion(null);
          }
          if (parcial.whatsapp !== undefined) setWhatsapp(parcial.whatsapp);
          if (parcial.contrasena !== undefined) {
            setPassword(parcial.contrasena);
            setConfirmPassword(parcial.contrasena);
          }
          if (parcial.aceptaTerminos !== undefined) setAceptaTerminos(parcial.aceptaTerminos);
          // Al corregir, el aviso de ese campo se va.
          setErrorDelPaso(previo => (previo ? null : previo));
        }}
        error={errorDelPaso}
        cargando={loading}
        disponibilidadCorreo={disponibilidadCorreo}
        alContinuar={() => void continuarElRegistro()}
        alVolver={volverEnElRegistro}
      />
    );
  }
  if (step === 'solicitud_enviada') {
    return (
      <ListoDelRegistro
        nombre={primerNombre(nombres)}
        aviso={successMessage}
        error={errorMessage}
        consultando={loading}
        puedeConsultar={Boolean(accountRequestId)}
        alIrAlInicio={handleReturnToLogin}
        alConsultarEstado={handleConsultarEstado}
      />
    );
  }

  if (step === 'forgot') {
    return (
      <MarcoDelIngreso
        alVolver={handleBack}
        etiquetaVolver="Volver a iniciar sesión"
        listaRef={listaRef}
        alAcomodar={alAcomodarLaLista}
        alDesplazar={alDesplazarLaLista}
        pie={
          <BotonDelIngreso
            etiqueta="Enviarme un código"
            accesibilidad="Enviar el código de recuperación"
            cargando={loading}
            onPress={() => void handleForgotPasswordSubmit()}
          />
        }
      >
        <TituloDelIngreso titulo="¿Olvidaste tu contraseña?" linea="Te enviamos un código de 6 dígitos." />
        <Animated.View style={[styles.campos, styles.camposDelPaso, sacudida.estilo]}>
          <CampoDelIngreso
            etiqueta="Correo registrado"
            accessibilityLabel="Correo electrónico"
            icono="mail"
            enfocado={focusedField === 'forgot_email'}
            conError={errorMessage !== null}
            value={email}
            onChangeText={setEmail}
            placeholder="tucorreo@ejemplo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={() => void handleForgotPasswordSubmit()}
            onFocus={evento => enfocarCampo('forgot_email', evento)}
            onBlur={desenfocarCampo}
            autoFocus
            debajo={errorMessage ? <MensajeBajoElCampo texto={errorMessage} /> : null}
          />
        </Animated.View>
      </MarcoDelIngreso>
    );
  }

  if (step === 'forgot_otp') {
    return pantallaDelCodigo({
      titulo: 'Ingresa tu código',
      // «Si tu correo tiene cuenta»: el backend no dice si el correo existe, y la pantalla tampoco.
      linea: `Si tu correo tiene cuenta, te lo enviamos a ${email.trim()}`,
      onReenviar: handleResendForgotOtp,
      onConfirmar: handleVerifyForgotOtp,
      etiquetaConfirmar: 'Verificar el código de recuperación',
      whatsapp: whatsappDeLaRecuperacion,
      flujo: 'recuperacion',
      alVolver: handleBack,
      etiquetaVolver: 'Volver a iniciar sesión',
    });
  }

  if (step === 'forgot_new_password') {
    return (
      <MarcoDelIngreso
        alVolver={handleBack}
        etiquetaVolver="Volver a iniciar sesión"
        listaRef={listaRef}
        alAcomodar={alAcomodarLaLista}
        alDesplazar={alDesplazarLaLista}
        pie={
          <View>
            <BotonDelIngreso
              etiqueta="Guardar y volver al login"
              accesibilidad="Cambiar la contraseña"
              cargando={loading}
              onPress={() => void handleChangePassword()}
            />
            {/* El código ya se consumió: «atrás» es pedir otro, no volver a las casillas. Con el teclado abierto tapaba «Confirmar contraseña». */}
            {tecladoAbierto ? null : (
              <Presionable
                accessibilityRole="button"
                accessibilityLabel="Volver al paso anterior"
                onPress={handleBack}
                style={styles.enlaceDelPie}
              >
                <Text style={[styles.textoEnlace, { color: c.goldInk }]}>Pedir otro código</Text>
              </Presionable>
            )}
          </View>
        }
      >
        <TituloDelIngreso
          titulo="Elige tu nueva contraseña"
          linea={`Mínimo ${MIN_CONTRASENA} caracteres. Al guardarla se cierran todas tus sesiones abiertas.`}
        />
        <Animated.View style={[styles.campos, styles.camposDelPaso, sacudida.estilo]}>
          <CampoDelIngreso
            etiqueta="Nueva contraseña"
            accessibilityLabel="Contraseña"
            icono="lock"
            enfocado={focusedField === 'forgot_password'}
            conError={errorMessage !== null && campoDelError === 'password'}
            value={password}
            onChangeText={setPassword}
            placeholder={`Mínimo ${MIN_CONTRASENA} caracteres`}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            onFocus={evento => enfocarCampo('forgot_password', evento)}
            onBlur={desenfocarCampo}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => confirmarRef.current?.focus()}
            autoFocus
            accesorio={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ocultar la contraseña' : 'Mostrar la contraseña'}
                onPress={() => setShowPassword(!showPassword)}
                style={styles.ojo}
              >
                <Icon name={showPassword ? 'eyeOff' : 'eye'} size={20} color={c.textSoft} />
              </Pressable>
            }
            debajo={errorMessage && campoDelError === 'password' ? <MensajeBajoElCampo texto={errorMessage} /> : null}
          />
          <CampoDelIngreso
            ref={confirmarRef}
            etiqueta="Confirmar contraseña"
            icono="lock"
            enfocado={focusedField === 'forgot_confirm'}
            conError={errorMessage !== null && campoDelError === 'confirm'}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Repite tu contraseña nueva"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onFocus={evento => enfocarCampo('forgot_confirm', evento)}
            onBlur={desenfocarCampo}
            onSubmitEditing={handleChangePassword}
            debajo={errorMessage && campoDelError === 'confirm' ? <MensajeBajoElCampo texto={errorMessage} /> : null}
          />
          {errorMessage && campoDelError === null ? <MensajeBajoElCampo texto={errorMessage} /> : null}
        </Animated.View>
      </MarcoDelIngreso>
    );
  }

  /*
    Confirmar los datos del alta social (D-65). Hoy no se llega: Google y Apple no se muestran (2026-10-05). `handleSocialLogin`, este
    paso y `loginWithGoogle`/`loginWithApple` se quedan: volver a prenderlos es agregar el botón que llame a `handleSocialLogin`.
    OJO: en iOS, si se ofrece otro ingreso social, la App Store exige también «Sign in with Apple».
  */
  if (step === 'social_confirmar') {
    return (
      <MarcoDelIngreso alVolver={handleReturnToLogin} etiquetaVolver="Volver a iniciar sesión">
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.border }]}>
              <View style={{ alignItems: 'center', gap: 6 }}>
                <MicroLabel>Verificado por Google</MicroLabel>
                <Text style={[t.sectionTitle, { color: c.text, textAlign: 'center', marginTop: 4 }]}>
                  CONFIRMA TUS DATOS
                </Text>
                <Text style={[t.small, { color: c.textSoft, textAlign: 'center', lineHeight: 18, marginTop: 4 }]}>
                  Revisa que tu nombre esté bien y envía tu solicitud de cuenta.
                </Text>
              </View>

              {errorMessage ? (
                <View style={[styles.alertBox, { backgroundColor: 'rgba(217, 83, 79, 0.08)', borderColor: 'rgba(217, 83, 79, 0.25)' }]}>
                  <Text style={[t.small, { color: c.danger, textAlign: 'center' }]}>{errorMessage}</Text>
                </View>
              ) : null}

              <View style={styles.inputGroup}>
                <MicroLabel>Nombres</MicroLabel>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      borderColor: focusedField === 'social_nombres' ? c.gold : c.border,
                      backgroundColor: c.cardBgAlt,
                    },
                  ]}
                >
                  <Icon name="user" size={17} color={focusedField === 'social_nombres' ? c.goldInk : c.tabInactive} />
                  <TextInput
                    value={nombres}
                    accessibilityLabel="Nombres"
                    onChangeText={setNombres}
                    placeholder="Ej. Sebastián"
                    placeholderTextColor={c.tabInactive}
                    onFocus={evento => enfocarCampo('social_nombres', evento)}
                    onBlur={desenfocarCampo}
                    style={[styles.input, { color: c.text, fontFamily: fuentes.regular }]}
                    autoCapitalize="words"
                    autoFocus
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <MicroLabel>Apellidos</MicroLabel>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      borderColor: focusedField === 'social_apellidos' ? c.gold : c.border,
                      backgroundColor: c.cardBgAlt,
                    },
                  ]}
                >
                  <Icon name="user" size={17} color={focusedField === 'social_apellidos' ? c.goldInk : c.tabInactive} />
                  <TextInput
                    value={apellidos}
                    accessibilityLabel="Apellidos"
                    onChangeText={setApellidos}
                    placeholder="Ej. Arango"
                    placeholderTextColor={c.tabInactive}
                    onFocus={evento => enfocarCampo('social_apellidos', evento)}
                    onBlur={desenfocarCampo}
                    style={[styles.input, { color: c.text, fontFamily: fuentes.regular }]}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <MicroLabel>Correo electrónico</MicroLabel>
                {/* No editable: lo verificó Google y el backend lo toma de su propio registro
                    pendiente, nunca del cuerpo del request — dejarlo "editable" haría creer que
                    cambiarlo tiene efecto, y no lo tiene. La opacidad reducida ya se usa en este
                    mismo archivo (ver el botón CONFIRMAR de la vista OTP) para marcar algo
                    inactivo sin agregar un estilo nuevo. */}
                <View
                  style={[
                    styles.inputWrap,
                    { borderColor: c.border, backgroundColor: c.cardBgAlt, opacity: 0.65 },
                  ]}
                >
                  <Icon name="mail" size={17} color={c.tabInactive} />
                  <TextInput
                    value={email}
                    accessibilityLabel="Correo electrónico"
                    editable={false}
                    style={[styles.input, { color: c.textSoft, fontFamily: fuentes.regular }]}
                  />
                </View>
              </View>

              {/* Botón Confirmar y Enviar Solicitud */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirmar el registro con Google"
                onPress={handleConfirmarRegistroSocial}
                disabled={loading}
                style={[styles.submitBtn, { shadowColor: c.gold }]}
              >
                <LinearGradient
                  colors={c.goldGrad}
                  start={{ x: 0.1, y: 0 }}
                  end={{ x: 0.9, y: 1 }}
                  style={styles.gradientBtn}
                >
                  {loading ? (
                    <ActivityIndicator color={c.onGold} size="small" />
                  ) : (
                    <Text style={[t.cardTitle, { color: c.onGold, letterSpacing: 0.1, fontFamily: fuentes.media, fontSize: 15 }]}>
                      ENVIAR SOLICITUD
                    </Text>
                  )}
                </LinearGradient>
              </Pressable>

              {/* Botón de Retorno al Login */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Volver a iniciar sesión"
                onPress={handleReturnToLogin}
                style={[styles.returnLoginBtn, { borderColor: c.border }]}
              >
                <Icon name="arrowLeft" size={14} color={c.textSoft} />
                <Text style={[t.micro, { color: c.textSoft, letterSpacing: 1.5 }]}>
                  VOLVER AL INICIO DE SESIÓN
                </Text>
              </Pressable>
            </View>
      </MarcoDelIngreso>
    );
  }

  /*
    El login (mockup aprobado el 2026-12-24, `docs/mockups/ingreso-nuevo.html`): Áureo saluda arriba (reemplaza la foto del fénix),
    «Iniciar sesión», los dos campos y, FUERA del scroll, «Ingresar», «Solicitar acceso» y la Política de privacidad (D-245).
    `behavior` en las dos plataformas: ver el bloque «QUE EL TECLADO NO TAPE EL CAMPO…».
  */
  return (
    <View style={[styles.raiz, { backgroundColor: c.bg, paddingTop: insets.top }]}>
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={0} style={styles.raiz}>
        <ScrollView
          ref={listaRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onLayout={alAcomodarLaLista}
          onScroll={alDesplazarLaLista}
          scrollEventThrottle={16}
        >
          <View style={[styles.cuerpo, { paddingHorizontal: horizontalPadding, paddingTop: Math.min(28, Math.round(altoDeLaVentana * 0.02)) }]}>
            <View style={styles.columna}>
              <EntradaEscalonada indice={0}>
                <Aureo gesto="saluda" size={tamanoDeAureo('saluda', altoDeLaVentana)} etiqueta="Áureo te saluda" style={styles.aureo} />
                <View style={styles.titulo}>
                  <TituloDelIngreso titulo="Iniciar sesión" centrado />
                </View>
              </EntradaEscalonada>

              {/* Avisos que llegan desde otro paso: «contraseña actualizada» (D-102) o «ya tenías una solicitud en revisión». */}
              {successMessage ? (
                <View accessibilityLiveRegion="polite" style={[styles.aviso, { backgroundColor: c.goldWash }]}>
                  <Text style={[t.small, styles.textoAviso, { color: c.goldInk }]}>{successMessage}</Text>
                </View>
              ) : null}

              <EntradaEscalonada indice={1}>
                {/* Lo que se sacude cuando el ingreso se rechaza. */}
                <Animated.View style={[styles.campos, styles.camposDelLogin, altoDeLaVentana < ES_VENTANA_BAJA && styles.camposApretados, sacudida.estilo]}>
                  <CampoDelIngreso
                    ref={correoRef}
                    testID="campo-email"
                    etiqueta="Correo electrónico"
                    icono="mail"
                    enfocado={focusedField === 'email'}
                    conError={errorMessage !== null && campoDelError === 'email'}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="tucorreo@ejemplo.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="username"
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => contrasenaRef.current?.focus()}
                    onFocus={evento => enfocarCampo('email', evento)}
                    onBlur={desenfocarCampo}
                    debajo={errorMessage && campoDelError === 'email' ? <MensajeBajoElCampo texto={errorMessage} /> : null}
                  />

                  <CampoDelIngreso
                    ref={contrasenaRef}
                    testID="campo-password"
                    etiqueta="Contraseña"
                    icono="lock"
                    enfocado={focusedField === 'password'}
                    conError={errorMessage !== null && campoDelError === 'password'}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Tu contraseña"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="current-password"
                    textContentType="password"
                    returnKeyType="go"
                    submitBehavior="blurAndSubmit"
                    onSubmitEditing={() => void handleFormSubmit()}
                    onFocus={evento => enfocarCampo('password', evento)}
                    onBlur={desenfocarCampo}
                    accesorio={
                      /* 48 × 48 de área táctil dentro del recuadro de 56: se acierta sin apuntar. */
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={showPassword ? 'Ocultar la contraseña' : 'Mostrar la contraseña'}
                        onPress={() => setShowPassword(!showPassword)}
                        style={styles.ojo}
                      >
                        <Icon name={showPassword ? 'eyeOff' : 'eye'} size={20} color={c.textSoft} />
                      </Pressable>
                    }
                    debajo={
                      errorMessage && campoDelError === 'password' ? <MensajeBajoElCampo texto={errorMessage} /> : null
                    }
                  />

                  <Pressable
                    hitSlop={{ left: 12, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel="Recuperar la contraseña"
                    onPress={() => {
                      setErrorMessage(null);
                      setSuccessMessage(null);
                      setCampoDelError(null);
                      setStep('forgot');
                    }}
                    style={styles.olvido}
                  >
                    {({ pressed }) => (
                      <Text style={[styles.textoEnlace, { color: c.goldInk, opacity: pressed ? 0.6 : 1 }]}>
                        ¿Olvidaste tu contraseña?
                      </Text>
                    )}
                  </Pressable>

                  {/* Un error que no es de un campo en particular va al final de los campos, junto al botón. */}
                  {errorMessage && campoDelError === null ? <MensajeBajoElCampo texto={errorMessage} /> : null}
                </Animated.View>
              </EntradaEscalonada>
            </View>
          </View>
        </ScrollView>

        {/* El pie, FUERA del scroll: queda abajo, donde llega el pulgar, y sube con el teclado. */}
        <View style={[styles.pie, { paddingHorizontal: horizontalPadding, paddingBottom: tecladoAbierto ? 12 : Math.max(insets.bottom, 8) }]}>
          {/* Fundido sobre el borde de abajo del scroll: avisa que hay más debajo sin una raya dura. */}
          <LinearGradient pointerEvents="none" colors={[`${c.bg}00`, c.bg]} style={styles.fundidoInferior} />
          <EntradaEscalonada indice={2} style={styles.columna}>
            <BotonDelIngreso etiqueta="Ingresar" cargando={loading} onPress={() => void handleFormSubmit()} />
            {tecladoAbierto ? null : (
              <Presionable
                accessibilityRole="button"
                accessibilityLabel="¿No tienes cuenta? Solicitar acceso"
                onPress={() => irA('register')}
                style={styles.cambioDeVista}
              >
                <Text style={[t.body, styles.textoCambio, { color: c.textSoft }]}>
                  {'¿No tienes cuenta? '}
                  <Text style={[styles.textoCambioFuerte, { color: c.goldInk }]}>Solicitar acceso</Text>
                </Text>
              </Presionable>
            )}
            {/* D-245: la Política de Privacidad a mano antes de entrar o pedir acceso (Google Play). */}
            {tecladoAbierto ? null : (
              <Presionable
                accessibilityRole="link"
                accessibilityLabel="Política de privacidad"
                onPress={() => void abrirPoliticaDePrivacidad()}
                style={styles.enlacePrivacidad}
              >
                <Text style={[t.small, { color: c.textSoft }]}>Política de privacidad</Text>
              </Presionable>
            )}
          </EntradaEscalonada>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1 },
  /* `flexGrow: 1` lo pide la regla §2 para un contenedor de scroll fluido; el `paddingBottom` es el aire sobre el pie fijo. */
  scrollContent: { flexGrow: 1, paddingBottom: 12 },
  cuerpo: { width: '100%' },
  columna: { width: '100%', maxWidth: ANCHO_DEL_INGRESO, alignSelf: 'center' },
  aureo: { alignSelf: 'center' },
  titulo: { marginTop: 8 },
  aviso: { marginTop: 16, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16 },
  textoAviso: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  campos: { gap: 16 },
  camposDelLogin: { paddingTop: 20 },
  camposApretados: { paddingTop: 6, gap: 10 },
  camposDelPaso: { paddingTop: 24 },
  ojo: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  /* Pegado a la contraseña (el `gap` de 16 menos 10) y a la derecha; 48 de alto táctil. */
  olvido: { alignSelf: 'flex-end', minHeight: 48, justifyContent: 'center', marginTop: -10, paddingHorizontal: 4 },
  textoEnlace: { fontFamily: fuentes.redondaFuerte, fontSize: 15, textAlign: 'center' },
  enlaceDelPie: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  avisoDelCodigo: { fontSize: 14, textAlign: 'center', marginTop: 6 },
  fundidoInferior: { position: 'absolute', left: 0, right: 0, top: -16, height: 16 },
  pie: { paddingTop: 8 },
  cambioDeVista: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  textoCambio: { textAlign: 'center', fontSize: 15 },
  textoCambioFuerte: { fontFamily: fuentes.redondaFuerte },
  enlacePrivacidad: { alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  /* De aquí abajo, solo el paso de confirmación del alta social (hoy sin botón que lo abra). */
  card: {
    /* Sin `borderWidth` a proposito (2026-09-14): el fondo y los campos ya dan toda la estructura que hace falta. */
    borderRadius: 20,
    paddingHorizontal: 4,
    paddingVertical: 8,
    gap: 18,
  },
  alertBox: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  inputGroup: {
    gap: 8,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15.5,
    height: '100%',
    paddingVertical: 0,
  },
  submitBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 10,
    /* Era 0.35 de opacidad con radio 10 y 6 px de desplazamiento: un halo dorado bajo el boton,
       el gesto de "premium" que traen todas las plantillas. Queda una sombra que solo insinua
       que el boton esta por encima del fondo. */
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  gradientBtn: {
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  returnLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    marginTop: 4,
  },
});
