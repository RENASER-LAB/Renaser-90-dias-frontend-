import { describe, expect, it } from '@jest/globals';
import fs from 'fs';
import path from 'path';

import { queHacerConLaSesion } from '../sesionDelWidget';

// spec 059 FR-017
describe('el widget no vuelve a «Entra a NaSer» mientras se rehidrata la sesión', () => {
  it('con la sesión cargando espera, aunque user sea null (no publica «sin sesión»)', () => {
    expect(queHacerConLaSesion({ sesionCargando: true, isAuthenticated: false, userId: null })).toBe('esperar');
    expect(queHacerConLaSesion({ sesionCargando: true, isAuthenticated: true, userId: 'u1' })).toBe('esperar');
  });

  it('sin sesión de verdad (ya cargó y no hay usuario) dice «sin sesión»', () => {
    expect(queHacerConLaSesion({ sesionCargando: false, isAuthenticated: false, userId: null })).toBe('sin-sesion');
  });

  it('con sesión pone al día las acciones', () => {
    expect(queHacerConLaSesion({ sesionCargando: false, isAuthenticated: true, userId: 'u1' })).toBe('con-sesion');
  });

  it('el anfitrión usa esa regla (si se quita, el arranque vuelve a pisar la copia buena)', () => {
    const fuente = fs.readFileSync(path.resolve(__dirname, '../../components/AnfitrionDelWidget.tsx'), 'utf-8');
    expect(fuente).toContain('queHacerConLaSesion');
    expect(fuente).toContain('sesionCargando');
  });
});
