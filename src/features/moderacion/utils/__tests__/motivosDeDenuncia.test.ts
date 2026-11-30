import { describe, expect, it } from '@jest/globals';

import {
  DETALLE_MAXIMO,
  MOTIVOS_DE_DENUNCIA,
  TEXTOS_DE_DENUNCIA,
  detalleParaEnviar,
  etiquetaDeDenunciar,
  etiquetaDelMotivo,
} from '../motivosDeDenuncia';

// spec 061 FR-002
describe('los motivos de una denuncia', () => {
  it('son los ocho de la lista cerrada, con los textos aprobados', () => {
    expect(MOTIVOS_DE_DENUNCIA.map(m => m.etiqueta)).toEqual([
      'Acoso o insultos',
      'Contenido sexual o desnudez',
      'Violencia o amenazas',
      'Spam o venta no permitida',
      'Comparte información privada',
      'Sospecho que es menor de edad',
      'Me preocupa su seguridad',
      'Otro',
    ]);
  });

  it('un código desconocido se lee como «Otro» y no rompe la fila', () => {
    expect(etiquetaDelMotivo('INVENTADO')).toBe('Otro');
    expect(etiquetaDelMotivo('ACOSO')).toBe('Acoso o insultos');
    // La bandeja del servidor manda la etiqueta ya escrita: se respeta.
    expect(etiquetaDelMotivo('Acoso o insultos')).toBe('Acoso o insultos');
  });

  it('el detalle se recorta a 500 caracteres y vacío no se manda', () => {
    expect(DETALLE_MAXIMO).toBe(500);
    expect(detalleParaEnviar('   ')).toBeUndefined();
    expect(detalleParaEnviar('a'.repeat(900))).toHaveLength(500);
    expect(detalleParaEnviar('  hola  ')).toBe('hola');
  });
});

// spec 061 FR-001
describe('qué dice «Denunciar» según lo que se denuncia', () => {
  it('publicación, comentario, mensaje y persona', () => {
    expect(etiquetaDeDenunciar('PUBLICACION')).toBe('Denunciar publicación');
    expect(etiquetaDeDenunciar('COMENTARIO')).toBe('Denunciar comentario');
    expect(etiquetaDeDenunciar('MENSAJE')).toBe('Denunciar mensaje');
    expect(etiquetaDeDenunciar('PERSONA')).toBe('Denunciar a esta persona');
  });
});

// spec 061 FR-007 FR-008
describe('los textos de la hoja', () => {
  it('prometen el plazo de 24 horas y la reserva, sin nombrar a nadie', () => {
    expect(TEXTOS_DE_DENUNCIA.graciasDetalle).toBe('Revisaremos esto en las próximas 24 horas y no mostraremos tu nombre a la otra persona');
    expect(TEXTOS_DE_DENUNCIA.sinConexion).toBe('Necesitas conexión para enviar la denuncia. Tu texto se guarda.');
    expect(TEXTOS_DE_DENUNCIA.avisoDelMensaje).toBe('Se enviarán este mensaje y los 5 anteriores a Administración para revisarlos.');
    expect(TEXTOS_DE_DENUNCIA.tope).toContain('renaserlab@gmail.com');
  });
});
