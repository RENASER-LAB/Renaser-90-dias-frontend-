import { act, type ReactTestRenderer } from 'react-test-renderer';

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
