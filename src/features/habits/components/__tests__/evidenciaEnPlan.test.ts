/** La hoja de evidencia: la piel de Plan cambia cómo se ve, no qué se puede entregar; sin ella (Entrenar, Hoy) es la de siempre. */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }) };
});
type PropsDeHoja = { visible?: boolean; titulo?: string; tamano?: string; redondeada?: boolean; children?: React.ReactNode; pie?: React.ReactNode };
let mockHoja: PropsDeHoja | null = null;
jest.mock('../../../../components/hojaDesdeAbajo/HojaDesdeAbajo', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return {
    HojaDesdeAbajo: (p: PropsDeHoja) => {
      mockHoja = p;
      return p.visible ? R.createElement(View, null, p.children, p.pie) : null;
    },
  };
});
jest.mock('../../../../components/hojaDesdeAbajo/altoDelCuerpo', () => ({ useAltoMaximoDelCuerpo: () => 400 }));
jest.mock('../../../../hooks/useGrabadorDeVoz', () => ({ useGrabadorDeVoz: () => ({ grabando: false, durationMillis: 0, empezar: jest.fn(), terminar: jest.fn() }) }));
let mockOpciones: { valor: string }[] | null = null;
jest.mock('../../../../components/ControlSegmentado', () => ({
  ControlSegmentado: (p: { opciones: { valor: string }[] }) => {
    mockOpciones = p.opciones;
    return null;
  },
}));
jest.mock('../../api/evidenciaHabitoApi', () => ({ completarRegistro: jest.fn(), confirmarEvidencia: jest.fn(), subirEvidenciaDeArchivo: jest.fn() }));
jest.mock('../../utils/capturarEvidencia', () => ({
  duracionLegible: () => '', elegirFotoDeGaleria: jest.fn(), elegirVideoDeGaleria: jest.fn(), grabarVideoConCamara: jest.fn(), mimeDeAudio: jest.fn(), tomarFotoConCamara: jest.fn(),
}));

import { EvidenciaHabitoModal, type EvidenciaHabitoModalProps } from '../EvidenciaHabitoModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const sellar = jest.fn<(datos: { archivo: unknown; texto: string }) => Promise<number>>();
let raiz: ReactTestRenderer | null = null;
function montar(extra: Partial<EvidenciaHabitoModalProps> = {}) {
  mockOpciones = null;
  act(() => {
    raiz = TestRenderer.create(
      React.createElement(EvidenciaHabitoModal, {
        registroId: 'r1', titulo: 'Preparar la cena', contexto: 'Cuerpo', onCerrar: jest.fn(), onCompletado: jest.fn<(puntos: number) => void>(), sellarPersonalizado: sellar, ...extra,
      }),
    );
  });
}
const PLAN = { titulo: 'Registrar evidencia', etiquetaDelBoton: 'Completar acción', encabezado: null };
const casillas = () =>
  raiz!.root.findAll(n => n.props.accessibilityRole === 'radio' && typeof n.props.onPress === 'function' && n.props.contenedorStyle !== undefined).map(n => n.props.accessibilityLabel);
const boton = (etiqueta: string) => raiz!.root.findAll(n => n.props.label === etiqueta)[0];

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  sellar.mockReset();
});

describe('la evidencia en Plan', () => {
  // spec 058 FR-025
  it('ofrece los cuatro tipos que el servidor acepta, empieza en Texto y entrega lo mismo', async () => {
    montar({ presentacion: PLAN });
    expect(mockHoja).toMatchObject({ titulo: 'Registrar evidencia', tamano: 'completa', redondeada: true });
    expect(casillas()).toEqual(['Texto', 'Foto', 'Audio', 'Video']);
    expect(boton('Completar acción').props.disabled).toBe(true);
    const campo = raiz!.root.findAll(n => (n.type as unknown) === 'TextInput')[0];
    act(() => campo.props.onChangeText('Cociné en casa'));
    sellar.mockResolvedValue(3);
    await act(async () => boton('Completar acción').props.onPress());
    expect(sellar).toHaveBeenCalledWith({ archivo: null, texto: 'Cociné en casa' });
  });

  // spec 058 FR-027
  it('sin la piel de Plan es la de siempre: su título, el control Foto·Texto·Audio·Video y «Entregar evidencia»', () => {
    montar();
    expect(mockHoja).toMatchObject({ titulo: 'Preparar la cena', tamano: 'contenido', redondeada: false });
    expect(mockOpciones!.map(o => o.valor)).toEqual(['FOTO', 'TEXTO', 'AUDIO', 'VIDEO']);
    expect(casillas()).toEqual([]);
    expect(boton('Entregar evidencia')).toBeDefined();
  });
});
