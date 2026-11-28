/**
 * Cuál de las dos interfaces de Plan se dibuja (spec 058, #269). Función pura para poder probarla sin montar la pantalla.
 *
 * - `'ruta'`: la ruta de niveles (`plan.ruta` prendida y disponible).
 * - `'anterior'`: el Plan de siempre (la clave está apagada o no le toca a esta persona).
 * - `'cargando'`: todavía no se sabe. Sin lectura de interruptores solo hay «todo prendido» o lo último guardado, que puede
 *   ser viejo: dibujar cualquiera de las dos interfaces ahora haría que, al llegar la respuesta, la pantalla salte de una a
 *   la otra. Se dibuja el esqueleto de la ruta (nunca la interfaz anterior).
 *
 * Sin lectura, «todo prendido» (`origen: 'nada'`) no es un dato: `plan.ruta` nace apagada, así que dibujar la ruta ahí también saltaría
 * (a la anterior) para casi todos. Lo guardado que ya dice «ruta» sí se acepta sin esperar: es el caso de quien abre Plan cada día y
 * la respuesta casi nunca cambia.
 */
export type VistaDelPlan = 'cargando' | 'ruta' | 'anterior';

export function vistaDelPlanSegunLaRuta(entrada: {
  prendida: boolean;
  disponible: boolean;
  /** `true` cuando ya terminó la primera lectura de los interruptores de esta cuenta. */
  lecturaTerminada: boolean;
  /** De dónde sale lo que se ve: nada todavía, lo guardado en el teléfono o el servidor. */
  origen: 'nada' | 'guardado' | 'servidor';
}): VistaDelPlan {
  const rutaActiva = entrada.prendida && entrada.disponible;
  if (entrada.lecturaTerminada) return rutaActiva ? 'ruta' : 'anterior';
  return rutaActiva && entrada.origen !== 'nada' ? 'ruta' : 'cargando';
}
