import React, { useEffect, useState } from 'react';
import { PantallaDeArranque } from '../components/PantallaDeArranque';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TabBar } from '../components/TabBar';
import HoyScreen from '../screens/HoyScreen';
import PlanScreen from '../screens/PlanScreen';
import TrainingScreen from '../screens/TrainingScreen';
import ComunidadScreen from '../screens/ComunidadScreen';
import YoScreen from '../screens/YoScreen';
import LoginScreen from '../screens/LoginScreen';
import { OnboardingFlow } from '../features/onboarding/screens/OnboardingFlow';
import { useAuth } from '../context/AuthContext';
import { useFormacionDeLaSesion } from '../features/formaciones/context/FormacionContext';
import { useEleccionRecordada } from '../features/formaciones/hooks/useEleccionRecordada';
import { EleccionDeFormacionScreen } from '../features/formaciones/screens/EleccionDeFormacionScreen';
import { SinFormacionScreen } from '../features/formaciones/screens/SinFormacionScreen';
import { hayQueElegirAlEntrar, llaveDeLasVistas, noTieneFormacion } from '../features/formaciones/utils/vistaDeFormacion';
import { TerminosActualizadosScreen } from '../features/onboarding/terminos/screens/TerminosActualizadosScreen';
import { useTerminosAlAbrir } from '../features/onboarding/terminos/hooks/useTerminosAlAbrir';
import { debeAceptarAntesDeEntrar } from '../features/onboarding/terminos/utils/pendienteDeTerminos';
import { useEspacioDeLaBarra } from './barraAlDesplazar/espacioDeLaBarra';
import { verRutaPendiente } from '../features/mentor/notificaciones/rutaDeAviso';
import { pestanaDelAvisoEnEspera } from './abrirAviso';
import { atenderPestanaPedida } from './navegacionAlMontar';
import { verPestanaAlMontar } from './pestanaAlMontar';

const Tab = createBottomTabNavigator();

function MainTabs() {
  // Al volver de «ver como», las pestañas nuevas arrancan en Yo con la consola (ver `pestanaAlMontar`). Esto solo MIRA
  // el pedido: React Navigation ignora `initialRouteName` / `initialParams` cuando el contenedor ya traía el estado de
  // las pestañas anteriores (es el mismo `NavigationContainer`), así que el efecto de abajo lo consume y navega.
  const [inicial] = useState(verPestanaAlMontar);
  // Si la abrió una alarma o un aviso, arranca en su pestaña y no en Hoy.
  const [delAviso] = useState(() => pestanaDelAvisoEnEspera(verRutaPendiente()));
  useEffect(() => atenderPestanaPedida(), []);
  /* La barra flota: lo que tapa queda reservado abajo para lo que va fijo; las listas principales lo recuperan con `ScrollBajoLaBarra`. */
  const espacio = useEspacioDeLaBarra();
  const paramsDe = (nombre: string) => (inicial?.nombre === nombre ? inicial.params : undefined);
  return (
    <Tab.Navigator
      initialRouteName={inicial?.nombre ?? delAviso}
      screenOptions={{ headerShown: false, sceneStyle: { paddingBottom: espacio } }}
      tabBar={props => <TabBar {...props} />}
    >
      <Tab.Screen name="Hoy" component={HoyScreen} initialParams={paramsDe('Hoy')} />
      <Tab.Screen name="Plan" component={PlanScreen} initialParams={paramsDe('Plan')} />
      <Tab.Screen name="Training" component={TrainingScreen} initialParams={paramsDe('Training')} />
      <Tab.Screen name="Comunidad" component={ComunidadScreen} initialParams={paramsDe('Comunidad')} />
      <Tab.Screen name="Yo" component={YoScreen} initialParams={paramsDe('Yo')} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { isAuthenticated, isOnboardingCompleted, sesionCargando, onboardingResuelto, user, logout } = useAuth();
  /* Las formaciones (spec 022): el personal con varias elige una al entrar (una sola vez por teléfono), el que no tiene ninguna ve
     un aviso, y al cambiar de formación las pestañas se arman de nuevo (ver la `key` de abajo). Para todos los demás no cambia nada. */
  const { formacion } = useFormacionDeLaSesion();
  const eleccion = useEleccionRecordada(isAuthenticated && user ? user.id : null);
  /* Los términos (spec 027): si Administración publicó unos y pidió aceptarlos de nuevo, o la persona entra a una formación cuyos términos no aceptó, la app
     no se usa hasta aceptar. Solo mira a quien ya pasó el onboarding (el primer ingreso lo lleva su propio paso de Términos) y se relee al volver al frente. */
  const terminos = useTerminosAlAbrir(isAuthenticated && isOnboardingCompleted && !!user, `${user?.id ?? ''}|${formacion?.activa?.codigo ?? ''}`);

  // Mientras se rehidrata la sesión guardada todavía no se sabe si hay usuario: mostrar el login
  // acá haría que parpadee para alguien que ya estaba logueado.
  if (sesionCargando) {
    return <PantallaDeArranque />;
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  // El bug que esto arregla: se decidía entre Ficha Inicial y home ANTES de que llegara la
  // respuesta de `GET /onboarding/state`, tratando "todavía no sé" igual que un valor confirmado.
  // Por eso la Ficha Inicial aparecía un instante y se iba sola al home. Mientras el estado del
  // onboarding no esté resuelto no se decide nada: no se muestra la ficha para sacarla después,
  // ni se manda al home por las dudas.
  if (!onboardingResuelto) {
    return <PantallaDeArranque />;
  }

  if (!isOnboardingCompleted) {
    return <OnboardingFlow />;
  }

  // Personal sin ninguna formación asignada: solo el aviso (nunca una app vacía sin explicación).
  if (noTieneFormacion(formacion)) {
    return <SinFormacionScreen />;
  }
  // Personal con varias: la pregunta de la primera vez. Hasta leer lo recordado de esta cuenta no se decide (sin parpadeo).
  if (formacion?.puedeElegir && !eleccion.cargada) {
    return <PantallaDeArranque />;
  }
  if (hayQueElegirAlEntrar(formacion, eleccion.yaEligio)) {
    return <EleccionDeFormacionScreen onElegida={eleccion.recordar} />;
  }
  // Hasta leer qué se le pide (una lectura corta) no se decide: así la app no se ve un instante antes de la pantalla de aceptar.
  if (!terminos.cargada) {
    return <PantallaDeArranque />;
  }
  if (debeAceptarAntesDeEntrar(terminos.terminos) && terminos.terminos) {
    return <TerminosActualizadosScreen terminos={terminos.terminos} alAceptar={() => void terminos.releer()} alCerrarSesion={logout} alCambiar={terminos.releer} />;
  }
  /* `key` por cuenta (spec 002, fase 2, «ver como»): al cambiarse a la cuenta de prueba, o al volver a la de Soporte TI,
     las pestañas se arman de nuevo, sin estado ni pantallas abiertas de la otra cuenta. Para el login de siempre no
     cambia nada (las pestañas ya se montan de cero). */
  /* Spec 022: la `key` suma la formación activa. Al cambiar de formación (o al notar, al volver al frente, que un traslado la
     cambió) todo se vuelve a armar de cero: no queda a la vista nada de la anterior ni por un instante. Sin formación conocida
     es la `key` de siempre. */
  return <MainTabs key={llaveDeLasVistas(user?.id, formacion)} />;
}