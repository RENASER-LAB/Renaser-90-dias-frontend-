import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

/**
 * Yo → Ajustes → Notificaciones dice lo que pasa de verdad con un aviso apagado (#250). El texto decía «Lo que apagues sigue en tu
 * bandeja», pero el servidor no emite nada cuando el tipo está apagado (`NotificacionService.emitir` devuelve antes de guardarlo):
 * ni push ni fila en la bandeja. Se dejó el servidor como está y se corrigió el texto: «Lo que apagues no te llegará.»
 */

jest.mock('../../mentor/hooks/useEsMentor', () => ({ useEsMentor: () => false }));
jest.mock('../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../theme/tokens')>('../../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
jest.mock('../../../utils/tacto', () => ({ tacto: { seleccion: () => undefined } }));

const mockApiFetch = jest.fn<(ruta: string, opciones?: { method?: string; body?: unknown }) => Promise<unknown>>();
jest.mock('../../../services/http/apiClient', () => ({
  apiFetch: (ruta: string, opciones?: unknown) => mockApiFetch(ruta, opciones as { method?: string; body?: unknown }),
}));

import { InterruptoresDeAvisos } from '../components/InterruptoresDeAvisos';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => {
  mockApiFetch.mockReset();
});

async function textosDeNotificaciones(): Promise<string[]> {
  mockApiFetch.mockResolvedValue({
    preferences: ['MENSAJE_CHAT', 'RECORDATORIO_EVENTO', 'LOGRO_DESBLOQUEADO', 'RESUMEN_SEMANAL'].map(type => ({ type, enabled: false })),
  });
  let r!: ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(React.createElement(InterruptoresDeAvisos));
  });
  const textos = r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => React.Children.toArray(n.props.children).filter(h => typeof h === 'string').join(''));
  act(() => r.unmount());
  return textos;
}

describe('Yo → Notificaciones: el texto de arriba y los avisos apagados (#250)', () => {
  it('dice que lo apagado no llega, y no promete que sigue en la bandeja', async () => {
    const textos = await textosDeNotificaciones();
    expect(textos).toContain('Elige qué avisos te llegan. Lo que apagues no te llegará.');
    expect(textos.join(' | ')).not.toMatch(/bandeja/i);
  });
});
