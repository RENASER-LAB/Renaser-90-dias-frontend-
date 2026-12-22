import { act, type ReactTestRenderer } from 'react-test-renderer';

/** Prende «Avisos» en el Horario, como lo haría la persona: queda «A la hora» y aparecen las horas y el «+» (apagado no están). */
export async function prenderAvisos(r: ReactTestRenderer): Promise<void> {
  const [interruptor] = r.root.findAll(n => n.props.etiqueta === 'Avisos' && typeof n.props.onCambiar === 'function');
  await act(async () => {
    interruptor.props.onCambiar(true);
  });
}

/** Quita uno por uno los avisos elegidos en el panel del «+», que queda abierto y sin ninguno. Desde el 2026-12-21 no hay una opción «Sin aviso». */
export async function quitarLosAvisos(r: ReactTestRenderer): Promise<void> {
  for (;;) {
    const [elegida] = r.root.findAll(n => typeof n.props.onPress === 'function' && /, activado$/.test(String(n.props.accessibilityLabel ?? '')));
    if (!elegida) return;
    await act(async () => {
      elegida.props.onPress();
    });
  }
}

/**
 * Desde el rediseño de Entrenar (2026-12-21) el Horario de un hábito abre con la rueda de la hora y las opciones de aviso PLEGADAS: la rueda
 * se abre tocando la hora grande y las pastillas (Sin aviso, 30 min, 10 min, A la hora, Otra), con el «+» de Avisos. Las pruebas del editor
 * trabajan sobre ellas, así que las abren con esto justo después de abrir el hábito.
 */
export async function abrirRuedaYAvisos(r: ReactTestRenderer): Promise<void> {
  const botones = [
    (etiqueta: string) => /^Hora \d{2}:\d{2}\. Toca para cambiarla$/.test(etiqueta),
    (etiqueta: string) => etiqueta === 'Añadir o quitar avisos',
  ];
  for (const esElBoton of botones) {
    const [boton] = r.root.findAll(n => typeof n.props.onPress === 'function' && esElBoton(String(n.props.accessibilityLabel ?? '')));
    if (boton) {
      await act(async () => {
        boton.props.onPress();
      });
    }
  }
}
